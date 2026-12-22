from functools import lru_cache 
from pydantic_settings import BaseSettings, SettingsConfigDict 


class Settings(BaseSettings): 
    app_name: str = "My Portfolio"
    database_url: str = "sqlite:///./portfolio.db"
    owner_email: str = "you@example.com"
    resend_api_key: str = ""
    resend_from_email: str = "onboarding@resend.dev" 


    model_config = SettingsConfigDict(
        env_file=".env", 
        env_file_encoding="utf-8",
        extra="ignore"
    ) 

@lru_cache
def get_settings() -> Settings:
    return Settings()