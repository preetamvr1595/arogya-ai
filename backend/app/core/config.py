from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    app_env: str = "development"
    demo_mode: bool = True
    # SQLite by default so the app starts with zero setup; Postgres in Docker.
    database_url: str = "sqlite:///./arogyaai.db"
    redis_url: str = ""

    gemini_api_key: str = ""
    gemini_model: str = "gemini-flash-lite-latest"

    sarvam_api_key: str = ""
    sarvam_stt_model: str = "saaras:v3"
    sarvam_tts_model: str = "bulbul:v3"
    sarvam_tts_speaker: str = "aditya"
    sarvam_tts_speaker_kn: str = "gokul"

    # Groq — fast LLM fallback (OpenAI-compatible)
    groq_api_key: str = ""
    groq_model: str = "qwen/qwen3.8-27b"

    # Tavily AI — Real-time Web Search
    tavily_api_key: str = ""

    google_maps_api_key: str = ""
    jwt_secret: str = "development-only-change-me"
    admin_pin: str = "2026"
    cors_origins: str = "*"


settings = Settings()
