from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    demo_mode: bool = True
    # SQLite by default so the app starts with zero setup; Postgres in Docker.
    database_url: str = "sqlite:///./arogyaai.db"
    redis_url: str = ""

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"

    sarvam_api_key: str = ""
    sarvam_stt_model: str = "saaras:v4"
    sarvam_tts_model: str = "bulbul:v4-flash"

    google_maps_api_key: str = ""
    jwt_secret: str = "development-only-change-me"
    admin_pin: str = "2026"
    cors_origins: str = "*"


settings = Settings()
