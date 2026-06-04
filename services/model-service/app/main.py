from fastapi import FastAPI
from app.api.routes import router as api_router
from app.core.config import settings
import logging
import sys

# Configure logging to output to stdout
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)

logger = logging.getLogger(__name__)

app = FastAPI(title=settings.PROJECT_NAME)

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health")
def health_check():
    from app.services.llm_provider import llm_provider  # avoid circular at import time
    return {
        "status": "ok",
        "service": "model-service",
        "model": "qwen3b-ar",
        "model_loaded": llm_provider.model is not None,
        "model_path": settings.MODEL_PATH,
        "device": llm_provider.device,
    }

if __name__ == "__main__":
    import uvicorn
    # Set reload=False to prevent double-loading the heavy AI model
    uvicorn.run("app.main:app", host="0.0.0.0", port=50051, reload=False)
