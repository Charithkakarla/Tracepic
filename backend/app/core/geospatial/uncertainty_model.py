"""
GeoTrace Intelligence - Uncertainty Model

Models location uncertainty based on the inference method used.
GPS → low uncertainty. Inference → higher uncertainty.
"""

from typing import Dict, Any


class UncertaintyModel:
    """
    Estimates geographic uncertainty radius based on signal source.
    
    Returns uncertainty in kilometers.
    """

    # Uncertainty radii by source type (in km)
    UNCERTAINTY_MAP = {
        "gps_direct": 0.01,           # ~10 meters
        "landmark_known": 0.5,         # ~500 meters (near landmark)
        "landmark_general": 5.0,       # ~5 km (general area)
        "ocr_address": 1.0,           # ~1 km (street-level)
        "ocr_postal": 10.0,           # ~10 km (postal area)
        "ocr_city": 25.0,             # ~25 km (city area)
        "scene_specific": 50.0,        # ~50 km (region type)
        "scene_general": 500.0,        # ~500 km (very broad)
        "device_context": 2000.0,      # ~2000 km (continent-level)
        "unknown": 5000.0,             # ~5000 km (basically unknown)
    }

    def estimate(self, method: str, signals: Dict[str, Any]) -> float:
        """
        Estimate uncertainty radius in km.
        
        Combines the uncertainties of available signals.
        """
        if method == "gps_direct":
            return self.UNCERTAINTY_MAP["gps_direct"]

        # For inference: use the most precise signal's uncertainty
        best_uncertainty = self.UNCERTAINTY_MAP["unknown"]

        if "landmark" in signals:
            detections = signals["landmark"].get("detections", [])
            if detections:
                best_uncertainty = min(best_uncertainty, self.UNCERTAINTY_MAP["landmark_general"])

        if "ocr" in signals:
            hints = signals["ocr"].get("location_hints", [])
            for hint in hints:
                hint_type = hint.get("type", "")
                if "street" in hint_type:
                    best_uncertainty = min(best_uncertainty, self.UNCERTAINTY_MAP["ocr_address"])
                elif "postal" in hint_type:
                    best_uncertainty = min(best_uncertainty, self.UNCERTAINTY_MAP["ocr_postal"])

        if "scene" in signals:
            best_uncertainty = min(best_uncertainty, self.UNCERTAINTY_MAP["scene_specific"])

        return best_uncertainty
