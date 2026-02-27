"""
GeoTrace Intelligence - Image Schema

SQLAlchemy model + Pydantic schemas for image data.
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from sqlalchemy import Column, String, Float, DateTime, Text
from app.dependencies import Base


# ========== SQLAlchemy ORM Model ==========

class ImageRecord(Base):
    """Database table for uploaded images."""
    __tablename__ = "images"

    id = Column(String, primary_key=True)
    session_id = Column(String, nullable=True, index=True)
    filename = Column(String, nullable=False)
    filepath = Column(String, nullable=False)
    content_type = Column(String, nullable=False)
    file_size = Column(Float, nullable=True)

    # EXIF Metadata
    camera_make = Column(String, nullable=True)
    camera_model = Column(String, nullable=True)
    datetime_original = Column(DateTime, nullable=True)
    gps_latitude = Column(Float, nullable=True)
    gps_longitude = Column(Float, nullable=True)

    # Analysis results
    analysis_status = Column(String, default="pending")  # pending, processing, completed, failed
    location_name = Column(Text, nullable=True)
    confidence_score = Column(Float, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)


# ========== Pydantic Response Schemas ==========

class ImageUploadResponse(BaseModel):
    """Response after successful image upload."""
    image_id: str
    filename: str
    filepath: str
    content_type: str
    file_size: float
    uploaded_at: str

    class Config:
        from_attributes = True


class ImageMetadata(BaseModel):
    """Extracted metadata from an image."""
    camera_make: Optional[str] = None
    camera_model: Optional[str] = None
    datetime_original: Optional[str] = None
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    image_width: Optional[int] = None
    image_height: Optional[int] = None
    orientation: Optional[str] = None
    software: Optional[str] = None
    has_gps: bool = False

    class Config:
        from_attributes = True


class AnalysisResult(BaseModel):
    """Full analysis result for an image."""
    image_id: str
    metadata: ImageMetadata
    location: Optional[dict] = None
    inference_method: str = Field(description="'gps_direct' or 'fallback_inference'")
    signals: dict = Field(default_factory=dict)
    confidence: dict = Field(default_factory=dict)
    explanation: Optional[list] = None

    class Config:
        from_attributes = True
