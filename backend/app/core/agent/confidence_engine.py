"""
GeoTrace Intelligence - Confidence Scoring Engine

Calculates confidence scores from multiple analysis signals.
Provides explainability for how scores are computed.
"""

from typing import Dict, Any, List

from app.utils.logger import logger


class ConfidenceEngine:
    """
    Weighted confidence scoring engine.
    
    Each signal source has a predefined weight.
    Final confidence = weighted average of all signal confidences.
    
    Weights reflect signal reliability:
    - GPS: 0.95 (near-certain)
    - Landmark: 0.70 (strong visual evidence)
    - OCR: 0.50 (text can be ambiguous)
    - Scene: 0.30 (general context)
    - Device: 0.10 (very weak signal)
    """

    # Signal weights — how much to trust each source
    SIGNAL_WEIGHTS = {
        "gps": 0.95,
        "landmark": 0.70,
        "ocr": 0.50,
        "scene": 0.30,
        "device": 0.10,
    }

    # Confidence level thresholds
    LEVELS = {
        "high": 0.75,
        "medium": 0.45,
        "low": 0.20,
    }

    def score(self, agent_result: Dict[str, Any]) -> Dict[str, Any]:
        """
        Calculate overall confidence from agent signals.
        
        Returns:
            {
                "overall": 0.82,
                "level": "high",
                "per_signal": {"gps": 0.95, ...},
                "signal_count": 2,
            }
        """
        signals = agent_result.get("signals", {})

        if not signals:
            return {
                "overall": 0.0,
                "level": "none",
                "per_signal": {},
                "signal_count": 0,
            }

        weighted_sum = 0.0
        total_weight = 0.0
        per_signal = {}

        for signal_name, signal_data in signals.items():
            weight = self.SIGNAL_WEIGHTS.get(signal_name, 0.2)
            signal_conf = float(signal_data.get("confidence", 0.0))

            weighted_sum += weight * signal_conf
            total_weight += weight
            per_signal[signal_name] = round(float(signal_conf), 3)

        # Calculate weighted average — convert to native float to avoid numpy
        overall = round(float(weighted_sum / total_weight), 3) if total_weight > 0 else 0.0

        # Determine confidence level
        level = self._get_level(overall)

        return {
            "overall": float(overall),
            "level": level,
            "per_signal": per_signal,
            "signal_count": len(signals),
        }

    def explain(self, agent_result: Dict[str, Any]) -> List[Dict[str, str]]:
        """
        Generate human-readable explanations for the confidence score.
        
        Returns a list of explanation steps.
        """
        explanations = []
        signals = agent_result.get("signals", {})
        method = agent_result.get("method", "unknown")

        # Explain method used
        if method == "gps_direct":
            explanations.append({
                "step": "GPS Detection",
                "detail": "GPS coordinates were found in the image EXIF metadata.",
                "impact": "high",
            })
        elif method == "fallback_inference":
            explanations.append({
                "step": "Fallback Mode",
                "detail": "No GPS coordinates found. Using visual and contextual inference.",
                "impact": "medium",
            })

        # Explain each signal
        for signal_name, signal_data in signals.items():
            conf = signal_data.get("confidence", 0)
            weight = self.SIGNAL_WEIGHTS.get(signal_name, 0.2)

            explanations.append({
                "step": f"Signal: {signal_name.upper()}",
                "detail": f"Confidence: {conf:.0%}, Weight: {weight:.0%}",
                "impact": "high" if conf > 0.7 else "medium" if conf > 0.3 else "low",
                "raw_data": str(signal_data.get("source", "")),
            })

        return explanations

    def _get_level(self, score: float) -> str:
        """Map a numeric score to a confidence level."""
        if score >= self.LEVELS["high"]:
            return "high"
        elif score >= self.LEVELS["medium"]:
            return "medium"
        elif score >= self.LEVELS["low"]:
            return "low"
        else:
            return "low"
