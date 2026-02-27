"""
GeoTrace Intelligence - Device Context Module

Extracts device-level information that may hint at geography.
E.g., certain phone models are more common in specific regions.
"""

from typing import Dict, Any, Optional

from app.utils.logger import logger


class DeviceContext:
    """
    Analyzes device metadata for weak location signals.
    
    This is a weak signal — device alone cannot determine location,
    but it can add context when combined with other signals.
    """

    # Known region-specific device patterns (simplified)
    REGION_HINTS = {
        "HUAWEI": {"likely_regions": ["China", "Europe", "Africa"], "confidence": 0.05},
        "SAMSUNG": {"likely_regions": ["Global"], "confidence": 0.02},
        "APPLE": {"likely_regions": ["Global"], "confidence": 0.02},
        "XIAOMI": {"likely_regions": ["China", "India", "SE Asia"], "confidence": 0.05},
        "OPPO": {"likely_regions": ["China", "India", "SE Asia"], "confidence": 0.05},
    }

    def analyze(self, metadata: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Analyze device metadata for geographic hints.
        
        Returns a weak signal dict or None.
        """
        make = (metadata.get("camera_make") or "").upper()
        model = metadata.get("camera_model") or ""

        for brand, hint in self.REGION_HINTS.items():
            if brand in make:
                logger.info(f"📱 Device hint: {brand} → {hint['likely_regions']}")
                return {
                    "source": "device_context",
                    "brand": brand,
                    "model": model,
                    "likely_regions": hint["likely_regions"],
                    "confidence": hint["confidence"],
                }

        return None
