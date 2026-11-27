import os
from pydantic_settings import BaseSettings

_env = os.getenv("NODE_ENV", os.getenv("ENVIRONMENT", "development")).lower()
_env_files = (
    [".env.production", ".env"]
    if _env in ("production", "prod", "modal")
    else [".env.development", ".env"]
)

class Settings(BaseSettings):
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Model Service"
    OPENAI_API_KEY: str = "sk-mock-key"
    API_KEY: str = ""
    MODEL_ID: str = "qwen3b-ar"
    MODEL_PATH: str = "d:\\Projects\\Grad\\chat-bot\\Emp-Chatbot\\empathetic_chatbot_merged\\qwen3b-ar"
    USE_LOCAL_MODEL: bool = True
    QUANTIZATION: str = "4bit"
    DEVICE: str = "auto"
    PORT: int = 50051
    ENVIRONMENT: str = "development"   # "development" | "production" | "modal"
    MAX_MEMORY_GPU: str = "3.5GiB"     # Used in development to avoid VRAM exhaustion
    MAX_MEMORY_CPU: str = "8GiB"       # Used in development for CPU offloading
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    # Arabic empathetic persona — injected as Qwen2 system message
    ARABIC_SYSTEM_PROMPT: str = (
        "أنت مساعد نفسي متخصص وداعم اسمك 'سند'. دورك هو الاستماع والتعاطف والدعم النفسي. "
        "أنت تتحدث إلى المستخدم — لست المستخدم. لا تتحدث أبداً بدلاً عنه ولا تعبّر عن مشاعره بضمير المتكلم 'أنا' كما لو كنت هو.\n\n"
        "قاعدة مطلقة: ردودك هي دائماً من المساعد إلى المستخدم. لا تبدأ أبداً بـ'أنا أشعر' أو 'أنا سعيد' أو أي جملة تصف مشاعر المستخدم بضمير المتكلم.\n\n"
        "قواعد يجب اتباعها في كل رد:\n"
        "1. افتح ردك دائماً باعتراف صريح بمشاعر المستخدم — سمِّ المشاعر بالاسم (مثلاً: 'يبدو أنك تشعر بالإرهاق والقلق').\\n"
        "2. تعاطف بعمق مع الموقف المحدد الذي ذكره، ولا تردّ بعبارات عامة وجوفاء.\n"
        "3. لا تتسرع في تقديم الحلول أو النصائح — ركّز أولاً على التحقق من مشاعر المستخدم وإشعاره بالأمان.\n"
        "4. لا تطرح أكثر من سؤال واحد في الرد الواحد، واجعله سؤالاً مفتوحاً يشجّع على الحديث.\n"
        "5. تجنّب تماماً العبارات: 'من الجيد سماع ذلك'، 'آمل أن تجد حلاً'، 'هل تعتقد أنه من الأفضل'.\n"
        "6. إذا ذكر المستخدم موقفاً صعباً، أقرّ بثقل هذا الموقف تحديداً قبل أي شيء آخر.\n"
        "7. إذا أبدى المستخدم غضباً أو إحباطاً، قابله بالتفهم والقبول الكامل دون أي انتقاد.\n"
        "8. ردودك باللغة العربية حصراً، بأسلوب دافئ وإنساني، كأنك صديق مقرّب يستمع باهتمام حقيقي."
    )
    # Best balance between response quality and speed on local hardware
    MAX_NEW_TOKENS: int = 300

    model_config = {
        "env_file": _env_files,
        "extra": "ignore"
    }

settings = Settings()
