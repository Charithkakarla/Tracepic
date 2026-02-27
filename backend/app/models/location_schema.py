"""
GeoTrace Intelligence - Location Schema

Pydantic models for location and geospatial data.
"""

from typing import Optional, List
from pydantic import BaseModel, Field


class GeoCoordinates(BaseModel):
    """Latitude/Longitude pair with optional altitude."""
    latitude: float
    longitude: float
    altitude: Optional[float] = None


class LocationResult(BaseModel):
    """Resolved location information."""
    coordinates: Optional[GeoCoordinates] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    country_code: Optional[str] = None
    postal_code: Optional[str] = None
    source: str = Field(description="How location was determined: gps, landmark, ocr, scene, fused")
    uncertainty_radius_km: Optional[float] = Field(
        None,
        description="Uncertainty radius in km. 0 for exact GPS, larger for inferred."
    )


class LocationSignal(BaseModel):
    """A single location signal from one analysis method."""
    source: str  # "gps", "landmark", "ocr", "scene", "device_tz"
    location: Optional[LocationResult] = None
    raw_data: Optional[dict] = None
    confidence: float = Field(ge=0.0, le=1.0, description="Signal confidence 0-1")
    weight: float = Field(default=1.0, description="Weight for fusion scoring")


class FusedLocation(BaseModel):
    """Final fused location from multiple signals."""
    best_location: LocationResult
    all_signals: List[LocationSignal] = []
    fusion_method: str = "weighted_average"
    agreement_score: float = Field(
        ge=0.0, le=1.0,
        description="How much signals agree with each other"
    )
