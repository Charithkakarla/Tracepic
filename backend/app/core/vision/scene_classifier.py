"""
GeoTrace Intelligence - Scene Classifier  (CLIP-powered)

Uses OpenAI CLIP (ViT-B/32) for **zero-shot** scene classification.
Each image is compared against a curated set of geo-relevant scene
prompts, producing a ranked list of scene types with real confidence
scores — far more accurate than the previous colour-histogram approach.
"""

from typing import Dict, Any, Optional

from app.utils.logger import logger


# ── Scene prompts ───────────────────────────────────────────────
# CLIP compares the image embedding against each text embedding.
# "a photo of …" prefix is recommended by the CLIP authors.
SCENE_PROMPTS = [
    "a photo of a city street with buildings",
    "a photo of a beach with ocean waves",
    "a photo of a snow-covered mountain",
    "a photo of a dense green forest",
    "a photo of a sandy desert landscape",
    "a photo of farmland and countryside",
    "a photo of an indoor room",
    "a photo of a river or lake",
    "a photo of a tropical island",
    "a photo of a harbour with boats",
    "a photo of a highway or road",
    "a photo of a market or bazaar",
    "a photo of an airport terminal",
    "a photo of a train station",
    "a photo of a park or garden",
]

# Map each prompt → (scene_type, geographic_context)
PROMPT_META = {
    "a photo of a city street with buildings":     ("urban",     "city / town area"),
    "a photo of a beach with ocean waves":         ("coastal",   "near ocean / sea"),
    "a photo of a snow-covered mountain":          ("snow",      "cold / northern / alpine region"),
    "a photo of a dense green forest":             ("forest",    "forested area"),
    "a photo of a sandy desert landscape":         ("desert",    "arid / desert region"),
    "a photo of farmland and countryside":         ("rural",     "countryside / farmland"),
    "a photo of an indoor room":                   ("indoor",    "indoor — limited geographic clues"),
    "a photo of a river or lake":                  ("waterway",  "river or lake region"),
    "a photo of a tropical island":                ("tropical",  "tropical / equatorial region"),
    "a photo of a harbour with boats":             ("harbour",   "coastal / port area"),
    "a photo of a highway or road":                ("road",      "transit corridor"),
    "a photo of a market or bazaar":               ("market",    "urban commercial district"),
    "a photo of an airport terminal":              ("airport",   "major city / transit hub"),
    "a photo of a train station":                  ("station",   "city with rail network"),
    "a photo of a park or garden":                 ("park",      "urban or suburban green space"),
}

OUTDOOR_PROMPTS = [
    "a photo taken outdoors",
    "a photo taken indoors",
]


class SceneClassifier:
    """CLIP-based zero-shot scene classifier with geographic context."""

    async def classify(self, filepath: str) -> Optional[Dict[str, Any]]:
        """
        Classify the scene type of an image.

        Returns a signal dict with:
          source, scene_type, geographic_context, is_outdoor, confidence
        """
        try:
            from app.core.vision.clip_model import classify_image

            # 1. Scene classification
            results = classify_image(filepath, SCENE_PROMPTS, top_k=5)
            if not results:
                logger.warning("CLIP scene classification returned no results")
                return None

            best = results[0]
            meta = PROMPT_META.get(best["label"], ("unknown", "unknown"))

            # 2. Indoor / outdoor check
            outdoor_results = classify_image(filepath, OUTDOOR_PROMPTS, top_k=2)
            is_outdoor = True
            if outdoor_results:
                is_outdoor = outdoor_results[0]["label"] == OUTDOOR_PROMPTS[0]

            confidence = round(float(best["score"]), 4)

            logger.info(
                f"🎬 CLIP scene: {meta[0]} ({confidence:.1%}) — {meta[1]}"
            )

            return {
                "source": "clip_scene_classification",
                "scene_type": meta[0],
                "geographic_context": meta[1],
                "is_outdoor": is_outdoor,
                "confidence": confidence,
                "top_scenes": [
                    {
                        "scene": PROMPT_META.get(r["label"], ("unknown",))[0],
                        "score": round(r["score"], 4),
                    }
                    for r in results
                ],
            }

        except Exception as e:
            logger.error(f"Scene classification failed: {e}")
            return None
