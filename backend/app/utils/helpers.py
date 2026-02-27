"""
GeoTrace Intelligence - Helper Utilities

Common helper functions used across the application.
"""

import os
import uuid
from datetime import datetime
from typing import Optional


def generate_id() -> str:
    """Generate a unique ID for records."""
    return str(uuid.uuid4())


def format_file_size(size_bytes: int) -> str:
    """Format file size in human-readable format."""
    for unit in ["B", "KB", "MB", "GB"]:
        if size_bytes < 1024:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024
    return f"{size_bytes:.1f} TB"


def safe_filename(filename: str) -> str:
    """Sanitize a filename for safe storage."""
    # Remove path separators and null bytes
    name = os.path.basename(filename)
    name = name.replace("\x00", "")
    # Keep only safe characters
    safe_chars = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-")
    return "".join(c if c in safe_chars else "_" for c in name)


def parse_datetime(dt_str: str) -> Optional[datetime]:
    """Try to parse a datetime string in various formats."""
    formats = [
        "%Y:%m:%d %H:%M:%S",       # EXIF format
        "%Y-%m-%dT%H:%M:%S",       # ISO format
        "%Y-%m-%d %H:%M:%S",       # Standard
        "%Y/%m/%d %H:%M:%S",       # Slash format
    ]
    for fmt in formats:
        try:
            return datetime.strptime(dt_str, fmt)
        except ValueError:
            continue
    return None
