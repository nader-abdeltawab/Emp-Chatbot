"""
LLM Provider — qwen3b-ar (Qwen2ForCausalLM, Arabic Empathetic Fine-tune)

Key design decisions
--------------------
* Uses Qwen2 native chat template (apply_chat_template) instead of raw prompt
  injection so the model receives the exact format it was fine-tuned on.
* Arabic CoVe (Chain-of-Verification): both draft and verification prompts
  are written in Arabic to match the model's training distribution.
* BitsAndBytes (4-bit / 8-bit) quantization is attempted first; if BNB is
  not available on Windows, the service falls back to bfloat16 (GPU) or
  float32 (CPU) without quantization.
* A token-by-token streaming generator is exposed for the SSE endpoint.
"""

from __future__ import annotations

import logging
import re
import time
from typing import Generator

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, TextIteratorStreamer
from threading import Thread

from app.models.schemas import PredictionRequest, PredictionResponse
from app.core.config import settings

logger = logging.getLogger(__name__)

# Qwen2 special token IDs (from tokenizer_config.json / generation_config.json)
QWEN2_EOS_IDS = [151645, 151643]   # <|im_end|>, <|im_start|>

# Arabic + English role-switch strings the model might hallucinate
STOP_STRINGS = [
    "\nUser:", "\nHuman:", "\nInstruction:", "\nSystem:", "\nAssistant:",
    "\n\nUser:", "\n\nHuman:",
    "\nالمستخدم:", "\nالإنسان:", "\nالنظام:", "\nالمساعد:",
    "\n\nالمستخدم:", "\n\nالمساعد:",
]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _try_load_bnb_config(quantization: str):
    """
    Attempt to build a BitsAndBytesConfig.
    Returns (bnb_config, True) on success, (None, False) if BNB is
    unavailable (common on native Windows without CUDA toolkit).
    """
    try:
        from transformers import BitsAndBytesConfig  # noqa: PLC0415
        import bitsandbytes  # noqa: F401, PLC0415  — just to confirm it imports

        if quantization == "4bit":
            return BitsAndBytesConfig(
                load_in_4bit=True,
                bnb_4bit_compute_dtype=torch.bfloat16,
                bnb_4bit_quant_type="nf4",
                llm_int8_enable_fp32_cpu_offload=True,
            ), True
        if quantization == "8bit":
            return BitsAndBytesConfig(
                load_in_8bit=True,
                llm_int8_enable_fp32_cpu_offload=True,
            ), True
    except Exception as exc:
        logger.warning(
            "BitsAndBytes not available (%s). "
            "Falling back to native dtype (no quantization).", exc
        )
    return None, False


# ---------------------------------------------------------------------------
# Provider
# ---------------------------------------------------------------------------

class LLMProvider:
    def __init__(self):
        self.startup_start = time.time()
        self.model = None
        self.tokenizer = None
        self.device: str = (
            "cuda" if torch.cuda.is_available() and settings.DEVICE == "auto"
            else "cpu"
        )
        if settings.USE_LOCAL_MODEL:
            self._load_local_model()

    # ------------------------------------------------------------------
    # Model loading
    # ------------------------------------------------------------------

    def _load_local_model(self):
        import os

        print("\n--- MODEL STARTUP (qwen3b-ar) ---")
        print(f"Path      : {settings.MODEL_PATH}")
        print(f"Quant     : {settings.QUANTIZATION}")
        print(f"CUDA      : {torch.cuda.is_available()}")
        print(f"Device    : {self.device}")

        if not os.path.exists(settings.MODEL_PATH):
            logger.error("Model directory not found: %s", settings.MODEL_PATH)
            return

        try:
            # ── 1. Tokenizer ──────────────────────────────────────────
            print("Loading tokenizer …")
            self.tokenizer = AutoTokenizer.from_pretrained(
                settings.MODEL_PATH,
                trust_remote_code=True,
            )
            # Qwen2 may have pad_token == None; use eos as pad
            if self.tokenizer.pad_token_id is None:
                self.tokenizer.pad_token_id = self.tokenizer.eos_token_id
            print("Tokenizer ready.")

            # ── 2. Dtype / quantization ───────────────────────────────
            cuda_available = torch.cuda.is_available()
            bnb_config = None
            device_map = "auto"
            max_memory = None

            if cuda_available:
                # Prefer bfloat16 — matches model's native dtype
                torch_dtype = torch.bfloat16
                max_memory = {0: "3.5GiB", "cpu": "8GiB"}
                bnb_config, bnb_ok = _try_load_bnb_config(settings.QUANTIZATION)
                if not bnb_ok:
                    logger.info("Running without BNB quantization (bfloat16 GPU).")
            else:
                logger.warning("CUDA not available — loading on CPU (float32, slow).")
                torch_dtype = torch.float32
                device_map = {"": "cpu"}
                # BNB 4-bit is CUDA-only; skip entirely on CPU
                bnb_config = None

            # ── 3. Model ──────────────────────────────────────────────
            print(f"Loading model weights (device_map={device_map}) …")
            self.model = AutoModelForCausalLM.from_pretrained(
                settings.MODEL_PATH,
                quantization_config=bnb_config,
                device_map=device_map,
                max_memory=max_memory,
                torch_dtype=torch_dtype,
                trust_remote_code=True,
                low_cpu_mem_usage=True,
            )
            self.model.eval()

            elapsed = time.time() - self.startup_start
            print(f"--- MODEL READY in {elapsed:.1f}s ---")
            logger.info("qwen3b-ar loaded in %.1fs", elapsed)

        except Exception as exc:
            print(f"FATAL — model load failed: {exc}")
            logger.error("Failed to load qwen3b-ar: %s", exc, exc_info=True)
            self.model = None

    # ------------------------------------------------------------------
    # Chat template helpers
    # ------------------------------------------------------------------

    def _build_draft_messages(self, user_input: str) -> list[dict]:
        """Stage-1 messages: system persona + user turn."""
        return [
            {"role": "system", "content": settings.ARABIC_SYSTEM_PROMPT},
            {"role": "user",   "content": user_input},
        ]

    def _build_verify_messages(self, user_input: str, draft: str) -> list[dict]:
        """
        Stage-2 messages: ask the model to review and improve its own draft.
        Written entirely in Arabic so the model stays in-distribution.
        """
        verify_instruction = (
            f"راجع الرد التالي الذي قدمته لرسالة المستخدم:\n\n"
            f"رسالة المستخدم: \"{user_input}\"\n"
            f"الرد الأولي: \"{draft}\"\n\n"
            "أعد صياغة الرد بحيث:\n"
            "- يتناول مباشرة ما شاركه المستخدم\n"
            "- يكون أكثر تعاطفاً ودعماً\n"
            "- لا يحتوي على أي نص خارج الرد النهائي\n"
            "- مكتوب باللغة العربية فقط\n\n"
            "الرد المُحسَّن:"
        )
        return [
            {"role": "system",    "content": settings.ARABIC_SYSTEM_PROMPT},
            {"role": "user",      "content": user_input},
            {"role": "assistant", "content": draft},
            {"role": "user",      "content": verify_instruction},
        ]

    def _apply_template(self, messages: list[dict]) -> torch.Tensor:
        """Tokenize a message list using Qwen2 chat template."""
        input_ids = self.tokenizer.apply_chat_template(
            messages,
            tokenize=True,
            add_generation_prompt=True,
            return_tensors="pt",
        )
        return input_ids.to(self.model.device)

    # ------------------------------------------------------------------
    # Generation
    # ------------------------------------------------------------------

    def _generate_once(
        self,
        input_ids: torch.Tensor,
        max_new_tokens: int,
        temperature: float = 0.7,
        top_p: float = 0.8,
        top_k: int = 20,
    ) -> str:
        """Run a single forward pass and return the decoded continuation."""
        with torch.no_grad():
            output_ids = self.model.generate(
                input_ids,
                max_new_tokens=max_new_tokens,
                do_sample=True,
                temperature=temperature,
                top_p=top_p,
                top_k=top_k,
                repetition_penalty=1.05,
                eos_token_id=QWEN2_EOS_IDS,
                pad_token_id=self.tokenizer.pad_token_id,
            )

        # Decode only the newly generated tokens
        new_ids = output_ids[0][input_ids.shape[1]:]
        text = self.tokenizer.decode(new_ids, skip_special_tokens=False)
        return self._clean_arabic_response(text)

    def _generate_stream(
        self,
        input_ids: torch.Tensor,
        max_new_tokens: int,
        temperature: float = 0.7,
        top_p: float = 0.8,
        top_k: int = 20,
    ) -> Generator[str, None, None]:
        """
        Stream token-by-token using TextIteratorStreamer.
        Yields individual decoded pieces as they are produced.
        """
        streamer = TextIteratorStreamer(
            self.tokenizer,
            skip_prompt=True,
            skip_special_tokens=True,
        )
        gen_kwargs = dict(
            input_ids=input_ids,
            max_new_tokens=max_new_tokens,
            do_sample=True,
            temperature=temperature,
            top_p=top_p,
            top_k=top_k,
            repetition_penalty=1.05,
            eos_token_id=QWEN2_EOS_IDS,
            pad_token_id=self.tokenizer.pad_token_id,
            streamer=streamer,
        )
        thread = Thread(target=self.model.generate, kwargs=gen_kwargs)
        thread.start()

        for token_text in streamer:
            yield token_text

        thread.join()

    # ------------------------------------------------------------------
    # Arabic CoVe pipeline
    # ------------------------------------------------------------------

    def _cove_chat(self, user_input: str) -> str:
        """
        Two-stage Arabic Chain-of-Verification:
          Stage 1 — Draft an empathetic response.
          Stage 2 — Review and improve the draft (lower temperature).
        """
        max_tokens = settings.MAX_NEW_TOKENS

        # ── Stage 1: Draft ────────────────────────────────────────────
        draft_ids = self._apply_template(self._build_draft_messages(user_input))
        draft = self._generate_once(
            draft_ids,
            max_new_tokens=max_tokens,
            temperature=0.7,
        )
        print(f"[CoVe Stage 1] Draft: {draft[:100]} …")

        if not draft or len(draft) < 5:
            return self._fallback_arabic()

        # ── Stage 2: Verify / Refine ──────────────────────────────────
        verify_ids = self._apply_template(
            self._build_verify_messages(user_input, draft)
        )
        final = self._generate_once(
            verify_ids,
            max_new_tokens=max_tokens,
            temperature=0.3,   # lower temp → more conservative refinement
        )
        print(f"[CoVe Stage 2] Final: {final[:100]} …")

        if not final or len(final) < 5:
            return draft

        return final if len(final) > 10 else draft

    # ------------------------------------------------------------------
    # Post-processing
    # ------------------------------------------------------------------

    def _clean_arabic_response(self, text: str) -> str:
        """Remove Qwen2 control tokens and role-switch artefacts."""
        # Strip Qwen special tokens
        text = text.replace("<|im_end|>", "").replace("<|im_start|>", "")
        text = re.sub(r"<\|[^>]*\|>", "", text)

        # Early-stop on role-switching strings
        for stop in STOP_STRINGS:
            if stop in text:
                text = text.split(stop)[0]

        # Tidy up whitespace (preserves Arabic spacing)
        text = re.sub(r"[ \t]+", " ", text)
        text = text.strip()
        return text

    @staticmethod
    def _fallback_arabic() -> str:
        return "أنا هنا من أجلك. هل يمكنك إخباري أكثر عما تمر به؟"

    # ------------------------------------------------------------------
    # Public API — synchronous
    # ------------------------------------------------------------------

    async def generate(self, request: PredictionRequest) -> PredictionResponse:
        start = time.time()

        if not self.model:
            return self._mock_generate(request, "Model not loaded")

        try:
            # Extract the latest user message from the context
            last_user_msg = next(
                (m.content for m in reversed(request.context) if m.role == "user"),
                request.context[-1].content if request.context else "",
            )

            print(f"[predict] Input: {last_user_msg[:80]} …")
            response_text = self._cove_chat(last_user_msg)
            elapsed = time.time() - start
            print(f"[predict] Done in {elapsed:.2f}s: {response_text[:80]} …")

            tokens_used = len(self.tokenizer(response_text).input_ids)
            return PredictionResponse(
                content=response_text,
                tokens_used=tokens_used,
                confidence_score=1.0,
            )

        except Exception as exc:
            print(f"[predict] GENERATION ERROR: {exc}")
            logger.error("Inference error: %s", exc, exc_info=True)
            return self._mock_generate(request, f"Inference failed: {exc}")

    # ------------------------------------------------------------------
    # Public API — streaming generator
    # ------------------------------------------------------------------

    def generate_stream(
        self,
        request: PredictionRequest,
    ) -> Generator[str, None, None]:
        """
        Yields Arabic tokens one by one via Qwen2 chat template streaming.
        The caller (SSE route) wraps each token in a JSON/SSE envelope.

        Note: CoVe verification is skipped in streaming mode — the model
        generates directly so the user sees tokens appear in real time.
        """
        if not self.model:
            yield self._fallback_arabic()
            return

        last_user_msg = next(
            (m.content for m in reversed(request.context) if m.role == "user"),
            request.context[-1].content if request.context else "",
        )

        input_ids = self._apply_template(self._build_draft_messages(last_user_msg))

        try:
            yield from self._generate_stream(
                input_ids,
                max_new_tokens=settings.MAX_NEW_TOKENS,
                temperature=request.temperature,
            )
        except Exception as exc:
            logger.error("Streaming error: %s", exc, exc_info=True)
            yield self._fallback_arabic()

    # ------------------------------------------------------------------
    # Fallback mock (when model is not loaded)
    # ------------------------------------------------------------------

    def _mock_generate(
        self, request: PredictionRequest, status_msg: str = "Fallback"
    ) -> PredictionResponse:
        time.sleep(0.3)
        last_message = request.context[-1].content if request.context else "…"
        response_text = (
            f"[SERVICE_STATUS: {status_msg}] "
            f"أنا هنا لمساعدتك. تلقيت رسالتك: '{last_message}'"
        )
        return PredictionResponse(
            content=response_text,
            tokens_used=len(response_text.split()),
            confidence_score=0.0,
        )


# Module-level singleton — loaded once at startup
llm_provider = LLMProvider()
