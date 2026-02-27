"""
GeoTrace Intelligence - Decision Engine

Rule-based engine that decides which analysis modules to activate.
Designed to be extensible — swap rules for ML-based decisions later.
"""

from typing import Dict, Any, List

from app.utils.logger import logger


class DecisionEngine:
    """
    Decides which fallback inference modules to run
    based on available metadata and image characteristics.
    
    Current implementation: Simple rule-based.
    Future: Could be replaced with LangGraph agent or ML classifier.
    """

    # Default modules to run when no GPS is available
    DEFAULT_FALLBACK_MODULES = ["landmark", "ocr", "scene"]

    def decide_fallback_modules(self, metadata: Dict[str, Any]) -> List[str]:
        """
        Decide which fallback modules to run based on metadata context.
        
        Rules:
        - Always run landmark detection (most reliable fallback)
        - Always run OCR (text on signs, documents can reveal location)
        - Run scene classification for general context
        - Skip heavy modules if image is very small or low quality
        """
        modules = []

        # Landmark detection — always useful
        modules.append("landmark")
        logger.info("  → Activating: Landmark Detection")

        # OCR — useful for signs, text, documents
        modules.append("ocr")
        logger.info("  → Activating: OCR Engine")

        # Scene classification — provides general context
        modules.append("scene")
        logger.info("  → Activating: Scene Classifier")

        return modules

    def should_use_vision_api(self, metadata: Dict[str, Any]) -> bool:
        """
        Decide whether to use Google Vision API (expensive)
        vs local models (fast, free).
        
        Logic:
        - Use Vision API if confidence from local models is low
        - Use local models first to save API costs
        """
        # For hackathon: always use local models
        return False

    def prioritize_signals(self, signals: Dict[str, Any]) -> List[str]:
        """
        Return signal sources ordered by reliability for this context.
        
        Priority order:
        1. GPS (direct) — highest
        2. Landmark detection — visual + identifiable
        3. OCR text — geographical text clues
        4. Scene classification — general area hints
        5. Device context — weakest signal
        """
        priority_order = ["gps", "landmark", "ocr", "scene", "device"]
        available = [s for s in priority_order if s in signals]
        return available
