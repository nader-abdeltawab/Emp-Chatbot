from pydantic import BaseModel
from typing import List, Optional

class ChatMessage(BaseModel):
    role: str
    content: str

class PredictionRequest(BaseModel):
    model_id: Optional[str] = None
    context: List[ChatMessage]
    temperature: float = 0.7
    max_tokens: int = 150

class PredictionResponse(BaseModel):
    content: str
    tokens_used: int
    confidence_score: float
