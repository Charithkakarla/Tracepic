"""
GeoTrace Intelligence - Image Preprocessing

Handles image normalization, resizing, and format conversion
before feeding into vision models.
"""

import cv2
import numpy as np
from typing import Tuple, Optional

from app.utils.logger import logger


class ImagePreprocessor:
    """Prepares images for analysis by vision models."""

    @staticmethod
    def load_image(filepath: str) -> Optional[np.ndarray]:
        """Load and validate an image file."""
        try:
            img = cv2.imread(filepath)
            if img is None:
                logger.error(f"Failed to load image: {filepath}")
                return None
            return img
        except Exception as e:
            logger.error(f"Image load error: {e}")
            return None

    @staticmethod
    def resize(img: np.ndarray, max_dim: int = 1024) -> np.ndarray:
        """Resize image to fit within max_dim while preserving aspect ratio."""
        h, w = img.shape[:2]
        if max(h, w) <= max_dim:
            return img

        scale = max_dim / max(h, w)
        new_w = int(w * scale)
        new_h = int(h * scale)
        return cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)

    @staticmethod
    def to_rgb(img: np.ndarray) -> np.ndarray:
        """Convert BGR (OpenCV default) to RGB."""
        return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    @staticmethod
    def enhance_for_ocr(img: np.ndarray) -> np.ndarray:
        """
        Enhance image for OCR readability.
        - Convert to grayscale
        - Apply adaptive threshold
        - Denoise
        """
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        denoised = cv2.fastNlMeansDenoising(gray, h=10)
        enhanced = cv2.adaptiveThreshold(
            denoised, 255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY, 11, 2
        )
        return enhanced

    @staticmethod
    def get_image_info(img: np.ndarray) -> dict:
        """Get basic image properties."""
        h, w = img.shape[:2]
        channels = img.shape[2] if len(img.shape) > 2 else 1
        return {
            "width": w,
            "height": h,
            "channels": channels,
            "total_pixels": w * h,
        }
