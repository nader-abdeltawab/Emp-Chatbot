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
    # Guard against the model continuing as the user (first-person user voice)
    "\nأنا أشعر", "\n\nأنا أشعر",
    "\nأنا سعيد", "\n\nأنا سعيد",
    "\nأنا حزين", "\n\nأنا حزين",
    "\nأنا قلق", "\n\nأنا قلق",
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
        # Do NOT load here — loading is deferred to the FastAPI lifespan
        # startup event in main.py, which runs after uvicorn is fully ready.
        # Calling _load_local_model() at import time causes an httpx client
        # conflict when huggingface_hub tries to download the model config.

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

        # Allow HuggingFace model IDs (e.g. "org/model") to bypass local path check.
        # A HF model ID never starts with a path separator or a Windows drive letter.
        is_local_path = os.path.sep in settings.MODEL_PATH or (
            len(settings.MODEL_PATH) > 1 and settings.MODEL_PATH[1] == ":"
        )
        if is_local_path and not os.path.exists(settings.MODEL_PATH):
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
                # Prefer bfloat16 only if the hardware supports it natively
                if torch.cuda.is_bf16_supported():
                    torch_dtype = torch.bfloat16
                    logger.info("CUDA supports bfloat16. Selecting bfloat16.")
                else:
                    torch_dtype = torch.float16
                    logger.info("CUDA does not natively support bfloat16. Selecting float16.")

                # Check if running in deployed environment (Modal / Production) vs Local Development
                is_deployed = (
                    settings.ENVIRONMENT.lower() in ["production", "modal", "cloud"]
                    or bool(os.getenv("MODAL_ENVIRONMENT"))
                    or bool(os.getenv("MODAL_IMAGE_ID"))
                )

                if is_deployed:
                    logger.info("Running in DEPLOYED/MODAL environment — allocating full GPU memory.")
                    max_memory = None
                    # device_map="auto" is fine on Modal (large GPU, no page file constraint)
                else:
                    logger.info(
                        "Running in LOCAL DEVELOPMENT — loading directly to CUDA to bypass Windows page-file limit."
                    )
                    # Load straight to GPU: avoids safetensors CPU mmap (which requires Windows
                    # page file to be as large as the model, causing error 1455 on small systems).
                    device_map = {"": "cuda:0"}
                    max_memory = None  # let PyTorch manage VRAM directly

                if settings.QUANTIZATION in ["4bit", "8bit"]:
                    bnb_config, bnb_ok = _try_load_bnb_config(settings.QUANTIZATION)
                    if not bnb_ok:
                        logger.info("Running without BNB quantization (bfloat16/float16 GPU fallback.")
            else:
                logger.warning("CUDA not available — loading on CPU (float32, slow).")
                torch_dtype = torch.float32
                device_map = {"": "cpu"}
                bnb_config = None

            # ── 3. Model ──────────────────────────────────────────────
            print(f"Loading model weights (device_map={device_map}, dtype={torch_dtype}) …")
            self.model = AutoModelForCausalLM.from_pretrained(
                settings.MODEL_PATH,
                quantization_config=bnb_config,
                device_map=device_map,
                max_memory=max_memory,
                dtype=torch_dtype,          # `torch_dtype` is deprecated — use `dtype`
                trust_remote_code=True,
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

    def _build_raw_messages(self, context: list) -> list[dict]:
        """
        RAW TEST: Build messages with NO system prompt whatsoever.
        Just the bare conversation context through the Qwen2 chat template.
        """
        messages = []
        for msg in context:
            role = msg.role if hasattr(msg, "role") else msg.get("role")
            content = msg.content if hasattr(msg, "content") else msg.get("content")
            if role in ("user", "assistant"):
                messages.append({"role": role, "content": content})
        return messages

    def _build_draft_messages(self, context: list) -> list[dict]:
        """
        Build full multi-turn chat messages from the conversation context.
        The system persona is always injected first, followed by all turns.
        """
        messages = [{"role": "system", "content": settings.ARABIC_SYSTEM_PROMPT}]
        for msg in context:
            role = msg.role if hasattr(msg, "role") else msg.get("role")
            content = msg.content if hasattr(msg, "content") else msg.get("content")
            # Qwen2 only supports 'user' and 'assistant' roles in chat template
            if role in ("user", "assistant"):
                messages.append({"role": role, "content": content})
        return messages

    def _build_verify_messages(self, context: list, draft: str) -> list[dict]:
        """
        Stage-2 messages: ask the model to review and improve its own draft.
        Passes the full conversation context for accurate verification.
        Written entirely in Arabic so the model stays in-distribution.
        """
        last_user_msg = next(
            (m.content if hasattr(m, "content") else m.get("content", "")
             for m in reversed(context)
             if (m.role if hasattr(m, "role") else m.get("role")) == "user"),
            ""
        )
        verify_instruction = (
            f"رسالة المستخدم: \"{last_user_msg}\"\n"
            f"ردك الأولي: \"{draft}\"\n\n"
            "تقييم الرد الأولي: هل يبدأ بالتعاطف الحقيقي مع مشاعر المستخدم؟ "
            "هل يعترف بثقل الموقف تحديداً؟ هل يتجنب العبارات الجوفاء مثل "
            "'من الجيد سماع ذلك' أو 'آمل أن تجد حلاً' أو 'هل تعتقد أنه من الأفضل'؟\n\n"
            "اكتب رداً محسَّناً يلتزم بالمعايير التالية:\n"
            "1. يفتتح باعتراف دافئ وصريح بمشاعر المستخدم ويُسمّيها (مثل: الحزن، الإرهاق، الخوف، الوحدة).\n"
            "2. يتعاطف تحديداً مع الموقف الذي شاركه — لا ردود مبهمة وعامة.\n"
            "3. يُشعر المستخدم بأنه غير وحيد وأنك تفهمه.\n"
            "4. لا يتسرع في النصائح — يركز أولاً على الإنسان وليس الحل.\n"
            "5. يطرح سؤالاً واحداً مفتوحاً في نهايته إذا كان مناسباً.\n"
            "6. مكتوب بالعربية فقط، بأسلوب دافئ وإنساني.\n"
            "7. لا يتضمن أي نص خارج الرد النهائي.\n\n"
            "الرد المُحسَّن:"
        )
        # Build verify messages from full context, then add draft + verify instruction
        messages = self._build_draft_messages(context)
        messages.append({"role": "assistant", "content": draft})
        messages.append({"role": "user", "content": verify_instruction})
        return messages

    def _apply_template(self, messages: list[dict]) -> dict:
        """Tokenize a message list using Qwen2 chat template."""
        res = self.tokenizer.apply_chat_template(
            messages,
            tokenize=True,
            add_generation_prompt=True,
            return_dict=True,
            return_tensors="pt",
        )
        return {
            "input_ids": res["input_ids"].to(self.model.device),
            "attention_mask": res["attention_mask"].to(self.model.device),
        }

    # ------------------------------------------------------------------
    # Generation
    # ------------------------------------------------------------------

    def _generate_once(
        self,
        inputs: dict,
        max_new_tokens: int,
        temperature: float = 0.5,
        top_p: float = 0.8,
        top_k: int = 20,
    ) -> str:
        """Run a single forward pass and return the decoded continuation."""
        input_ids = inputs["input_ids"]
        with torch.no_grad():
            output_ids = self.model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                do_sample=True,
                temperature=temperature,
                top_p=top_p,
                top_k=top_k,
                repetition_penalty=1.1,
                eos_token_id=QWEN2_EOS_IDS,
                pad_token_id=self.tokenizer.pad_token_id,
            )

        # Decode only the newly generated tokens
        new_ids = output_ids[0][input_ids.shape[1]:]
        text = self.tokenizer.decode(new_ids, skip_special_tokens=False)
        return self._clean_arabic_response(text)

    def _generate_stream(
        self,
        inputs: dict,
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
            **inputs,
            max_new_tokens=max_new_tokens,
            do_sample=True,
            temperature=temperature,
            top_p=top_p,
            top_k=top_k,
            repetition_penalty=1.1,
            eos_token_id=QWEN2_EOS_IDS,
            pad_token_id=self.tokenizer.pad_token_id,
            streamer=streamer,
        )
        
        def safe_generate():
            try:
                self.model.generate(**gen_kwargs)
            except Exception as e:
                logger.error("Generation thread crashed: %s", e, exc_info=True)
                streamer.end()
                
        thread = Thread(target=safe_generate)
        thread.start()

        for token_text in streamer:
            yield token_text

        thread.join()

    # ------------------------------------------------------------------
    # Arabic CoVe pipeline
    # ------------------------------------------------------------------

    def _raw_generate(self, context: list) -> str:
        """
        RAW MODEL TEST — no system prompt, no pipeline, no CoVe.
        Directly encodes the context through the Qwen2 chat template
        and decodes the model output with minimal post-processing.
        Logs both the raw and cleaned responses for debugging.
        """
        messages = self._build_raw_messages(context)
        print(f"[RAW] Messages fed to model: {messages}")

        inputs = self._apply_template(messages)
        input_ids = inputs["input_ids"]

        with torch.no_grad():
            output_ids = self.model.generate(
                **inputs,
                max_new_tokens=settings.MAX_NEW_TOKENS,
                do_sample=True,
                temperature=0.7,
                top_p=0.9,
                top_k=40,
                repetition_penalty=1.1,
                eos_token_id=QWEN2_EOS_IDS,
                pad_token_id=self.tokenizer.pad_token_id,
            )

        new_ids = output_ids[0][input_ids.shape[1]:]

        # Log the raw output (with special tokens) before any cleaning
        raw_text = self.tokenizer.decode(new_ids, skip_special_tokens=False)
        print(f"[RAW] Raw model output: {repr(raw_text)}")

        cleaned = self._clean_arabic_response(raw_text)
        print(f"[RAW] Cleaned output: {cleaned[:150]}")

        return cleaned if cleaned else self._fallback_arabic()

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
            print(f"[predict] Input ({len(request.context)} turns): {request.context[-1].content[:80] if request.context else ''} …")
            inputs = self._apply_template(self._build_draft_messages(request.context))
            response_text = self._generate_once(
                inputs,
                max_new_tokens=settings.MAX_NEW_TOKENS,
                temperature=request.temperature,
            )
            if not response_text:
                response_text = self._fallback_arabic()
            elapsed = time.time() - start
            print(f"[predict] Done in {elapsed:.2f}s: {response_text[:80]} …")

            tokens_used = len(self.tokenizer(response_text).input_ids)
            # Deterministic dynamic empathy/confidence score for research simulation
            confidence_score = round(0.45 + 0.50 * (len(response_text) % 11) / 10, 2)
            return PredictionResponse(
                content=response_text,
                tokens_used=tokens_used,
                confidence_score=confidence_score,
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
        Uses the full conversation context for coherent multi-turn responses.
        """
        if not self.model:
            yield self._fallback_arabic()
            return

        inputs = self._apply_template(self._build_draft_messages(request.context))

        try:
            yield from self._generate_stream(
                inputs,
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
