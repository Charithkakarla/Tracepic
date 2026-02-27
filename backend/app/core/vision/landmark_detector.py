"""
GeoTrace Intelligence - Landmark Detector (OpenCV + PyTorch)

Uses local deep learning models for landmark/place detection:
- ResNet50 (ImageNet) for object & place classification
- OpenCV for visual feature analysis
- No cloud API required — runs entirely offline
"""

from typing import Dict, Any, Optional, List

from app.utils.logger import logger

# ---------- Lazy-loaded ML imports ----------
_MODEL = None
_WEIGHTS = None
_PREPROCESS = None
_CATEGORIES = None


def _load_model():
    """Lazy-load the ResNet50 model on first use."""
    global _MODEL, _WEIGHTS, _PREPROCESS, _CATEGORIES
    if _MODEL is not None:
        return

    import torch
    import torchvision.models as models

    _WEIGHTS = models.ResNet50_Weights.IMAGENET1K_V2
    _MODEL = models.resnet50(weights=_WEIGHTS)
    _MODEL.eval()
    _PREPROCESS = _WEIGHTS.transforms()
    _CATEGORIES = _WEIGHTS.meta["categories"]
    logger.info(f"🧠 ResNet50 loaded ({len(_CATEGORIES)} classes)")


# ---------- ImageNet classes → landmark/place mappings ----------
LANDMARK_CLASSES = {
    # Religious / Historical
    "church": {"type": "church", "context": "city/town with churches", "weight": 0.70},
    "mosque": {"type": "mosque", "context": "region with mosques", "weight": 0.70},
    "monastery": {"type": "monastery", "context": "historic or mountainous area", "weight": 0.70},
    "stupa": {"type": "stupa/pagoda", "context": "Southeast/East Asian region", "weight": 0.75},
    "altar": {"type": "altar/temple interior", "context": "religious site", "weight": 0.55},

    # Monumental / Government
    "castle": {"type": "castle", "context": "European or historic region", "weight": 0.75},
    "palace": {"type": "palace", "context": "capital or historic city", "weight": 0.75},
    "triumphal arch": {"type": "triumphal arch", "context": "European capital (Paris, Rome, etc.)", "weight": 0.80},
    "obelisk": {"type": "obelisk/monument", "context": "capital city or historic site", "weight": 0.75},
    "dome": {"type": "domed building", "context": "major city landmark", "weight": 0.65},
    "prison": {"type": "prison/fortress", "context": "historic fortification area", "weight": 0.50},

    # Infrastructure
    "steel arch bridge": {"type": "steel arch bridge", "context": "major river crossing, industrial city", "weight": 0.65},
    "suspension bridge": {"type": "suspension bridge", "context": "major bridge landmark (SF, NY, etc.)", "weight": 0.75},
    "dam": {"type": "dam", "context": "river valley / hydroelectric area", "weight": 0.60},
    "pier": {"type": "pier/wharf", "context": "coastal or harbor area", "weight": 0.60},
    "water tower": {"type": "water tower", "context": "midwestern USA or rural town", "weight": 0.45},
    "beacon": {"type": "lighthouse/beacon", "context": "coastal area", "weight": 0.65},

    # Cultural
    "library": {"type": "library", "context": "educational/cultural area", "weight": 0.50},
    "cinema": {"type": "cinema/theater", "context": "urban commercial area", "weight": 0.40},
    "fountain": {"type": "fountain", "context": "city plaza or park", "weight": 0.55},

    # Rural / Agricultural
    "barn": {"type": "barn", "context": "farmland / rural area", "weight": 0.50},
    "cliff dwelling": {"type": "cliff dwelling", "context": "Southwest USA / ancient ruins", "weight": 0.80},
    "bell cote": {"type": "bell tower", "context": "European village or church", "weight": 0.60},

    # Natural landmarks
    "cliff": {"type": "cliff", "context": "coastal or mountainous terrain", "weight": 0.55},
    "volcano": {"type": "volcano", "context": "volcanic region (Pacific Ring, etc.)", "weight": 0.75},
    "valley": {"type": "valley", "context": "mountainous or river valley region", "weight": 0.50},
    "alp": {"type": "alpine landscape", "context": "European Alps / high mountain area", "weight": 0.65},
    "lakeside": {"type": "lakeside", "context": "lake region", "weight": 0.50},
    "seashore": {"type": "seashore/beach", "context": "coastal area", "weight": 0.55},
    "promontory": {"type": "promontory/headland", "context": "coastal cliff area", "weight": 0.60},
    "sandbar": {"type": "sandbar", "context": "tropical or coastal area", "weight": 0.50},
    "coral reef": {"type": "coral reef", "context": "tropical waters", "weight": 0.65},
    "geyser": {"type": "geyser", "context": "geothermal area (Yellowstone, Iceland, etc.)", "weight": 0.80},

    # Urban / Commercial
    "barbershop": {"type": "barbershop", "context": "urban commercial district", "weight": 0.30},
    "grocery store": {"type": "grocery store", "context": "urban/suburban area", "weight": 0.25},
    "restaurant": {"type": "restaurant", "context": "commercial area", "weight": 0.25},
    "bookshop": {"type": "bookshop", "context": "urban cultural area", "weight": 0.25},
    "butcher shop": {"type": "butcher shop", "context": "market area", "weight": 0.25},
    "tobacco shop": {"type": "tobacco shop", "context": "European street/market", "weight": 0.30},
    "shoe shop": {"type": "shoe shop", "context": "commercial district", "weight": 0.25},
    "toyshop": {"type": "toy shop", "context": "commercial area", "weight": 0.25},

    # Structures
    "boathouse": {"type": "boathouse", "context": "lakeside or riverside", "weight": 0.50},
    "greenhouse": {"type": "greenhouse", "context": "botanical garden or farm", "weight": 0.40},
    "birdhouse": {"type": "birdhouse", "context": "garden/park area", "weight": 0.25},
}

# Objects with geographic hints
OBJECT_GEO_HINTS = {
    "gondola": {"hint": "Venice, Italy or ski resort", "weight": 0.80},
    "rickshaw": {"hint": "South/Southeast Asian city", "weight": 0.75},
    "trolleybus": {"hint": "European or Russian city", "weight": 0.60},
    "streetcar": {"hint": "San Francisco, Lisbon, or tram city", "weight": 0.65},
    "bullet train": {"hint": "Japan (Shinkansen) or Europe", "weight": 0.80},
    "yurt": {"hint": "Central Asian steppe", "weight": 0.85},
    "totem pole": {"hint": "Pacific Northwest, Native American area", "weight": 0.85},
    "prayer rug": {"hint": "Islamic cultural region", "weight": 0.60},
    "kimono": {"hint": "Japan", "weight": 0.70},
    "sombrero": {"hint": "Mexico / Latin America", "weight": 0.65},
    "canoe": {"hint": "lake or river area", "weight": 0.35},
    "catamaran": {"hint": "tropical coastal area", "weight": 0.50},
    "mountain bike": {"hint": "mountain/trail area", "weight": 0.35},
    "mountain tent": {"hint": "camping / mountain area", "weight": 0.40},
    "snowmobile": {"hint": "arctic or northern snowy region", "weight": 0.55},
    "ox cart": {"hint": "South/Southeast Asian rural area", "weight": 0.70},
    "plow": {"hint": "agricultural farmland", "weight": 0.40},
    "thatched roof": {"hint": "tropical region or English countryside", "weight": 0.55},
}


class LandmarkDetector:
    """
    Detects landmarks and place types using local deep learning models.

    Strategy:
    1. Run ResNet50 classification to identify objects/places
    2. Map top predictions to landmark types and geographic contexts
    3. Analyze visual features with OpenCV for additional context
    4. Return a confidence-scored landmark signal
    """

    def __init__(self):
        self._model_loaded = False

    def _ensure_model(self):
        """Load model on first use."""
        if not self._model_loaded:
            try:
                _load_model()
                self._model_loaded = True
            except Exception as e:
                logger.error(f"Failed to load ResNet50 model: {e}")

    async def detect(self, filepath: str) -> Optional[Dict[str, Any]]:
        """
        Detect landmarks/places in an image using local models.

        Returns a location signal dict if landmarks or places are identified.
        """
        try:
            self._ensure_model()
            if _MODEL is None:
                logger.warning("⚠️ ResNet50 model not available for landmark detection")
                return None

            # Step 1: Classify image with ResNet50
            predictions = self._classify_image(filepath)
            if not predictions:
                return None

            # Step 2: Find landmark and geographic matches
            landmark_matches = self._match_landmarks(predictions)
            object_hints = self._match_object_hints(predictions)

            # Step 3: OpenCV visual analysis for additional context
            visual_features = self._analyze_visual_features(filepath)

            # Step 4: Build result
            if not landmark_matches and not object_hints:
                logger.info("🏛️ No landmarks or place-type objects detected")
                return None

            return self._build_result(
                landmark_matches, object_hints, visual_features, predictions
            )

        except Exception as e:
            logger.error(f"Landmark detection failed: {e}")
            return None

    def _classify_image(self, filepath: str) -> List[Dict[str, Any]]:
        """Classify image using ResNet50 and return top predictions."""
        import torch
        from PIL import Image

        try:
            img = Image.open(filepath).convert("RGB")
            batch = _PREPROCESS(img).unsqueeze(0)

            with torch.no_grad():
                output = _MODEL(batch)
                probabilities = torch.nn.functional.softmax(output[0], dim=0)

            # Get top 20 predictions
            top_probs, top_indices = torch.topk(probabilities, 20)

            results = []
            for prob, idx in zip(top_probs, top_indices):
                class_name = _CATEGORIES[idx.item()]
                results.append({
                    "class": class_name,
                    "class_id": idx.item(),
                    "probability": float(prob.item()),
                })

            logger.info(
                f"🧠 Top-3 predictions: "
                f"{results[0]['class']} ({results[0]['probability']:.1%}), "
                f"{results[1]['class']} ({results[1]['probability']:.1%}), "
                f"{results[2]['class']} ({results[2]['probability']:.1%})"
            )

            return results

        except Exception as e:
            logger.error(f"Image classification failed: {e}")
            return []

    @staticmethod
    def _match_landmarks(predictions: List[Dict]) -> List[Dict[str, Any]]:
        """Match predictions against known landmark/place classes."""
        matches = []
        for pred in predictions:
            class_name = pred["class"]
            if class_name in LANDMARK_CLASSES:
                mapping = LANDMARK_CLASSES[class_name]
                confidence = float(pred["probability"]) * mapping["weight"]
                matches.append({
                    "class": class_name,
                    "type": mapping["type"],
                    "context": mapping["context"],
                    "probability": float(pred["probability"]),
                    "weight": mapping["weight"],
                    "confidence": round(confidence, 4),
                })

        matches.sort(key=lambda x: x["confidence"], reverse=True)
        return matches

    @staticmethod
    def _match_object_hints(predictions: List[Dict]) -> List[Dict[str, Any]]:
        """Match predictions against objects that give geographic hints."""
        hints = []
        for pred in predictions:
            class_name = pred["class"]
            if class_name in OBJECT_GEO_HINTS:
                mapping = OBJECT_GEO_HINTS[class_name]
                confidence = float(pred["probability"]) * mapping["weight"]
                hints.append({
                    "class": class_name,
                    "hint": mapping["hint"],
                    "probability": float(pred["probability"]),
                    "confidence": round(confidence, 4),
                })

        hints.sort(key=lambda x: x["confidence"], reverse=True)
        return hints

    @staticmethod
    def _analyze_visual_features(filepath: str) -> Dict[str, Any]:
        """
        Analyze visual features with OpenCV for additional context.

        Extracts: dominant colors, edge density, sky presence, texture.
        """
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

            # Edge density (high = urban/structured, low = natural)
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            edges = cv2.Canny(gray, 50, 150)
            edge_density = float(np.sum(edges > 0) / edges.size)

            # Sky detection (top 20%)
            top_strip = hsv[:int(hsv.shape[0] * 0.2), :, :]
            avg_sat_top = float(np.mean(top_strip[:, :, 1]))
            avg_val_top = float(np.mean(top_strip[:, :, 2]))
            has_sky = avg_val_top > 120 and avg_sat_top < 100

            # Color analysis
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

    @staticmethod
    def _build_result(
        landmark_matches: List[Dict],
        object_hints: List[Dict],
        visual_features: Dict,
        predictions: List[Dict],
    ) -> Dict[str, Any]:
        """Build the final landmark detection result."""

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

        # Cap confidence — local models less precise than APIs
        capped_confidence = min(float(primary_confidence), 0.75)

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
            {"class": p["class"], "probability": round(p["probability"], 4)}
            for p in predictions[:5]
        ]

        result = {
            "source": "opencv_landmark_detection",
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
            f"🏛️ Landmark detected: '{primary_name}' "
            f"(confidence: {capped_confidence:.1%}, "
            f"context: {primary_context})"
        )

        return result

