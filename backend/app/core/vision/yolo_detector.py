"""
GeoTrace Intelligence - YOLO Object Detector

Uses YOLOv8 for general object detection.
Detects objects that may provide location context
(e.g., vehicles, infrastructure, animals).
"""

from typing import Dict, Any, List, Optional

from app.utils.logger import logger


class YOLODetector:
    """
    YOLOv8 wrapper for object detection.
    
    Detects objects in images that may provide location clues:
    - Vehicles (regional models)
    - Infrastructure (architecture styles)
    - Vegetation patterns
    - Animals (region-specific species)
    """

    def __init__(self, model_path: str = "yolov8n.pt"):
        self.model = None
        self.model_path = model_path

    def _load_model(self):
        """Lazy-load YOLO model to save memory at startup."""
        if self.model is None:
            try:
                from ultralytics import YOLO
                self.model = YOLO(self.model_path)
                logger.info(f"🔧 YOLO model loaded: {self.model_path}")
            except Exception as e:
                logger.error(f"Failed to load YOLO model: {e}")

    async def detect(self, filepath: str, conf_threshold: float = 0.5) -> List[Dict[str, Any]]:
        """
        Run object detection on an image.
        
        Returns list of detected objects with bounding boxes and confidence.
        """
        self._load_model()
        
        if self.model is None:
            logger.warning("YOLO model not available — skipping detection")
            return []

        try:
            results = self.model(filepath, conf=conf_threshold, verbose=False)
            
            detections = []
            for result in results:
                for box in result.boxes:
                    detections.append({
                        "class_name": result.names[int(box.cls)],
                        "confidence": round(float(box.conf), 3),
                        "bbox": box.xyxy[0].tolist(),
                    })

            logger.info(f"🎯 YOLO detections: {len(detections)} objects")
            return detections

        except Exception as e:
            logger.error(f"YOLO detection failed: {e}")
            return []
