"""
GeoTrace Intelligence - Landmark Detector  (CLIP-powered)

Uses OpenAI CLIP (ViT-B/32) for **zero-shot** landmark and place-type
detection.  Instead of being limited to ~1000 ImageNet classes, CLIP can
be queried with *any* natural-language description — including specific
world-famous landmarks, cultural objects, and transport modes — making it
vastly more useful for geolocation intelligence.

The module still keeps OpenCV visual-feature analysis as a secondary
signal for edge density, sky presence, and dominant colour ratios.
"""

from typing import Dict, Any, Optional, List

from app.utils.logger import logger


# ── CLIP prompt banks ───────────────────────────────────────────
# Each prompt is "a photo of <thing>" (CLIP-recommended prefix).
# Attached metadata tells the agent where on Earth that thing implies.

LANDMARK_PROMPTS: List[Dict[str, Any]] = [
    # Iconic world landmarks
    {"prompt": "a photo of the Eiffel Tower in Paris",      "type": "Eiffel Tower",       "context": "Paris, France",                  "weight": 0.90},
    {"prompt": "a photo of the Colosseum in Rome",          "type": "Colosseum",          "context": "Rome, Italy",                    "weight": 0.90},
    {"prompt": "a photo of the Statue of Liberty",          "type": "Statue of Liberty",  "context": "New York City, USA",             "weight": 0.90},
    {"prompt": "a photo of the Taj Mahal",                  "type": "Taj Mahal",          "context": "Agra, India",                    "weight": 0.90},
    {"prompt": "a photo of the Great Wall of China",        "type": "Great Wall",         "context": "China",                          "weight": 0.90},
    {"prompt": "a photo of Big Ben and the Houses of Parliament", "type": "Big Ben",      "context": "London, United Kingdom",         "weight": 0.90},
    {"prompt": "a photo of the Sydney Opera House",         "type": "Sydney Opera House", "context": "Sydney, Australia",               "weight": 0.90},
    {"prompt": "a photo of the Pyramids of Giza",           "type": "Pyramids of Giza",   "context": "Giza, Egypt",                    "weight": 0.90},
    {"prompt": "a photo of the Golden Gate Bridge",         "type": "Golden Gate Bridge", "context": "San Francisco, USA",             "weight": 0.85},
    {"prompt": "a photo of Christ the Redeemer statue",     "type": "Christ the Redeemer","context": "Rio de Janeiro, Brazil",         "weight": 0.90},
    {"prompt": "a photo of Machu Picchu ruins",             "type": "Machu Picchu",       "context": "Cusco Region, Peru",             "weight": 0.90},
    {"prompt": "a photo of Mount Fuji in Japan",            "type": "Mount Fuji",         "context": "Japan",                          "weight": 0.85},
    {"prompt": "a photo of the Sagrada Familia cathedral",  "type": "Sagrada Familia",    "context": "Barcelona, Spain",               "weight": 0.88},
    {"prompt": "a photo of the Burj Khalifa skyscraper",    "type": "Burj Khalifa",       "context": "Dubai, UAE",                     "weight": 0.88},
    {"prompt": "a photo of the Leaning Tower of Pisa",      "type": "Leaning Tower",      "context": "Pisa, Italy",                    "weight": 0.88},
    {"prompt": "a photo of Angkor Wat temple",              "type": "Angkor Wat",         "context": "Siem Reap, Cambodia",            "weight": 0.88},
    {"prompt": "a photo of the Kremlin in Moscow",          "type": "Kremlin",            "context": "Moscow, Russia",                 "weight": 0.85},
    {"prompt": "a photo of the Parthenon in Athens",        "type": "Parthenon",          "context": "Athens, Greece",                 "weight": 0.88},
    {"prompt": "a photo of Petra carved in rock",           "type": "Petra",              "context": "Jordan",                         "weight": 0.88},
    {"prompt": "a photo of the Brandenburg Gate",           "type": "Brandenburg Gate",   "context": "Berlin, Germany",                "weight": 0.85},

    # Religious / historic building types
    {"prompt": "a photo of a Gothic cathedral",             "type": "gothic cathedral",   "context": "European city",                  "weight": 0.65},
    {"prompt": "a photo of a mosque with minarets",         "type": "mosque",             "context": "Islamic cultural region",        "weight": 0.70},
    {"prompt": "a photo of a Buddhist temple or pagoda",    "type": "Buddhist temple",    "context": "East / Southeast Asian region",  "weight": 0.70},
    {"prompt": "a photo of a Hindu temple with carvings",   "type": "Hindu temple",       "context": "South Asian region",             "weight": 0.70},
    {"prompt": "a photo of a Shinto torii gate",            "type": "torii gate",         "context": "Japan",                          "weight": 0.80},
    {"prompt": "a photo of a castle with towers",           "type": "castle",             "context": "European or historic region",    "weight": 0.65},
    {"prompt": "a photo of a stupa or pagoda",              "type": "stupa",              "context": "Southeast / East Asian region",  "weight": 0.70},

    # Infrastructure / transport
    {"prompt": "a photo of a large suspension bridge",      "type": "suspension bridge",  "context": "major river or bay crossing",    "weight": 0.60},
    {"prompt": "a photo of a modern skyscraper skyline",    "type": "skyscraper skyline", "context": "major global city",              "weight": 0.55},
    {"prompt": "a photo of a lighthouse on a cliff",        "type": "lighthouse",         "context": "coastal area",                   "weight": 0.65},
    {"prompt": "a photo of a dam across a river",           "type": "dam",                "context": "river valley or hydroelectric area", "weight": 0.55},
    {"prompt": "a photo of a windmill",                     "type": "windmill",           "context": "Netherlands or rural Europe",    "weight": 0.65},

    # Natural landmarks
    {"prompt": "a photo of a volcano",                      "type": "volcano",            "context": "volcanic region (Pacific Ring, etc.)", "weight": 0.70},
    {"prompt": "a photo of a glacier",                      "type": "glacier",            "context": "arctic or alpine region",        "weight": 0.65},
    {"prompt": "a photo of a coral reef underwater",        "type": "coral reef",         "context": "tropical waters",                "weight": 0.60},
    {"prompt": "a photo of a waterfall in a jungle",        "type": "waterfall",          "context": "tropical or mountainous region", "weight": 0.55},
    {"prompt": "a photo of a canyon with red rock",         "type": "canyon",             "context": "American Southwest or arid area","weight": 0.65},
    {"prompt": "a photo of sand dunes in a desert",         "type": "sand dunes",         "context": "Sahara, Arabian, or Namib desert","weight": 0.60},
]

# Geo-hinting objects and transport
OBJECT_PROMPTS: List[Dict[str, Any]] = [
    {"prompt": "a photo of a gondola boat in Venice",       "hint": "Venice, Italy",                  "weight": 0.80},
    {"prompt": "a photo of a rickshaw on a street",         "hint": "South / Southeast Asian city",   "weight": 0.75},
    {"prompt": "a photo of a red double-decker bus",        "hint": "London, United Kingdom",         "weight": 0.80},
    {"prompt": "a photo of a yellow taxi cab",              "hint": "New York City, USA",             "weight": 0.65},
    {"prompt": "a photo of a tuk-tuk",                      "hint": "Thailand / Southeast Asian city","weight": 0.75},
    {"prompt": "a photo of a bullet train",                 "hint": "Japan (Shinkansen) or Europe",   "weight": 0.80},
    {"prompt": "a photo of a yurt on grassland",            "hint": "Central Asian steppe",           "weight": 0.80},
    {"prompt": "a photo of a totem pole",                   "hint": "Pacific Northwest, USA/Canada",  "weight": 0.80},
    {"prompt": "a photo of a tram or streetcar",            "hint": "Lisbon, San Francisco, or European city", "weight": 0.60},
    {"prompt": "a photo of a camel",                        "hint": "Middle East / North Africa",     "weight": 0.60},
    {"prompt": "a photo of an ox cart",                     "hint": "South / Southeast Asian rural area", "weight": 0.65},
]

# Combine all prompt strings for a single CLIP call
_ALL_PROMPTS = [p["prompt"] for p in LANDMARK_PROMPTS] + [p["prompt"] for p in OBJECT_PROMPTS]
_PROMPT_INDEX = {p["prompt"]: p for p in LANDMARK_PROMPTS + OBJECT_PROMPTS}


class LandmarkDetector:
    """
    Zero-shot landmark & place-type detector powered by CLIP.

    Strategy:
      1. Run CLIP against ~50 landmark/object prompts in one forward pass
      2. Filter results above a threshold
      3. Optionally run OpenCV visual-feature analysis for extra context
      4. Return a confidence-scored landmark signal (same dict shape as before)
    """

    SCORE_THRESHOLD = 0.06   # ignore CLIP scores below this

    async def detect(self, filepath: str) -> Optional[Dict[str, Any]]:
        """Detect landmarks/places using CLIP zero-shot classification."""
        try:
            from app.core.vision.clip_model import classify_image

            results = classify_image(filepath, _ALL_PROMPTS, top_k=10)
            if not results:
                logger.warning("⚠️ CLIP landmark detection returned no results")
                return None

            # Separate landmark vs object matches above threshold
            landmark_matches = []
            object_hints = []

            for r in results:
                meta = _PROMPT_INDEX.get(r["label"])
                if meta is None or r["score"] < self.SCORE_THRESHOLD:
                    continue

                weighted_conf = round(float(r["score"]) * meta["weight"], 4)

                if "hint" in meta:      # object prompt
                    object_hints.append({
                        "class": meta["prompt"],
                        "hint": meta["hint"],
                        "probability": round(r["score"], 4),
                        "confidence": weighted_conf,
                    })
                else:                   # landmark prompt
                    landmark_matches.append({
                        "class": meta["prompt"],
                        "type": meta["type"],
                        "context": meta["context"],
                        "probability": round(r["score"], 4),
                        "weight": meta["weight"],
                        "confidence": weighted_conf,
                    })

            if not landmark_matches and not object_hints:
                logger.info("🏛️ No landmarks or place-type objects detected by CLIP")
                return None

            # Visual features (OpenCV, optional enrichment)
            visual_features = self._analyze_visual_features(filepath)

            return self._build_result(
                landmark_matches, object_hints, visual_features, results
            )

        except Exception as e:
            logger.error(f"Landmark detection failed: {e}")
            return None

    # ── OpenCV visual features (unchanged helper) ───────────────
    @staticmethod
    def _analyze_visual_features(filepath: str) -> Dict[str, Any]:
        """Edge density, sky presence, dominant colours via OpenCV."""
        try:
            import cv2
            import numpy as np

            img = cv2.imread(filepath)
            if img is None:
                return {}

            h, w = img.shape[:2]
            scale = min(512 / max(h, w), 1.0)
            if scale < 1.0:
                img = cv2.resize(img, (int(w * scale), int(h * scale)))

            hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            edges = cv2.Canny(gray, 50, 150)
            edge_density = float(np.sum(edges > 0) / edges.size)

            top_strip = hsv[: int(hsv.shape[0] * 0.2), :, :]
            avg_sat_top = float(np.mean(top_strip[:, :, 1]))
            avg_val_top = float(np.mean(top_strip[:, :, 2]))
            has_sky = avg_val_top > 120 and avg_sat_top < 100

            avg_s = float(np.mean(hsv[:, :, 1]))
            avg_v = float(np.mean(hsv[:, :, 2]))

            green_mask = (hsv[:, :, 0] > 35) & (hsv[:, :, 0] < 85) & (hsv[:, :, 1] > 40)
            green_ratio = float(np.sum(green_mask) / green_mask.size)

            blue_mask = (hsv[:, :, 0] > 90) & (hsv[:, :, 0] < 130) & (hsv[:, :, 1] > 30)
            blue_ratio = float(np.sum(blue_mask) / blue_mask.size)

            environment = "unknown"
            if edge_density > 0.15:
                environment = "urban/structured"
            elif green_ratio > 0.3:
                environment = "vegetated/natural"
            elif blue_ratio > 0.3:
                environment = "aquatic/sky-heavy"
            elif avg_s < 40 and avg_v > 180:
                environment = "snowy/bright"
            elif avg_s < 50 and avg_v < 100:
                environment = "dark/indoor"

            return {
                "edge_density": round(edge_density, 3),
                "has_sky": has_sky,
                "green_ratio": round(green_ratio, 3),
                "blue_ratio": round(blue_ratio, 3),
                "environment": environment,
                "avg_brightness": round(avg_v, 1),
            }
        except ImportError:
            return {}
        except Exception as e:
            logger.warning(f"Visual feature analysis failed: {e}")
            return {}

    # ── Result builder ──────────────────────────────────────────
    @staticmethod
    def _build_result(
        landmark_matches: List[Dict],
        object_hints: List[Dict],
        visual_features: Dict,
        raw_results: List[Dict],
    ) -> Dict[str, Any]:
        """Build the final landmark detection result (same shape as before)."""

        best_landmark = landmark_matches[0] if landmark_matches else None
        best_hint = object_hints[0] if object_hints else None

        if best_landmark:
            primary_name = best_landmark["type"]
            primary_context = best_landmark["context"]
            primary_confidence = best_landmark["confidence"]
        elif best_hint:
            primary_name = best_hint["class"]
            primary_context = best_hint["hint"]
            primary_confidence = best_hint["confidence"]
        else:
            return None

        capped_confidence = min(float(primary_confidence), 0.85)

        all_detections = []
        for lm in landmark_matches[:5]:
            all_detections.append({
                "name": lm["type"],
                "class": lm["class"],
                "context": lm["context"],
                "confidence": lm["confidence"],
            })
        for hint in object_hints[:3]:
            all_detections.append({
                "name": hint["class"],
                "context": hint["hint"],
                "confidence": hint["confidence"],
            })

        top_predictions = [
            {"class": r["label"], "probability": round(r["score"], 4)}
            for r in raw_results[:5]
        ]

        result = {
            "source": "clip_landmark_detection",
            "landmark_name": primary_name,
            "confidence": capped_confidence,
            "geographic_context": primary_context,
            "latitude": None,
            "longitude": None,
            "all_landmarks": all_detections,
            "visual_features": visual_features,
            "top_predictions": top_predictions,
            "note": f"Detected: {primary_name} — {primary_context}",
        }

        logger.info(
            f"🏛️ CLIP landmark: '{primary_name}' "
            f"(confidence: {capped_confidence:.1%}, "
            f"context: {primary_context})"
        )

        return result

