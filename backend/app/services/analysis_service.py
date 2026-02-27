"""
GeoTrace Intelligence - Analysis Service

Orchestrates the full analysis pipeline for an image.
Connects the agent, extractors, and confidence engine.
"""

from sqlalchemy.ext.asyncio import AsyncSession

from app.services.image_service import ImageService
from app.core.metadata.exif_extractor import ExifExtractor
from app.core.metadata.tika_extractor import TikaExtractor
from app.core.geospatial.geocoder import ReverseGeocoder
from app.core.agent.geospatial_agent import GeospatialAgent
from app.core.agent.confidence_engine import ConfidenceEngine
from app.utils.logger import logger


class AnalysisService:
    """
    Main analysis orchestrator.
    
    Flow:
    1. Retrieve image record
    2. Extract EXIF metadata
    3. Pass to agent (decides: GPS path or fallback)
    4. Score confidence
    5. Return structured result
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.image_service = ImageService(db)
        self.exif_extractor = ExifExtractor()
        self.tika_extractor = TikaExtractor()
        self.geocoder = ReverseGeocoder()
        self.agent = GeospatialAgent()
        self.confidence_engine = ConfidenceEngine()

    async def run_analysis(self, image_id: str, explain: bool = False) -> dict:
        """Run the full intelligence analysis pipeline."""

        # Step 1: Get image record
        record = await self.image_service.get_image_record(image_id)
        filepath = record.filepath

        # Step 2: Extract EXIF metadata
        metadata = self.exif_extractor.extract(filepath)

        # Step 2b: Extract rich metadata via Apache Tika
        tika_metadata = self.tika_extractor.extract(filepath)

        # Merge Tika data — Tika fills gaps EXIF missed
        if tika_metadata.get("tika_available"):
            metadata["tika_available"] = True
            metadata["content_type"] = tika_metadata.get("content_type")
            metadata["language"] = tika_metadata.get("language")
            metadata["xmp_lens_model"] = tika_metadata.get("xmp_lens_model")
            metadata["xmp_focal_length"] = tika_metadata.get("xmp_focal_length")
            metadata["xmp_iso"] = tika_metadata.get("xmp_iso")
            metadata["xmp_exposure_time"] = tika_metadata.get("xmp_exposure_time")
            metadata["xmp_f_number"] = tika_metadata.get("xmp_f_number")
            metadata["xmp_color_space"] = tika_metadata.get("xmp_color_space")

            # Use Tika GPS if EXIF GPS is missing
            if not metadata.get("has_gps") and tika_metadata.get("xmp_gps_latitude"):
                metadata["has_gps"] = True
                metadata["gps_latitude"] = tika_metadata["xmp_gps_latitude"]
                metadata["gps_longitude"] = tika_metadata["xmp_gps_longitude"]
                logger.info("📍 GPS recovered from Tika XMP metadata")

            # Use Tika camera info if EXIF missed it
            if not metadata.get("camera_make") and tika_metadata.get("xmp_camera_make"):
                metadata["camera_make"] = tika_metadata["xmp_camera_make"]
            if not metadata.get("camera_model") and tika_metadata.get("xmp_camera_model"):
                metadata["camera_model"] = tika_metadata["xmp_camera_model"]

            # Use Tika dimensions if Pillow missed
            if not metadata.get("image_width") and tika_metadata.get("tika_image_width"):
                metadata["image_width"] = tika_metadata["tika_image_width"]
                metadata["image_height"] = tika_metadata["tika_image_height"]

            # Use Tika date if EXIF missed
            if not metadata.get("datetime_original") and tika_metadata.get("xmp_date_created"):
                metadata["datetime_original"] = tika_metadata["xmp_date_created"]

            # Merge timezone from Tika if EXIF didn't have it
            if not metadata.get("timezone_offset") and tika_metadata.get("timezone_offset"):
                from app.core.metadata.exif_extractor import TIMEZONE_REGIONS
                tz = tika_metadata["timezone_offset"]
                metadata["timezone_offset"] = tz
                tz_info = TIMEZONE_REGIONS.get(tz)
                if tz_info:
                    metadata["timezone_region"] = tz_info["region"]
                    logger.info(f"🕐 Timezone from Tika: {tz} → {tz_info['region']}")
        else:
            metadata["tika_available"] = False

        # Step 3: Run agent decision engine
        # Agent checks GPS → if missing, runs fallback inference
        agent_result = await self.agent.analyze(filepath, metadata)

        # Step 4: Score confidence
        confidence = self.confidence_engine.score(agent_result)

        # Step 5: Normalize location into a consistent shape
        raw_location = agent_result.get("location")
        location = self._normalize_location(raw_location, metadata, agent_result)

        # Step 6: Update database record
        record.analysis_status = "completed"
        record.gps_latitude = metadata.get("gps_latitude")
        record.gps_longitude = metadata.get("gps_longitude")
        record.camera_make = metadata.get("camera_make")
        record.camera_model = metadata.get("camera_model")
        record.confidence_score = confidence.get("overall", 0)

        if location:
            record.location_name = location.get("address", "")

        await self.db.commit()

        # Step 7: Build response
        result = {
            "image_id": image_id,
            "filename": record.filename,
            "metadata": metadata,
            "location": location,
            "inference_method": agent_result.get("method", "unknown"),
            "signals": agent_result.get("signals", {}),
            "confidence": confidence,
        }

        # Explainability mode
        if explain:
            result["explanation"] = self.confidence_engine.explain(agent_result)

        logger.info(f"Analysis complete: {image_id}, method={result['inference_method']}")
        return result

    @staticmethod
    def _normalize_location(raw_location, metadata, agent_result):
        """
        Normalize the location response into a consistent shape.

        Ensures every analysis returns a location dict with:
        - address, city, state, country, postal_code, country_code
        - coordinates: {latitude, longitude}
        - scene_type, geographic_context (from fallback)
        - timezone_offset, timezone_region (from device context)
        - landmark_name, all_landmarks, visual_features (from ResNet50)
        - source
        """
        location = {
            "address": None,
            "city": None,
            "state": None,
            "country": None,
            "postal_code": None,
            "country_code": None,
            "coordinates": {"latitude": None, "longitude": None},
            "scene_type": None,
            "geographic_context": None,
            "ocr_text": None,
            "landmark_name": None,
            "all_landmarks": [],
            "visual_features": {},
            "top_predictions": [],
            "timezone_offset": None,
            "timezone_region": None,
            "camera_info": None,
            "detection_details": [],
            "source": agent_result.get("method", "unknown"),
        }

        # Fill from GPS geocoded result
        if raw_location and isinstance(raw_location, dict):
            for key in ["address", "city", "state", "country", "postal_code", "country_code"]:
                if raw_location.get(key):
                    location[key] = raw_location[key]

            if raw_location.get("coordinates"):
                location["coordinates"] = raw_location["coordinates"]
            elif raw_location.get("latitude") and raw_location.get("longitude"):
                location["coordinates"] = {
                    "latitude": raw_location["latitude"],
                    "longitude": raw_location["longitude"],
                }

            # Scene / context info from raw
            if raw_location.get("scene_type"):
                location["scene_type"] = raw_location["scene_type"]
            if raw_location.get("geographic_context"):
                location["geographic_context"] = raw_location["geographic_context"]
            if raw_location.get("source"):
                location["source"] = raw_location["source"]

        # Fill from metadata GPS if location has no coordinates
        if metadata.get("has_gps") and not location["coordinates"].get("latitude"):
            location["coordinates"] = {
                "latitude": metadata["gps_latitude"],
                "longitude": metadata["gps_longitude"],
            }

        # --- Gather ALL signals into location for frontend ---
        signals = agent_result.get("signals", {})
        details = []

        # Scene signal
        if signals.get("scene"):
            scene = signals["scene"]
            if not location["scene_type"]:
                location["scene_type"] = scene.get("scene_type")
            if not location["geographic_context"]:
                location["geographic_context"] = scene.get("geographic_context")
            if scene.get("scene_type"):
                details.append(f"Scene: {scene['scene_type']}")

        # Landmark signal (from ResNet50)
        if signals.get("landmark"):
            lm = signals["landmark"]
            location["landmark_name"] = lm.get("landmark_name")
            location["all_landmarks"] = lm.get("all_landmarks", [])
            location["visual_features"] = lm.get("visual_features", {})
            location["top_predictions"] = lm.get("top_predictions", [])[:5]
            if not location["scene_type"] and lm.get("landmark_name"):
                location["scene_type"] = lm["landmark_name"]
            if not location["geographic_context"] and lm.get("geographic_context"):
                location["geographic_context"] = lm["geographic_context"]
            if lm.get("landmark_name"):
                details.append(f"Detected: {lm['landmark_name']}")
            if lm.get("geographic_context"):
                details.append(f"Region hint: {lm['geographic_context']}")

        # OCR signal
        if signals.get("ocr"):
            location["ocr_text"] = signals["ocr"].get("full_text", "")[:300]
            if location["ocr_text"]:
                details.append(f"Text found: {location['ocr_text'][:80]}")

        # Device/timezone signal
        if signals.get("device"):
            dev = signals["device"]
            tz_offset = dev.get("timezone_offset", "")
            tz_region = dev.get("timezone_region", "")
            if tz_offset:
                location["timezone_offset"] = tz_offset
                location["timezone_region"] = tz_region
                details.append(f"Timezone: {tz_offset} ({tz_region})")
            make = dev.get("camera_make", "")
            model = dev.get("camera_model", "")
            if make or model:
                location["camera_info"] = f"{make} {model}".strip()

        # Also pull timezone from metadata (in case device signal wasn't created)
        if not location["timezone_offset"] and metadata.get("timezone_offset"):
            from app.core.metadata.exif_extractor import TIMEZONE_REGIONS
            tz = metadata["timezone_offset"]
            location["timezone_offset"] = tz
            tz_info = TIMEZONE_REGIONS.get(tz)
            if tz_info:
                location["timezone_region"] = tz_info["region"]
                details.append(f"Timezone: {tz} ({tz_info['region']})")

        location["detection_details"] = details

        # --- Build descriptive address for no-GPS images ---
        if not location["address"] and not location["coordinates"].get("latitude"):
            parts = []

            # Use timezone region as country/region hint
            if location.get("timezone_region"):
                from app.core.metadata.exif_extractor import TIMEZONE_REGIONS
                tz_info = TIMEZONE_REGIONS.get(location.get("timezone_offset", ""))
                if tz_info:
                    if tz_info.get("country"):
                        location["country"] = tz_info["country"]
                    if tz_info.get("country_code"):
                        location["country_code"] = tz_info["country_code"]

            # Build estimated address
            if location.get("geographic_context"):
                parts.append(location["geographic_context"])
            if location.get("landmark_name"):
                parts.append(f"Detected: {location['landmark_name']}")
            if location.get("scene_type"):
                parts.append(f"Scene: {location['scene_type']}")
            if location.get("timezone_region"):
                parts.append(f"Region: {location['timezone_region']}")
            if location.get("camera_info"):
                parts.append(f"Device: {location['camera_info']}")

            if parts:
                location["address"] = " | ".join(parts)

        return location

    async def get_status(self, image_id: str) -> dict:
        """Get the current analysis status for an image."""
        record = await self.image_service.get_image_record(image_id)
        return {
            "image_id": image_id,
            "status": record.analysis_status,
            "confidence_score": record.confidence_score,
        }
