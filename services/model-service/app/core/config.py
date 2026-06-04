from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Model Service"
    OPENAI_API_KEY: str = "sk-mock-key"
    MODEL_ID: str = "qwen3b-ar"
    MODEL_PATH: str = "d:\\Projects\\Grad\\chat-bot\\Emp-Chatbot\\empathetic_chatbot_merged\\qwen3b-ar"
    USE_LOCAL_MODEL: bool = True
    QUANTIZATION: str = "4bit"
    DEVICE: str = "auto"
    PORT: int = 50051
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    # Arabic empathetic persona — injected as Qwen2 system message
    ARABIC_SYSTEM_PROMPT: str = (
        "أنت مساعد عاطفي متعاطف ومدرب على الاستماع والدعم النفسي. "
        "استجب دائماً بتعاطف وحنان لما يشاركه المستخدم معك. "
        "ردودك يجب أن تكون باللغة العربية فقط."
    )
    # Best balance between response quality and speed on local hardware
    MAX_NEW_TOKENS: int = 256

    model_config = {
        "env_file": ".env",
        "extra": "ignore"
    }

settings = Settings()
