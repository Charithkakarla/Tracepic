"""
GeoTrace Intelligence - Explainability Module

Generates detailed explanations of how the system
reached its conclusions. Important for trust and transparency.
"""

from typing import Dict, Any, List


class ExplainabilityEngine:
    """
    Generates step-by-step explanations of the analysis process.
    
    This is crucial for:
    - Hackathon judges (shows you understand your system)
    - Users who need to trust the results
    - Debugging and improving the system
    """

    def generate_explanation(self, analysis_result: Dict[str, Any]) -> List[Dict[str, str]]:
        """
        Generate a full explanation chain for an analysis result.
        """
        steps = []
        method = analysis_result.get("inference_method", "unknown")
        metadata = analysis_result.get("metadata", {})
        signals = analysis_result.get("signals", {})
        confidence = analysis_result.get("confidence", {})

        # Step 1: Image received
        steps.append({
            "step": 1,
            "action": "Image Received",
            "detail": f"Image loaded. Camera: {metadata.get('camera_make', 'Unknown')} {metadata.get('camera_model', '')}".strip(),
            "result": "success",
        })

        # Step 2: EXIF extraction
        has_gps = metadata.get("has_gps", False)
        steps.append({
            "step": 2,
            "action": "EXIF Metadata Extraction",
            "detail": f"GPS coordinates {'FOUND' if has_gps else 'NOT FOUND'} in metadata.",
            "result": "gps_found" if has_gps else "no_gps",
        })

        # Step 3: Path decision
        if method == "gps_direct":
            steps.append({
                "step": 3,
                "action": "Path Decision",
                "detail": "GPS available → Using direct reverse geocoding (high confidence path).",
                "result": "direct_geocoding",
            })
        else:
            steps.append({
                "step": 3,
                "action": "Path Decision",
                "detail": "No GPS → Activating fallback inference pipeline.",
                "result": "fallback_inference",
            })

            # Step 4+: Each signal
            step_num = 4
            for signal_name, signal_data in signals.items():
                conf = signal_data.get("confidence", 0)
                steps.append({
                    "step": step_num,
                    "action": f"Signal: {signal_name.upper()}",
                    "detail": f"Confidence: {conf:.0%}. Source: {signal_data.get('source', 'unknown')}",
                    "result": "signal_collected",
                })
                step_num += 1

        # Final: Confidence score
        overall = confidence.get("overall", 0)
        level = confidence.get("level", "unknown")
        steps.append({
            "step": len(steps) + 1,
            "action": "Confidence Scoring",
            "detail": f"Final confidence: {overall:.0%} ({level.upper()}). Based on {len(signals)} signal(s).",
            "result": level,
        })

        return steps
