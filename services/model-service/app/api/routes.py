from fastapi import APIRouter, HTTPException, Depends
from app.models.schemas import PredictionRequest, PredictionResponse
from app.services.llm_provider import llm_provider

router = APIRouter()

@router.post("/predict", response_model=PredictionResponse)
async def predict(request: PredictionRequest):
    try:
        response = await llm_provider.generate(request)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
