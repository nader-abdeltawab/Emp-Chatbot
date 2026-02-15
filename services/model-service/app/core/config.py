from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Model Service"
    OPENAI_API_KEY: str = "sk-mock-key" # Default mock key
    MODEL_ID: str = "gpt-3.5-turbo"
    
    class Config:
        env_file = ".env"

settings = Settings()
