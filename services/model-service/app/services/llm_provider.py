from app.models.schemas import PredictionRequest, PredictionResponse
import random
import time

class LLMProvider:
    async def generate(self, request: PredictionRequest) -> PredictionResponse:
        # Simulate network latency
        time.sleep(0.5)
        
        last_message = request.context[-1].content if request.context else "..."
        
        # Mock logic: Echo back with a prefix
        response_text = f"Keep your mock responses creative! You said: '{last_message}'"
        
        return PredictionResponse(
            content=response_text,
            tokens_used=len(response_text.split()),
            confidence_score=0.99
        )

llm_provider = LLMProvider()
