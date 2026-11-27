import json
import secrets
from fastapi import APIRouter, HTTPException, Security, Depends, status
from fastapi.security import APIKeyHeader, HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from app.models.schemas import PredictionRequest, PredictionResponse
from app.services.llm_provider import llm_provider
from app.core.config import settings

api_key_header = APIKeyHeader(name="x-api-key", auto_error=False)
bearer_auth = HTTPBearer(auto_error=False)


async def verify_api_key(
    header_key: str | None = Security(api_key_header),
    bearer_creds: HTTPAuthorizationCredentials | None = Security(bearer_auth),
):
    """
    Validates API key if settings.API_KEY is configured using constant-time comparison.
    Supports either 'x-api-key' header or 'Authorization: Bearer <key>'.
    """
    if not settings.API_KEY:
        return

    provided_key = header_key or (bearer_creds.credentials if bearer_creds else None)
    if not provided_key or not secrets.compare_digest(provided_key, settings.API_KEY):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
        )


router = APIRouter(dependencies=[Depends(verify_api_key)])


@router.post("/predict", response_model=PredictionResponse)
async def predict(request: PredictionRequest):
    """Synchronous CoVe-verified prediction (two-stage Arabic generation)."""
    try:
        response = await llm_provider.generate(request)
        return response
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/predict/stream")
async def predict_stream(request: PredictionRequest):
    """
    Server-Sent Events endpoint — streams tokens as they are generated.
    Each event is a JSON line:
      {"token": "…", "done": false}
    The final sentinel event:
      {"token": "", "done": true, "tokens_used": N}
    """
    def _sse_generator():
        collected: list[str] = []
        try:
            for token in llm_provider.generate_stream(request):
                if not token:
                    continue
                collected.append(token)
                payload = json.dumps({"token": token, "done": False}, ensure_ascii=False)
                yield f"data: {payload}\n\n"
        except Exception as exc:
            err = json.dumps({"token": "", "done": True, "error": str(exc)}, ensure_ascii=False)
            yield f"data: {err}\n\n"
            return

        full_text = "".join(collected)
        tokens_used = (
            len(llm_provider.tokenizer(full_text).input_ids)
            if llm_provider.tokenizer
            else len(full_text.split())
        )
        done_payload = json.dumps(
            {"token": "", "done": True, "tokens_used": tokens_used},
            ensure_ascii=False,
        )
        yield f"data: {done_payload}\n\n"

    return StreamingResponse(
        _sse_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
