"""
GeoTrace Intelligence - Movement Service

Reconstructs movement timelines from multi-image sessions.
"""

from typing import List, Optional
from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession
from geopy.distance import geodesic

from app.services.image_service import ImageService
from app.models.movement_schema import Waypoint, MovementSegment, MovementTimeline, SuspiciousJump
from app.utils.logger import logger


# --- Suspicious Jump Thresholds ---
# Max plausible speeds (km/h) for each travel mode before flagging
MAX_DRIVING_SPEED = 180       # Above this → suspicious (not normal driving)
MAX_COMMERCIAL_FLIGHT = 950   # Above this → physically impossible
MIN_DISTANCE_FOR_FLAG = 50    # Only flag jumps > 50 km (ignore small GPS jitter)
TELEPORT_SPEED = 2000         # Above this → definitely impossible / metadata spoofed


class MovementService:
    """
    Reconstructs movement patterns from a batch of geolocated images.
    
    Sorts by timestamp, calculates distances, estimates travel modes.
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.image_service = ImageService(db)

    async def reconstruct_timeline(self, session_id: str) -> dict:
        """
        Build a movement timeline from all images in a session.
        """
        images = await self.image_service.get_session_images(session_id)

        if not images:
            return {"session_id": session_id, "error": "No images found for session"}

        # Build waypoints
        waypoints = []
        for idx, img in enumerate(images):
            wp = Waypoint(
                image_id=img.id,
                filename=img.filename,
                timestamp=img.datetime_original,
                latitude=img.gps_latitude,
                longitude=img.gps_longitude,
                location_name=img.location_name,
                confidence=img.confidence_score or 0.0,
                order_index=idx,
            )
            waypoints.append(wp)

        # Sort by timestamp (if available)
        waypoints_with_time = [w for w in waypoints if w.timestamp]
        waypoints_no_time = [w for w in waypoints if not w.timestamp]
        waypoints_sorted = sorted(waypoints_with_time, key=lambda w: w.timestamp) + waypoints_no_time

        # Re-index
        for idx, wp in enumerate(waypoints_sorted):
            wp.order_index = idx

        # Build segments between consecutive waypoints
        segments = []
        total_distance = 0.0

        for i in range(len(waypoints_sorted) - 1):
            wp_from = waypoints_sorted[i]
            wp_to = waypoints_sorted[i + 1]

            segment = self._build_segment(wp_from, wp_to)
            segments.append(segment)
            if segment.distance_km:
                total_distance += segment.distance_km

        # Calculate time span
        time_span = None
        if len(waypoints_with_time) >= 2:
            first = waypoints_with_time[0].timestamp
            last = waypoints_with_time[-1].timestamp
            time_span = (last - first).total_seconds() / 3600  # hours

        # Detect suspicious jumps
        suspicious_jumps = self._detect_suspicious_jumps(segments)

        timeline = MovementTimeline(
            session_id=session_id,
            total_images=len(images),
            waypoints=waypoints_sorted,
            segments=segments,
            suspicious_jumps=suspicious_jumps,
            total_distance_km=round(total_distance, 2),
            time_span_hours=round(time_span, 2) if time_span else None,
        )

        return timeline.model_dump()

    def _build_segment(self, wp_from: Waypoint, wp_to: Waypoint) -> MovementSegment:
        """Calculate distance, duration, and estimated travel mode between two waypoints."""
        distance_km = None
        duration_min = None
        speed_kmh = None
        travel_mode = None

        # Calculate distance if both have coordinates
        if all([wp_from.latitude, wp_from.longitude, wp_to.latitude, wp_to.longitude]):
            distance_km = geodesic(
                (wp_from.latitude, wp_from.longitude),
                (wp_to.latitude, wp_to.longitude),
            ).km
            distance_km = round(distance_km, 2)

        # Calculate duration if both have timestamps
        if wp_from.timestamp and wp_to.timestamp:
            delta = (wp_to.timestamp - wp_from.timestamp).total_seconds()
            duration_min = round(delta / 60, 1)

            # Estimate speed and travel mode
            if distance_km and duration_min > 0:
                speed_kmh = round(distance_km / (duration_min / 60), 1)
                travel_mode = self._estimate_travel_mode(speed_kmh)

        return MovementSegment(
            from_waypoint=wp_from,
            to_waypoint=wp_to,
            distance_km=distance_km,
            duration_minutes=duration_min,
            estimated_speed_kmh=speed_kmh,
            travel_mode=travel_mode,
        )

    @staticmethod
    def _estimate_travel_mode(speed_kmh: float) -> str:
        """Estimate travel mode based on speed."""
        if speed_kmh < 1:
            return "stationary"
        elif speed_kmh < 7:
            return "walking"
        elif speed_kmh < 30:
            return "cycling"
        elif speed_kmh < 150:
            return "driving"
        else:
            return "flying"

    @staticmethod
    def _detect_suspicious_jumps(segments: List[MovementSegment]) -> List[SuspiciousJump]:
        """
        Analyze movement segments for suspicious / impossible jumps.

        Flags:
        - Physically impossible speed (> 950 km/h sustained)
        - Extremely high speed with short time gap (teleportation-like)
        - Large distance with no timestamp (unable to verify travel)
        - Overnight continent change (implausible driving)
        """
        jumps = []

        for seg in segments:
            dist = seg.distance_km
            dur = seg.duration_minutes
            speed = seg.estimated_speed_kmh
            wp_from = seg.from_waypoint
            wp_to = seg.to_waypoint

            if dist is None or dist < MIN_DISTANCE_FOR_FLAG:
                continue

            # Case 1: Both have timestamps — check speed
            if dur is not None and speed is not None:
                if speed >= TELEPORT_SPEED:
                    jumps.append(SuspiciousJump(
                        from_image=wp_from.image_id,
                        from_filename=wp_from.filename,
                        to_image=wp_to.image_id,
                        to_filename=wp_to.filename,
                        distance_km=round(dist, 1),
                        duration_minutes=round(dur, 1),
                        required_speed_kmh=round(speed, 1),
                        reason=f"Physically impossible — {round(dist, 0)} km in {round(dur, 0)} min requires {round(speed, 0)} km/h",
                        severity="critical",
                        from_location=wp_from.location_name,
                        to_location=wp_to.location_name,
                    ))
                elif speed >= MAX_COMMERCIAL_FLIGHT:
                    jumps.append(SuspiciousJump(
                        from_image=wp_from.image_id,
                        from_filename=wp_from.filename,
                        to_image=wp_to.image_id,
                        to_filename=wp_to.filename,
                        distance_km=round(dist, 1),
                        duration_minutes=round(dur, 1),
                        required_speed_kmh=round(speed, 1),
                        reason=f"Exceeds max flight speed — {round(dist, 0)} km in {round(dur, 0)} min ({round(speed, 0)} km/h)",
                        severity="critical",
                        from_location=wp_from.location_name,
                        to_location=wp_to.location_name,
                    ))
                elif speed >= MAX_DRIVING_SPEED and dist >= 100:
                    jumps.append(SuspiciousJump(
                        from_image=wp_from.image_id,
                        from_filename=wp_from.filename,
                        to_image=wp_to.image_id,
                        to_filename=wp_to.filename,
                        distance_km=round(dist, 1),
                        duration_minutes=round(dur, 1),
                        required_speed_kmh=round(speed, 1),
                        reason=f"Implausible ground travel — {round(dist, 0)} km in {round(dur, 0)} min ({round(speed, 0)} km/h)",
                        severity="high",
                        from_location=wp_from.location_name,
                        to_location=wp_to.location_name,
                    ))
                elif dur <= 5 and dist >= 200:
                    # Very short time, big distance
                    jumps.append(SuspiciousJump(
                        from_image=wp_from.image_id,
                        from_filename=wp_from.filename,
                        to_image=wp_to.image_id,
                        to_filename=wp_to.filename,
                        distance_km=round(dist, 1),
                        duration_minutes=round(dur, 1),
                        required_speed_kmh=round(speed, 1),
                        reason=f"Rapid location change — {round(dist, 0)} km in under 5 minutes",
                        severity="high",
                        from_location=wp_from.location_name,
                        to_location=wp_to.location_name,
                    ))

            # Case 2: No timestamps but very large distance (> 500 km)
            elif dur is None and dist >= 500:
                jumps.append(SuspiciousJump(
                    from_image=wp_from.image_id,
                    from_filename=wp_from.filename,
                    to_image=wp_to.image_id,
                    to_filename=wp_to.filename,
                    distance_km=round(dist, 1),
                    duration_minutes=None,
                    required_speed_kmh=None,
                    reason=f"Large geographic jump ({round(dist, 0)} km) — no timestamps to verify travel",
                    severity="medium",
                    from_location=wp_from.location_name,
                    to_location=wp_to.location_name,
                ))

        if jumps:
            logger.warning(f"⚠️ {len(jumps)} suspicious jump(s) detected in movement timeline")

        return jumps

    async def get_geojson_path(self, session_id: str) -> dict:
        """Generate a GeoJSON FeatureCollection for map visualization."""
        timeline_data = await self.reconstruct_timeline(session_id)
        waypoints = timeline_data.get("waypoints", [])

        # Build GeoJSON features
        features = []

        # Point features for each waypoint
        for wp in waypoints:
            if wp.get("latitude") and wp.get("longitude"):
                features.append({
                    "type": "Feature",
                    "geometry": {
                        "type": "Point",
                        "coordinates": [wp["longitude"], wp["latitude"]],
                    },
                    "properties": {
                        "image_id": wp["image_id"],
                        "filename": wp["filename"],
                        "timestamp": str(wp.get("timestamp", "")),
                        "location_name": wp.get("location_name", ""),
                        "confidence": wp.get("confidence", 0),
                        "order": wp.get("order_index", 0),
                    },
                })

        # Line feature connecting all points
        coords = [
            [wp["longitude"], wp["latitude"]]
            for wp in waypoints
            if wp.get("latitude") and wp.get("longitude")
        ]
        if len(coords) >= 2:
            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "LineString",
                    "coordinates": coords,
                },
                "properties": {
                    "type": "movement_path",
                    "total_points": len(coords),
                },
            })

        return {
            "type": "FeatureCollection",
            "features": features,
        }
