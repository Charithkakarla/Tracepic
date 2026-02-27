"""
GeoTrace Intelligence - Logger Configuration

Uses loguru for clean, colorful logging.
"""

import sys
from loguru import logger

# Remove default handler
logger.remove()

# Add custom console handler with format
logger.add(
    sys.stdout,
    format="<green>{time:HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan> - <level>{message}</level>",
    level="DEBUG",
    colorize=True,
)

# Add file handler for persistent logs
logger.add(
    "logs/geotrace.log",
    rotation="10 MB",
    retention="7 days",
    format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function} - {message}",
    level="INFO",
)
