"""
GeoTrace Intelligence - Shared CLIP Model Loader

Loads OpenAI CLIP (ViT-B/32) once and exposes it to both
the scene classifier and the landmark detector.

CLIP enables *zero-shot* image classification:
  - Feed an image + a list of text prompts
  - Get a probability distribution over the prompts
  - No fine-tuning or fixed class set required

Model: openai/clip-vit-base-patch32  (~350 MB, cached after first download)
"""

from __future__ import annotations

import threading
from typing import List, Optional

from app.utils.logger import logger

# ── Lazy-loaded globals ─────────────────────────────────────────
_model = None
_processor = None
_lock = threading.Lock()


def _load_clip():
    """Download / cache CLIP ViT-B/32 on first call (thread-safe)."""
    global _model, _processor
    if _model is not None:
        return

    with _lock:
        if _model is not None:          # double-check after acquiring lock
            return
        try:
            import torch
            from transformers import CLIPModel, CLIPProcessor

            model_name = "openai/clip-vit-base-patch32"
            logger.info(f"⏳ Loading CLIP model: {model_name} …")
            _processor = CLIPProcessor.from_pretrained(model_name)
            _model = CLIPModel.from_pretrained(model_name)
            _model.eval()
            logger.info("✅ CLIP model loaded successfully")
        except Exception as exc:
            logger.error(f"❌ Failed to load CLIP model: {exc}")
            raise


def classify_image(
    filepath: str,
    text_prompts: List[str],
    top_k: int = 5,
) -> Optional[List[dict]]:
    """
    Zero-shot classify *filepath* against *text_prompts*.

    Returns a sorted list of ``{"label": str, "score": float}`` dicts
    (highest score first), or ``None`` on failure.
    """
    _load_clip()
    if _model is None or _processor is None:
        return None

    try:
        import torch
        from PIL import Image

        image = Image.open(filepath).convert("RGB")
        inputs = _processor(
            text=text_prompts,
            images=image,
            return_tensors="pt",
            padding=True,
        )

        with torch.no_grad():
            outputs = _model(**inputs)
            logits = outputs.logits_per_image          # shape (1, N)
            probs = logits.softmax(dim=-1).squeeze(0)  # shape (N,)

        scored = [
            {"label": text_prompts[i], "score": float(probs[i])}
            for i in range(len(text_prompts))
        ]
        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[: top_k]

    except Exception as exc:
        logger.error(f"CLIP classification failed: {exc}")
        return None
