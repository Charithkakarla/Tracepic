"""
GeoTrace Intelligence - Summary Generator

Generates structured, investigative-style intelligence reports
from analysis results and movement timelines.
"""

from typing import Dict, Any, List, Optional
from datetime import datetime


class SummaryGenerator:
    """
    Generates structured intelligence reports from analysis data.
    
    Output includes:
    - Executive summary
    - Per-image analysis details
    - Movement pattern analysis
    - Evidence matrix
    - Confidence assessment
    - Recommendations
    """

    def generate_full_report(
        self,
        session_id: str,
        analyses: List[Dict[str, Any]],
        timeline: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Generate a comprehensive intelligence report for a session.
        
        Args:
            session_id: The batch session identifier
            analyses: List of analysis results for each image
            timeline: Movement timeline data (optional)
            
        Returns:
            Structured report dict ready for display/export.
        """
        report = {
            "report_id": f"RPT-{session_id[:8].upper()}",
            "session_id": session_id,
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "status": "complete",
            "executive_summary": self._build_executive_summary(analyses, timeline),
            "images_analyzed": len(analyses),
            "images_with_gps": sum(1 for a in analyses if a.get("metadata", {}).get("has_gps")),
            "images_with_landmarks": sum(
                1 for a in analyses
                if a.get("signals", {}).get("landmark")
            ),
            "image_analyses": self._build_image_details(analyses),
            "movement_analysis": self._build_movement_section(timeline),
            "evidence_matrix": self._build_evidence_matrix(analyses),
            "confidence_assessment": self._build_confidence_section(analyses),
            "locations_identified": self._extract_locations(analyses),
            "recommendations": self._build_recommendations(analyses, timeline),
        }

        return report

    def _build_executive_summary(
        self, analyses: List[Dict], timeline: Optional[Dict]
    ) -> str:
        """Generate a plain-text executive summary paragraph."""
        n = len(analyses)
        gps_count = sum(1 for a in analyses if a.get("metadata", {}).get("has_gps"))
        landmark_count = sum(
            1 for a in analyses if a.get("signals", {}).get("landmark")
        )

        lines = []
        lines.append(
            f"Analysis of {n} image(s) was conducted. "
            f"{gps_count} image(s) contained embedded GPS coordinates. "
            f"{landmark_count} image(s) had landmarks identified via AI vision analysis."
        )

        methods = set()
        for a in analyses:
            methods.add(a.get("inference_method", "unknown"))
        lines.append(
            f"Inference methods used: {', '.join(methods)}."
        )

        if timeline and timeline.get("total_distance_km"):
            dist = timeline["total_distance_km"]
            span = timeline.get("time_span_hours")
            segs = len(timeline.get("segments", []))
            lines.append(
                f"Movement reconstruction shows {dist:.1f} km total distance "
                f"across {segs} segment(s)"
                + (f" spanning {span:.1f} hours." if span else ".")
            )

        locations = []
        for a in analyses:
            loc = a.get("location")
            if loc and loc.get("address"):
                locations.append(loc["address"])
        if locations:
            unique = list(dict.fromkeys(locations))[:5]
            lines.append(f"Identified locations: {'; '.join(unique)}.")

        return " ".join(lines)

    def _build_image_details(self, analyses: List[Dict]) -> List[Dict]:
        """Build per-image analysis details."""
        details = []
        for i, a in enumerate(analyses):
            meta = a.get("metadata", {})
            loc = a.get("location", {}) or {}
            conf = a.get("confidence", {})
            signals = a.get("signals", {})

            detail = {
                "order": i + 1,
                "image_id": a.get("image_id", ""),
                "filename": a.get("filename", ""),
                "method": a.get("inference_method", "unknown"),
                "has_gps": meta.get("has_gps", False),
                "gps_latitude": meta.get("gps_latitude"),
                "gps_longitude": meta.get("gps_longitude"),
                "location_address": loc.get("address", "Unknown"),
                "camera": f"{meta.get('camera_make', '')} {meta.get('camera_model', '')}".strip() or "Unknown",
                "datetime": meta.get("datetime_original", "Unknown"),
                "confidence_score": conf.get("overall", 0),
                "confidence_level": conf.get("level", "none"),
                "signals_used": list(signals.keys()),
                "landmark_detected": signals.get("landmark", {}).get("landmark_name"),
            }
            details.append(detail)
        return details

    def _build_movement_section(self, timeline: Optional[Dict]) -> Dict:
        """Build the movement analysis section."""
        if not timeline or timeline.get("error"):
            return {
                "detected": False,
                "summary": "No movement data available. Either single image or no GPS data.",
                "total_distance_km": 0,
                "time_span_hours": None,
                "segments": [],
                "travel_modes": [],
            }

        waypoints = timeline.get("waypoints", [])
        segments = timeline.get("segments", [])
        geolocated = [w for w in waypoints if w.get("latitude") and w.get("longitude")]

        travel_modes = []
        for seg in segments:
            mode = seg.get("travel_mode")
            if mode and mode not in travel_modes:
                travel_modes.append(mode)

        return {
            "detected": len(geolocated) >= 2,
            "summary": (
                f"Movement detected across {len(geolocated)} location(s), "
                f"covering {timeline.get('total_distance_km', 0):.1f} km."
                if len(geolocated) >= 2
                else "Insufficient geolocated images for movement reconstruction."
            ),
            "total_distance_km": timeline.get("total_distance_km", 0),
            "time_span_hours": timeline.get("time_span_hours"),
            "total_waypoints": len(waypoints),
            "geolocated_waypoints": len(geolocated),
            "segments_count": len(segments),
            "travel_modes": travel_modes,
        }

    def _build_evidence_matrix(self, analyses: List[Dict]) -> Dict:
        """Build an evidence summary of what signals were available."""
        gps_count = 0
        landmark_count = 0
        ocr_count = 0
        scene_count = 0
        device_count = 0

        for a in analyses:
            sigs = a.get("signals", {})
            if sigs.get("gps"):
                gps_count += 1
            if sigs.get("landmark"):
                landmark_count += 1
            if sigs.get("ocr"):
                ocr_count += 1
            if sigs.get("scene"):
                scene_count += 1
            if sigs.get("device"):
                device_count += 1

        total = max(len(analyses), 1)
        return {
            "total_images": len(analyses),
            "signals": {
                "gps": {"count": gps_count, "percent": round(gps_count / total * 100)},
                "landmark": {"count": landmark_count, "percent": round(landmark_count / total * 100)},
                "ocr": {"count": ocr_count, "percent": round(ocr_count / total * 100)},
                "scene": {"count": scene_count, "percent": round(scene_count / total * 100)},
                "device": {"count": device_count, "percent": round(device_count / total * 100)},
            },
        }

    def _build_confidence_section(self, analyses: List[Dict]) -> Dict:
        """Aggregate confidence assessment across all images."""
        scores = [
            a.get("confidence", {}).get("overall", 0)
            for a in analyses
        ]
        if not scores:
            return {"average": 0, "min": 0, "max": 0, "level": "none"}

        avg = sum(scores) / len(scores)
        level = (
            "high" if avg >= 0.7
            else "medium" if avg >= 0.4
            else "low"
        )
        return {
            "average": round(avg, 3),
            "min": round(min(scores), 3),
            "max": round(max(scores), 3),
            "level": level,
        }

    def _extract_locations(self, analyses: List[Dict]) -> List[Dict]:
        """Extract unique locations from all analyses."""
        locations = []
        seen = set()
        for a in analyses:
            loc = a.get("location")
            if loc and loc.get("address"):
                addr = loc["address"]
                if addr not in seen:
                    seen.add(addr)
                    locations.append({
                        "address": addr,
                        "city": loc.get("city", ""),
                        "country": loc.get("country", ""),
                        "latitude": loc.get("coordinates", {}).get("latitude"),
                        "longitude": loc.get("coordinates", {}).get("longitude"),
                    })
        return locations

    def _build_recommendations(
        self, analyses: List[Dict], timeline: Optional[Dict]
    ) -> List[str]:
        """Generate investigative recommendations."""
        recs = []
        n = len(analyses)
        gps_count = sum(1 for a in analyses if a.get("metadata", {}).get("has_gps"))

        if gps_count == 0:
            recs.append(
                "No GPS data was found in any image. Consider obtaining original "
                "unedited images for better geolocation."
            )
        elif gps_count < n:
            recs.append(
                f"Only {gps_count}/{n} images had GPS data. Missing GPS may indicate "
                "images were stripped of metadata before sharing."
            )

        if n == 1:
            recs.append(
                "Only one image analyzed. Upload multiple images with timestamps "
                "to enable movement reconstruction."
            )

        if timeline and timeline.get("total_distance_km", 0) > 100:
            recs.append(
                "Long-distance movement detected. Cross-reference with known "
                "transit routes or flight paths."
            )

        landmark_count = sum(
            1 for a in analyses if a.get("signals", {}).get("landmark")
        )
        if landmark_count > 0:
            recs.append(
                f"Landmarks were identified in {landmark_count} image(s). "
                "These provide strong location signals even without GPS."
            )

        if not recs:
            recs.append("Analysis complete. All major signals were extracted successfully.")

        return recs

    def generate(self, analysis_result: Dict[str, Any]) -> str:
        """
        Generate a simple single-image text summary (legacy support).
        """
        method = analysis_result.get("inference_method", "unknown")
        confidence = analysis_result.get("confidence", {})
        location = analysis_result.get("location", {})
        signals = analysis_result.get("signals", {})

        lines = []
        lines.append("=== GEOTRACE INTELLIGENCE SUMMARY ===")
        lines.append("")

        if location:
            addr = location.get("address", "Unknown location")
            lines.append(f"Location: {addr}")
            if location.get("city"):
                lines.append(f"   City: {location['city']}")
            if location.get("country"):
                lines.append(f"   Country: {location['country']}")
        else:
            lines.append("Location: Could not be determined")

        lines.append("")
        method_display = "Direct GPS" if method == "gps_direct" else "Fallback Inference"
        lines.append(f"Method: {method_display}")

        overall = confidence.get("overall", 0)
        level = confidence.get("level", "unknown")
        lines.append(f"Confidence: {overall:.0%} ({level.upper()})")
        lines.append(f"Signals Used: {', '.join(signals.keys()) if signals else 'None'}")

        lines.append("")
        lines.append("=" * 40)

        return "\n".join(lines)

