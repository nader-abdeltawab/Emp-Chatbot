from app.models.schemas import PredictionRequest, PredictionResponse
from app.core.config import settings
import logging
import time
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from tqdm import tqdm

logger = logging.getLogger(__name__)

class LLMProvider:
    def __init__(self):
        self.model = None
        self.tokenizer = None
        self.device = "cuda" if torch.cuda.is_available() and settings.DEVICE == "auto" else "cpu"
        
        if settings.USE_LOCAL_MODEL:
            self._load_local_model()

    def _load_local_model(self):
        try:
            print(f"\n--- MODEL STARTUP ---")
            print(f"Path: {settings.MODEL_PATH}")
            print(f"Quantization: {settings.QUANTIZATION}")
            print(f"CUDA Available: {torch.cuda.is_available()}")
            
            import os
            if not os.path.exists(settings.MODEL_PATH):
                raise FileNotFoundError(f"Model directory not found at {settings.MODEL_PATH}")

            # 1. Device and Quantization Config
            bnb_config = None
            device_map = "auto"
            torch_dtype = torch.float16 if torch.cuda.is_available() else torch.float32
            
            # Explicit memory mapping for 4GB GPU + System RAM offload
            max_memory = None
            if torch.cuda.is_available():
                # Reserve 3.5GB for GPU (leaving some for overhead) and allow 8GB for CPU
                max_memory = {0: "3.5GiB", "cpu": "8GiB"}
                
                if settings.QUANTIZATION == "4bit":
                    bnb_config = BitsAndBytesConfig(
                        load_in_4bit=True,
                        bnb_4bit_compute_dtype=torch.float16,
                        bnb_4bit_quant_type="nf4",
                        llm_int8_enable_fp32_cpu_offload=True
                    )
                elif settings.QUANTIZATION == "8bit":
                    bnb_config = BitsAndBytesConfig(
                        load_in_8bit=True,
                        llm_int8_enable_fp32_cpu_offload=True
                    )
            else:
                logger.warning("CUDA not detected. Attempting to load on CPU.")
                device_map = {"": "cpu"}
                settings.QUANTIZATION = "none (CPU)"

            # 2. Load Tokenizer
            print("Loading Tokenizer...")
            self.tokenizer = AutoTokenizer.from_pretrained(settings.MODEL_PATH)
            print("Tokenizer loaded.")

            # 3. Load Model with Progress
            print(f"Initializing model weights on {device_map} (this may take a few minutes)...")
            self.model = AutoModelForCausalLM.from_pretrained(
                settings.MODEL_PATH,
                quantization_config=bnb_config,
                device_map=device_map,
                max_memory=max_memory,
                torch_dtype=torch_dtype,
                trust_remote_code=True,
                low_cpu_mem_usage=True,
                offload_folder="offload"
            )
            print("Model weights initialized.")
            
            # 4. Warm-up
            print("Skipping warmup for stability...")
            # self._warmup_inference()
            
            print("--- MODEL READY! ---")
            logger.info("Model loaded successfully!")

        except Exception as e:
            print(f"FATAL ERROR during model load: {str(e)}")
            logger.error(f"Failed to load local model: {e}")
            logger.warning("Falling back to MOCK provider.")
            self.model = None

    def _warmup_inference(self):
        if self.model and self.tokenizer:
            inputs = self.tokenizer("Hello", return_tensors="pt").to(self.model.device)
            with torch.no_grad():
                self.model.generate(**inputs, max_new_tokens=5)

    def _format_chat_template(self, context):
        # Convert List[ChatMessage] to list of dicts for tokenizer
        messages = [{"role": msg.role, "content": msg.content} for msg in context]
        return self.tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)

    async def generate(self, request: PredictionRequest) -> PredictionResponse:
        start_time = time.time()
        
        # FALLBACK: If model failed to load or disabled
        if not self.model:
            return self._mock_generate(request, "Model not loaded (self.model is None)")

        try:
            # 1. Format Prompt
            prompt = self._format_chat_template(request.context)
            print(f"Generating for prompt: {prompt[:50]}...")
            
            # 2. Tokenize & Move to Device
            inputs = self.tokenizer(prompt, return_tensors="pt").to(self.model.device)
            
            # 3. Generate
            with torch.no_grad():
                outputs = self.model.generate(
                    **inputs,
                    max_new_tokens=150,
                    do_sample=True,
                    temperature=0.7,
                    top_p=0.9,
                    repetition_penalty=1.1,
                    pad_token_id=self.tokenizer.eos_token_id
                )

            # 4. Decode
            full_response = self.tokenizer.decode(outputs[0][inputs.input_ids.shape[1]:], skip_special_tokens=False)
            
            # --- TRUNCATION LOGIC ---
            # Stop if the model starts generating the user's role or custom end tokens
            stop_tokens = ["<|end|>", "<|user|>", "<|prompt|>", "</s>", "<|assistant|>", "<|endofprompt>"]
            response_text = full_response
            
            for stop in stop_tokens:
                if stop in response_text:
                    response_text = response_text.split(stop)[0]
            
            # Clean up any residual special tokens
            response_text = response_text.replace("<|end|>", "").replace("</s>", "").strip()
            
            print(f"Generation successful: {response_text[:50]}...")
            
            return PredictionResponse(
                content=response_text,
                tokens_used=len(outputs[0]),
                confidence_score=1.0
            )

        except Exception as e:
            print(f"GENERATION ERROR: {str(e)}")
            logger.error(f"Inference error: {e}")
            return self._mock_generate(request, f"Inference failed: {str(e)}")

    def _mock_generate(self, request: PredictionRequest, status_msg: str = "Fallback") -> PredictionResponse:
        time.sleep(0.5)
        last_message = request.context[-1].content if request.context else "..."
        response_text = f"[SERVICE_STATUS: {status_msg}] Hello! I received your message: '{last_message}'"
        
        return PredictionResponse(
            content=response_text,
            tokens_used=len(response_text.split()),
            confidence_score=0.99
        )

llm_provider = LLMProvider()
