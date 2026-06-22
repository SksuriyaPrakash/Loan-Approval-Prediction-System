import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:123@localhost:5432/loan_approval_db"
    )
    JWT_SECRET: str = os.getenv(
        "JWT_SECRET", 
        "supersecretjwtkeyforloanapprovalmanagementsystem_12345"
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads")

    class Config:
        env_file = ".env"

settings = Settings()
