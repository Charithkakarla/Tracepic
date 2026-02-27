"""
GeoTrace Intelligence - Movement Schema

Models for movement reconstruction and timeline.
"""

from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field


class Waypoint(BaseModel):
    """A single point in the movement timeline."""
    image_id: str
    filename: str
    timestamp: Optional[datetime] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_name: Optional[str] = None
    confidence: float = 0.0
    order_index: int = 0


class MovementSegment(BaseModel):
    """A segment between two waypoints."""
    from_waypoint: Waypoint
    to_waypoint: Waypoint
    distance_km: Optional[float] = None
    duration_minutes: Optional[float] = None
    estimated_speed_kmh: Optional[float] = None
    travel_mode: Optional[str] = Field(
        None,
        description="Estimated: walking, driving, flying, stationary"
    )


class SuspiciousJump(BaseModel):
    """A flagged anomalous movement between two waypoints."""
    from_image: str
    from_filename: str
    to_image: str
    to_filename: str
    distance_km: float
    duration_minutes: Optional[float] = None
    required_speed_kmh: Optional[float] = None
    reason: str
    severity: str = Field(
        "high",
        description="Severity: critical (physically impossible), high (extremely unlikely), medium (suspicious)"
    )
    from_location: Optional[str] = None
    to_location: Optional[str] = None


class MovementTimeline(BaseModel):
    """Complete movement reconstruction for a session."""
    session_id: str
    total_images: int
    waypoints: List[Waypoint] = []
    segments: List[MovementSegment] = []
    suspicious_jumps: List[SuspiciousJump] = []
    total_distance_km: float = 0.0
    time_span_hours: Optional[float] = None
    geojson: Optional[dict] = None

    class Config:
        from_attributes = True
