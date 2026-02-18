from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Model Service"
    OPENAI_API_KEY: str = "sk-mock-key" # Default mock key
    MODEL_ID: str = "gpt-3.5-turbo"
    MODEL_PATH: str = "d:\\Projects\\Grad\\chat-bot\\Emp-Chatbot\\empathetic_chatbot_merged"
    USE_LOCAL_MODEL: bool = True
    QUANTIZATION: str = "4bit"
    DEVICE: str = "auto"
    PORT: int = 50051
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    
    model_config = {
        "env_file": ".env",
        "extra": "ignore"
    }

settings = Settings()
