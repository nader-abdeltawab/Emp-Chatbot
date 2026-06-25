from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Literal

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str

class PredictionRequest(BaseModel):
    model_id: Optional[str] = None
    context: List[ChatMessage] = Field(..., min_length=1)
    temperature: float = Field(0.7, ge=0.0, le=2.0)
    max_tokens: int = Field(256, ge=1, le=2048)

    @field_validator('context')
    @classmethod
    def check_context_starts_with_user(cls, v: List[ChatMessage]) -> List[ChatMessage]:
        if len(v) > 0 and v[0].role != "user":
            raise ValueError("Context must start with role=user")
        return v

class PredictionResponse(BaseModel):
    content: str
    tokens_used: int
    confidence_score: float

class StreamChunk(BaseModel):
    """Single token/chunk emitted by the SSE streaming endpoint."""
    token: str
    done: bool = False
    tokens_used: Optional[int] = None
