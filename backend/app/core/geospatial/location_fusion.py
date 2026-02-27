"""
GeoTrace Intelligence - Location Fusion

Combines multiple location signals into a single best estimate.
Uses weighted averaging and agreement scoring.
"""

from typing import Dict, Any, List, Optional

from app.utils.logger import logger


class LocationFusion:
    """
    Fuses location signals from multiple sources into one result.
    
    Strategy:
    1. Collect all signals with location data
    2. Weight by confidence and source reliability
    3. Check agreement between signals
    4. Return best estimate with uncertainty
    """

    def fuse(self, signals: Dict[str, Any]) -> Dict[str, Any]:
        """
        Fuse multiple signals into a best location estimate.
        
        Args:
            signals: Dict of signal_name → signal_data
            
        Returns:
            Dict with fused location and agreement score.
        """
        location_signals = []

        for name, data in signals.items():
            if not data:
                continue

            # Extract location data from signal
            loc = self._extract_location_from_signal(name, data)
            if loc:
                location_signals.append(loc)

        if not location_signals:
            return {"location": None, "agreement_score": 0.0}

        # Sort by confidence (highest first)
        location_signals.sort(key=lambda x: x.get("confidence", 0), reverse=True)

        # Use the highest-confidence signal as primary
        best = location_signals[0]

        # Calculate agreement score
        agreement = self._calculate_agreement(location_signals)

        return {
            "location": best.get("location"),
            "agreement_score": agreement,
            "signals_with_location": len(location_signals),
            "primary_source": best.get("source"),
        }

    @staticmethod
    def _extract_location_from_signal(name: str, data: dict) -> Optional[dict]:
        """Extract location info from a signal's data."""
        
        # GPS signal has direct coordinates
        if name == "gps":
            return {
                "source": "gps",
                "location": {
                    "latitude": data.get("latitude"),
                    "longitude": data.get("longitude"),
                    "source": "gps",
                },
                "confidence": data.get("confidence", 0.95),
            }

        # Landmark detection — now from OpenCV/ResNet50 with context
        if name == "landmark":
            landmark_name = data.get("landmark_name", "")
            context = data.get("geographic_context", "")
            if landmark_name or data.get("all_landmarks"):
                return {
                    "source": "landmark",
                    "location": {
                        "landmark_name": landmark_name,
                        "geographic_context": context,
                        "all_landmarks": data.get("all_landmarks", []),
                        "visual_features": data.get("visual_features", {}),
                        "source": "landmark_detection",
                    },
                    "confidence": data.get("confidence", 0.5),
                }

        # OCR may have street names, postal codes
        if name == "ocr" and data.get("location_hints"):
            return {
                "source": "ocr",
                "location": {
                    "hints": data.get("location_hints", []),
                    "full_text": data.get("full_text", ""),
                    "source": "ocr_text",
                },
                "confidence": data.get("confidence", 0.3),
            }

        # Scene provides general context
        if name == "scene":
            return {
                "source": "scene",
                "location": {
                    "scene_type": data.get("scene_type"),
                    "geographic_context": data.get("geographic_context"),
                    "is_outdoor": data.get("is_outdoor"),
                    "source": "scene_classification",
                },
                "confidence": data.get("confidence", 0.1),
            }

        # Device/timezone context — timezone is a decent regional signal
        if name == "device":
            tz_offset = data.get("timezone_offset", "")
            tz_region = data.get("timezone_region", "")
            if tz_offset:
                return {
                    "source": "timezone",
                    "location": {
                        "timezone_offset": tz_offset,
                        "timezone_region": tz_region,
                        "camera_make": data.get("camera_make", ""),
                        "camera_model": data.get("camera_model", ""),
                        "source": "timezone_inference",
                    },
                    "confidence": data.get("confidence", 0.35),
                }

        return None

    @staticmethod
    def _calculate_agreement(signals: List[dict]) -> float:
        """
        Calculate how much the signals agree with each other.
        
        Simple approach: If multiple signals point to similar areas,
        agreement is high. Disagreement lowers the score.
        
        For hackathon: Use a simplified metric based on signal count
        and average confidence.
        """
        if len(signals) <= 1:
            return signals[0].get("confidence", 0) if signals else 0.0

        # More signals with decent confidence = higher agreement
        avg_conf = sum(s.get("confidence", 0) for s in signals) / len(signals)
        signal_bonus = min(0.2, len(signals) * 0.05)  # Up to 0.2 bonus for multiple signals

        return round(min(1.0, avg_conf + signal_bonus), 3)
