"""
GeoTrace Intelligence - Constants

Application-wide constants and configurations.
"""

# File formats — no restrictions, Apache Tika handles all types
ALLOWED_IMAGE_TYPES = []  # Empty = accept all
ALLOWED_EXTENSIONS = []   # Empty = accept all

# Confidence thresholds
CONFIDENCE_HIGH = 0.75
CONFIDENCE_MEDIUM = 0.45
CONFIDENCE_LOW = 0.20

# Signal weights for confidence scoring
SIGNAL_WEIGHTS = {
    "gps": 0.95,
    "landmark": 0.70,
    "ocr": 0.50,
    "scene": 0.30,
    "device": 0.10,
}

# Travel mode speed thresholds (km/h)
TRAVEL_SPEEDS = {
    "stationary": (0, 1),
    "walking": (1, 7),
    "cycling": (7, 30),
    "driving": (30, 150),
    "flying": (150, 1000),
}

# Maximum files per batch upload
MAX_BATCH_SIZE = 50

# Maximum file size in MB (no practical limit)
MAX_FILE_SIZE_MB = 10000
