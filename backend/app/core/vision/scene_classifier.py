"""
GeoTrace Intelligence - Scene Classifier

Classifies the general scene type of an image.
Provides weak but broad geographic context.
E.g., "beach" → coastal area, "snow" → northern/mountain region.
"""

from typing import Dict, Any, Optional

try:
    import cv2
    import numpy as np
    CV2_AVAILABLE = True
except ImportError:
    CV2_AVAILABLE = False
    np = None

from app.utils.logger import logger


# Scene type → likely geographic context mapping
SCENE_GEO_MAPPING = {
    "urban": {"context": "city/town area", "confidence": 0.15},
    "rural": {"context": "countryside/farmland", "confidence": 0.10},
    "coastal": {"context": "near ocean/sea", "confidence": 0.20},
    "mountain": {"context": "mountainous region", "confidence": 0.15},
    "desert": {"context": "arid/desert region", "confidence": 0.25},
    "forest": {"context": "forested area", "confidence": 0.10},
    "snow": {"context": "cold/northern region", "confidence": 0.20},
    "indoor": {"context": "indoor — no geographic clues", "confidence": 0.05},
}


class SceneClassifier:
    """
    Classifies image scene type using color histogram analysis.
    
    This is a simplified approach for the hackathon.
    Production version would use a CNN scene classifier.
    
    Current method: Color distribution analysis
    - Lots of blue at top → sky/outdoor
    - Lots of green → vegetation/forest
    - Lots of brown/yellow → desert/arid
    - Lots of white → snow
    - Gray/artificial colors → urban/indoor
    """

    def __init__(self):
        if CV2_AVAILABLE:
            from app.core.vision.preprocessing import ImagePreprocessor
            self.preprocessor = ImagePreprocessor()
        else:
            self.preprocessor = None

    async def classify(self, filepath: str) -> Optional[Dict[str, Any]]:
        """
        Classify the scene type of an image.
        
        Returns a signal dict with scene classification and confidence.
        """
        if not CV2_AVAILABLE or self.preprocessor is None:
            logger.warning("OpenCV not available — returning basic scene classification")
            return self._basic_classify(filepath)

        try:
            img = self.preprocessor.load_image(filepath)
            if img is None:
                return self._basic_classify(filepath)

            img = self.preprocessor.resize(img, max_dim=512)

            # Analyze color distribution
            scene_type = self._analyze_color_distribution(img)
            geo_context = SCENE_GEO_MAPPING.get(scene_type, {})

            # Analyze brightness and contrast for indoor/outdoor
            is_outdoor = self._estimate_outdoor(img)

            return {
                "source": "scene_classification",
                "scene_type": scene_type,
                "geographic_context": geo_context.get("context", "unknown"),
                "is_outdoor": bool(is_outdoor),
                "confidence": float(geo_context.get("confidence", 0.1)),
            }

        except Exception as e:
            logger.error(f"Scene classification failed: {e}")
            return self._basic_classify(filepath)

    @staticmethod
    def _analyze_color_distribution(img: np.ndarray) -> str:
        """
        Simple scene classification based on dominant colors.
        
        Analyzes HSV color space distribution.
        """
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        h, s, v = cv2.split(hsv)

        # Calculate color statistics
        avg_hue = np.mean(h)
        avg_sat = np.mean(s)
        avg_val = np.mean(v)

        # High saturation with green hue → vegetation
        if avg_sat > 60 and 35 < avg_hue < 85:
            return "forest"

        # Blue hue with medium saturation → sky/coastal
        if 90 < avg_hue < 130 and avg_sat > 40:
            return "coastal"

        # Low saturation, high value → snow/bright
        if avg_sat < 40 and avg_val > 180:
            return "snow"

        # Warm hues (yellow/orange) with low saturation → desert
        if 10 < avg_hue < 30 and avg_sat > 50:
            return "desert"

        # Low saturation, medium value → urban/indoor
        if avg_sat < 50 and avg_val < 150:
            return "indoor"

        # High value, mixed colors → urban outdoor
        if avg_val > 120:
            return "urban"

        return "rural"

    @staticmethod
    def _estimate_outdoor(img: np.ndarray) -> bool:
        """
        Estimate if the image is taken outdoors.
        
        Checks the top portion of the image for sky-like colors.
        """
        # Get top 20% of image
        h = img.shape[0]
        top_strip = img[:int(h * 0.2), :, :]

        hsv_top = cv2.cvtColor(top_strip, cv2.COLOR_BGR2HSV)
        avg_sat = np.mean(hsv_top[:, :, 1])
        avg_val = np.mean(hsv_top[:, :, 2])

        # Sky is typically low saturation, high value (bright) or blue
        return avg_val > 120 and avg_sat < 100

    @staticmethod
    def _basic_classify(filepath: str) -> Optional[Dict[str, Any]]:
        """
        Basic scene classification when OpenCV is not available.
        Uses Pillow for basic color analysis.
        """
        try:
            from PIL import Image
            img = Image.open(filepath).convert("RGB")
            img = img.resize((128, 128))
            pixels = list(img.getdata())

            avg_r = sum(p[0] for p in pixels) / len(pixels)
            avg_g = sum(p[1] for p in pixels) / len(pixels)
            avg_b = sum(p[2] for p in pixels) / len(pixels)

            # Simple heuristic
            if avg_g > avg_r and avg_g > avg_b and avg_g > 100:
                scene_type = "forest"
            elif avg_b > avg_r and avg_b > avg_g and avg_b > 120:
                scene_type = "coastal"
            elif avg_r > 150 and avg_g > 130 and avg_b < 100:
                scene_type = "desert"
            elif avg_r > 200 and avg_g > 200 and avg_b > 200:
                scene_type = "snow"
            elif avg_r < 100 and avg_g < 100 and avg_b < 100:
                scene_type = "indoor"
            else:
                scene_type = "urban"

            geo_context = SCENE_GEO_MAPPING.get(scene_type, {})
            return {
                "source": "scene_classification",
                "scene_type": scene_type,
                "geographic_context": geo_context.get("context", "unknown"),
                "is_outdoor": scene_type not in ("indoor",),
                "confidence": float(geo_context.get("confidence", 0.1)),
            }
        except Exception as e:
            logger.error(f"Basic scene classification failed: {e}")
            return None
