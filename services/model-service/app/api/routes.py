import json
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from app.models.schemas import PredictionRequest, PredictionResponse
from app.services.llm_provider import llm_provider

router = APIRouter()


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
