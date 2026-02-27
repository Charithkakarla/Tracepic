"""
GeoTrace Intelligence - Application Configuration

Loads environment variables using pydantic-settings.
Single source of truth for all config values.
"""

from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    """Application settings loaded from .env file."""

    # Application
    APP_NAME: str = "GeoTrace Intelligence"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_PREFIX: str = "/api"

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Database (PostgreSQL with asyncpg driver)
    DATABASE_URL: str = "postgresql+asyncpg://postgres:Charith@localhost:5432/geotrace"

    # Google Vision API
    GOOGLE_APPLICATION_CREDENTIALS: str = ""
    GOOGLE_CLOUD_API_KEY: str = ""

    # Scraping (Wikimedia Commons — no API key needed)

    # Apache Tika (Docker)
    TIKA_SERVER_ENDPOINT: str = "http://localhost:9998"

    # Upload settings (no file type restrictions — Tika handles all formats)
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE_MB: int = 10000

    # YOLO Model
    YOLO_MODEL_PATH: str = "yolov8n.pt"

    # Tesseract OCR
    TESSERACT_PATH: str = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

    # Grok AI (xAI) — set via GROK_API_KEY in .env
    GROK_API_KEY: str = ""

    # Geocoding
    GEOCODING_USER_AGENT: str = "geotrace-intelligence"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


# Singleton settings instance
settings = Settings()
