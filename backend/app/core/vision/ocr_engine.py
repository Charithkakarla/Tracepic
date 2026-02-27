"""
GeoTrace Intelligence - OCR Engine

Extracts text from images for location inference.
Useful for: street signs, store names, license plates,
documents, and any text that reveals geographic info.
"""

from typing import Dict, Any, Optional, List
import re

from app.utils.logger import logger


class OCREngine:
    """
    Optical Character Recognition for location clues.
    
    Uses EasyOCR as primary engine (supports 80+ languages).
    Falls back to basic detection if EasyOCR unavailable.
    """

    def __init__(self):
        self.reader = None

    def _load_reader(self):
        """Lazy-load EasyOCR reader."""
        if self.reader is None:
            try:
                import easyocr
                self.reader = easyocr.Reader(["en"], gpu=False, verbose=False)
                logger.info("📝 EasyOCR reader loaded")
            except Exception as e:
                logger.warning(f"EasyOCR not available: {e}")

    async def extract_text(self, filepath: str) -> Optional[Dict[str, Any]]:
        """
        Extract text from an image and analyze for location clues.
        
        Returns:
            Signal dict with extracted text and location hints.
        """
        self._load_reader()

        if self.reader is None:
            logger.warning("OCR engine not available — skipping")
            return None

        try:
            results = self.reader.readtext(filepath)

            if not results:
                return None

            # Extract text strings with confidence
            text_items = []
            full_text = ""

            for (bbox, text, confidence) in results:
                if confidence > 0.3:  # Filter low-confidence reads
                    text_items.append({
                        "text": text,
                        "confidence": float(round(confidence, 3)),
                    })
                    full_text += text + " "

            if not text_items:
                return None

            # Analyze text for location clues
            location_hints = self._extract_location_hints(full_text)

            avg_confidence = sum(t["confidence"] for t in text_items) / len(text_items)

            return {
                "source": "ocr",
                "texts": text_items[:20],  # Limit to top 20 text blocks
                "full_text": full_text.strip()[:500],  # Cap at 500 chars
                "location_hints": location_hints,
                "confidence": float(round(min(0.5, avg_confidence * 0.6), 3)),
                "text_count": len(text_items),
            }

        except Exception as e:
            logger.error(f"OCR extraction failed: {e}")
            return None

    @staticmethod
    def _extract_location_hints(text: str) -> List[Dict[str, str]]:
        """
        Parse extracted text for geographic clues.
        
        Looks for:
        - Street names (St, Ave, Blvd, Road)
        - City/country names
        - Postal codes
        - Phone number country codes
        - Language-specific characters
        """
        hints = []
        text_upper = text.upper()

        # Street patterns
        street_pattern = r'\b\d+\s+[\w\s]+(?:ST|AVE|BLVD|RD|DR|LN|WAY|HWY|ROAD|STREET|AVENUE)\b'
        streets = re.findall(street_pattern, text_upper)
        for s in streets:
            hints.append({"type": "street", "value": s.strip(), "confidence": 0.6})

        # Postal code patterns
        zip_us = re.findall(r'\b\d{5}(?:-\d{4})?\b', text)
        for z in zip_us:
            hints.append({"type": "postal_code_us", "value": z, "confidence": 0.5})

        # UK postal codes
        uk_postal = re.findall(r'\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b', text_upper)
        for p in uk_postal:
            hints.append({"type": "postal_code_uk", "value": p, "confidence": 0.5})

        # Phone numbers with country codes
        phone_pattern = r'\+\d{1,3}[\s-]?\d+'
        phones = re.findall(phone_pattern, text)
        for p in phones:
            hints.append({"type": "phone_country_code", "value": p[:5], "confidence": 0.3})

        return hints
