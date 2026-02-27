"""
GeoTrace Intelligence - Geospatial Agent

Lightweight rule-based agent that decides which analysis path to execute.

Decision Logic:
1. Check if GPS exists in EXIF → Direct geocoding (high confidence)
2. If no GPS → Activate fallback inference pipeline:
   a. Landmark detection (YOLO / Vision API)
   b. OCR text detection
   c. Scene classification
   d. Device/timezone context
3. Fuse all signals into a structured result
"""

from typing import Dict, Any, Optional

from app.core.metadata.exif_extractor import ExifExtractor
from app.core.geospatial.geocoder import ReverseGeocoder
from app.core.vision.landmark_detector import LandmarkDetector
from app.core.vision.ocr_engine import OCREngine
from app.core.vision.scene_classifier import SceneClassifier
from app.core.vision.face_detector import FaceDetector
from app.core.geospatial.location_fusion import LocationFusion
from app.core.agent.decision_engine import DecisionEngine
from app.utils.logger import logger


class GeospatialAgent:
    """
    Main intelligence agent.
    
    Orchestrates the analysis pipeline based on available signals.
    Acts as the central decision-maker for which modules to invoke.
    """

    def __init__(self):
        self.geocoder = ReverseGeocoder()
        self.landmark_detector = LandmarkDetector()
        self.ocr_engine = OCREngine()
        self.scene_classifier = SceneClassifier()
        self.face_detector = FaceDetector()
        self.location_fusion = LocationFusion()
        self.decision_engine = DecisionEngine()

    async def analyze(self, filepath: str, metadata: Dict[str, Any]) -> Dict[str, Any]:
        """
        Run the full agent analysis pipeline.
        
        Args:
            filepath: Path to the uploaded image
            metadata: Extracted EXIF metadata dict
            
        Returns:
            Structured analysis result with location, signals, and method
        """
        signals = {}
        location = None
        method = "unknown"

        # --- Decision Point: GPS Available? ---
        has_gps = metadata.get("has_gps", False)
        lat = metadata.get("gps_latitude")
        lon = metadata.get("gps_longitude")

        if has_gps and lat is not None and lon is not None:
            # PATH A: Direct GPS geocoding (high confidence)
            logger.info(f"🛰️ GPS found: ({lat}, {lon}) — using direct geocoding")
            method = "gps_direct"

            location = await self.geocoder.reverse(lat, lon)
            signals["gps"] = {
                "latitude": lat,
                "longitude": lon,
                "confidence": 0.95,
                "source": "exif_gps",
            }

        else:
            # PATH B: Fallback inference (no GPS)
            logger.info("🔍 No GPS found — activating fallback inference")
            method = "fallback_inference"

            # Decide which fallback modules to run
            modules_to_run = self.decision_engine.decide_fallback_modules(metadata)

            # Run selected modules
            if "landmark" in modules_to_run:
                landmark_result = await self.landmark_detector.detect(filepath)
                if landmark_result:
                    signals["landmark"] = landmark_result

            if "ocr" in modules_to_run:
                ocr_result = await self.ocr_engine.extract_text(filepath)
                if ocr_result:
                    signals["ocr"] = ocr_result

            if "scene" in modules_to_run:
                scene_result = await self.scene_classifier.classify(filepath)
                if scene_result:
                    signals["scene"] = scene_result

            # Add device context signal if available
            device_signal = self._extract_device_signal(metadata)
            if device_signal:
                signals["device"] = device_signal

            # Fuse all signals to determine best location estimate
            if signals:
                fused = self.location_fusion.fuse(signals)
                location = fused.get("location")

        # --- Always run face detection (both GPS and fallback paths) ---
        try:
            faces = self.face_detector.detect_faces(filepath)
            if faces:
                signals["faces"] = {
                    "count": len(faces),
                    "faces": [
                        {"bbox": f["bbox"], "thumbnail": f["thumbnail"]}
                        for f in faces
                    ],
                    "confidence": min(0.3 + len(faces) * 0.1, 0.8),
                    "source": "haar_cascade",
                }
                logger.info(f"👤 {len(faces)} face(s) detected in pipeline")
        except Exception as e:
            logger.warning(f"Face detection skipped: {e}")

        return {
            "method": method,
            "location": location,
            "signals": signals,
            "has_gps": has_gps,
            "modules_executed": list(signals.keys()),
        }

    @staticmethod
    def _extract_device_signal(metadata: Dict[str, Any]) -> Optional[Dict]:
        """Extract device context as a weak location signal."""
        make = metadata.get("camera_make", "")
        model = metadata.get("camera_model", "")
        software = metadata.get("software", "")
        tz_offset = metadata.get("timezone_offset", "")
        tz_region = metadata.get("timezone_region", "")

        if not any([make, model, software, tz_offset]):
            return None

        # Timezone is a stronger signal than device alone
        confidence = 0.1
        if tz_offset:
            confidence = 0.35  # Timezone gives regional certainty

        return {
            "camera_make": make,
            "camera_model": model,
            "software": software,
            "timezone_offset": tz_offset,
            "timezone_region": tz_region,
            "confidence": confidence,
            "source": "device_context",
        }
