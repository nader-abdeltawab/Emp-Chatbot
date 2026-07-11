from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.api.routes import router as api_router
from app.core.config import settings
import logging
import sys
import asyncio

# Configure logging to output to stdout
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Load the LLM model after uvicorn is fully started.
    Running inside lifespan avoids the httpx client conflict
    that occurs when huggingface_hub tries to download a model
    at module-import time (especially with --reload mode).
    """
    logger.info("Starting model-service — loading LLM in background thread …")
    from app.services.llm_provider import llm_provider
    # Run blocking model download/load in a thread so we don't block the event loop
    await asyncio.to_thread(llm_provider._load_local_model if not llm_provider.model else lambda: None)
    logger.info("LLM ready. model-service is accepting requests.")
    yield
    # Shutdown: nothing special needed
    logger.info("model-service shutting down.")


app = FastAPI(title=settings.PROJECT_NAME, lifespan=lifespan)

app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/health")
def health_check():
    from app.services.llm_provider import llm_provider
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
    # Never use reload=True with a heavy LLM — it spawns subprocesses
    # that conflict with the huggingface_hub httpx download client.
    uvicorn.run("app.main:app", host="0.0.0.0", port=50051, reload=False)
