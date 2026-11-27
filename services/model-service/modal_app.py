import os
# pyrefly: ignore [missing-import]
import modal

# 1. Define the persistent volume for storing model weights (approx 6.17 GB).
# This prevents downloading or uploading model weights on every container start.
volume = modal.Volume.from_name("qwen3b-ar-volume", create_if_missing=True)

# 2. Build the container image with the required system libraries and Python packages,
# and mount the local 'app' directory into the container at '/root/app'.
app_dir = os.path.join(os.path.dirname(__file__), "app")

image = (
    modal.Image.debian_slim()
    .apt_install("git")
    .pip_install(
        "fastapi==0.110.0",
        "uvicorn==0.29.0",
        "pydantic>=2.9.0",
        "pydantic-settings",
        "python-dotenv==1.0.1",
        "openai==1.14.2",
        "httpx==0.27.0",
        "torch",
        "transformers>=4.40.0",
        "accelerate",
        "bitsandbytes",
        "sentencepiece",
        "scipy",
        "colorama",
        "tqdm"
    )
    .add_local_dir(app_dir, remote_path="/root/app")
)

# 3. Define the Modal App
app = modal.App("emp-chatbot-model-service")

# 4. Define the Class-based ASGI Application to manage container lifecycle.
@app.cls(
    image=image,
    gpu="T4",               # GPU type: T4 (16GB VRAM, low cost ~$0.59/hr, $0 when idle)
    volumes={"/models": volume},
    timeout=300,            # 5-minute timeout to allow initial cold-start model load
    secrets=[
        modal.Secret.from_name("qwen3b-ar-api-key"),
        modal.Secret.from_dict({
            "MODEL_PATH": "/models/qwen3b-ar",
            "QUANTIZATION": "none",
            "DEVICE": "auto",
            "USE_LOCAL_MODEL": "true",
            "ENVIRONMENT": "modal",
        })
    ]
)
class ModelService:
    @modal.enter()
    def startup(self):
        import os
        import shutil

        target_dir = "/models/qwen3b-ar"
        os.makedirs(target_dir, exist_ok=True)

        # 1. Resolve files if they were uploaded with Git Bash path prefix (C:/Program Files/Git)
        git_bash_dir = "/models/C:/Program Files/Git"
        search_dirs = [git_bash_dir, "/models"]

        for s_dir in search_dirs:
            if os.path.exists(s_dir) and s_dir != target_dir:
                for fname in os.listdir(s_dir):
                    src_file = os.path.join(s_dir, fname)
                    if os.path.isfile(src_file):
                        dst_file = os.path.join(target_dir, fname)
                        if not os.path.exists(dst_file):
                            try:
                                os.symlink(src_file, dst_file)
                                print(f"Linked {fname} -> {target_dir}")
                            except Exception:
                                try:
                                    os.link(src_file, dst_file)
                                except Exception:
                                    shutil.copyfile(src_file, dst_file)

        # 2. HuggingFace expects `model.safetensors` for single-shard weights
        m001 = os.path.join(target_dir, "model-001.safetensors")
        msafe = os.path.join(target_dir, "model.safetensors")
        if os.path.exists(m001) and not os.path.exists(msafe):
            print("Mapping model-001.safetensors -> model.safetensors...")
            try:
                os.symlink(m001, msafe)
            except Exception:
                try:
                    os.link(m001, msafe)
                except Exception:
                    shutil.copyfile(m001, msafe)

        print(f"Contents of {target_dir}: {os.listdir(target_dir)}")

        # 3. Load the model into GPU memory
        print("Starting model-service container — loading LLM into T4 GPU...")
        from app.services.llm_provider import llm_provider
        llm_provider._load_local_model()
        print("LLM loaded and ready on GPU.")

    @modal.asgi_app()
    def fastapi_app(self):
        from app.main import app as web_app
        return web_app

