"""
GeoTrace Intelligence - Apache Tika Metadata Extractor

Uses Apache Tika (running via Docker) for deep content analysis
and metadata extraction from ANY file type. Tika provides
comprehensive metadata beyond basic EXIF, including
XMP, IPTC, Dublin Core, and content-type detection.

Tika Docker: docker run -d -p 9998:9998 apache/tika
"""

import os
from typing import Dict, Any, Optional
from datetime import datetime

from app.config import settings
from app.utils.logger import logger


class TikaExtractor:
    """
    Extracts rich metadata from ANY file using Apache Tika (Docker).
    
    Tika can parse virtually any file type:
    - Images (JPEG, PNG, TIFF, HEIC, WebP, BMP, SVG, RAW, ...)
    - Documents (PDF, DOCX, XLSX, PPTX, ODT, ...)
    - Audio (MP3, WAV, FLAC, AAC, ...)
    - Video (MP4, MOV, AVI, MKV, ...)
    - Archives (ZIP, TAR, 7z, ...)
    - And 1000+ more formats
    
    Extracted metadata includes:
    - Content-Type detection
    - XMP metadata (Adobe, GPS, camera)
    - IPTC metadata (news/media workflows)
    - Dublin Core properties
    - Document language detection
    - Full text content extraction
    """

    def __init__(self):
        self._tika_available = None
        # Point tika-python at the Docker container
        tika_endpoint = getattr(settings, "TIKA_SERVER_ENDPOINT", "http://localhost:9998")
        os.environ["TIKA_SERVER_ENDPOINT"] = tika_endpoint
        # Prevent tika-python from downloading its own JAR
        os.environ["TIKA_SERVER_JAR"] = ""

    def _check_tika(self) -> bool:
        """Lazy check if Tika is available."""
        if self._tika_available is None:
            try:
                from tika import parser as tika_parser
                self._tika_available = True
                logger.info(f"✅ Apache Tika available at {os.environ.get('TIKA_SERVER_ENDPOINT')}")
            except ImportError:
                self._tika_available = False
                logger.warning("⚠️ Apache Tika not available, install with: pip install tika")
        return self._tika_available

    def extract(self, filepath: str) -> Dict[str, Any]:
        """
        Extract all available metadata from a file using Apache Tika.
        
        Returns a structured dictionary of metadata fields organized
        into categories: content, geo, camera, dates, xmp, and raw.
        """
        result = {
            "tika_available": False,
            "content_type": None,
            "content_length": None,
            "language": None,
            "title": None,
            "creator": None,
            "description": None,
            # GPS from XMP
            "xmp_gps_latitude": None,
            "xmp_gps_longitude": None,
            # Camera from XMP/TIFF
            "xmp_camera_make": None,
            "xmp_camera_model": None,
            "xmp_lens_model": None,
            "xmp_focal_length": None,
            "xmp_iso": None,
            "xmp_exposure_time": None,
            "xmp_f_number": None,
            # Dates
            "xmp_date_created": None,
            "xmp_date_modified": None,
            # Image dimensions
            "tika_image_width": None,
            "tika_image_height": None,
            # Software / processing
            "xmp_software": None,
            "xmp_color_space": None,
            # Timezone (for geo inference)
            "timezone_offset": None,
            # Raw tika metadata
            "raw_metadata": {},
        }

        if not self._check_tika():
            return result

        try:
            from tika import parser as tika_parser

            # Parse file with Tika
            parsed = tika_parser.from_file(filepath)

            if not parsed or "metadata" not in parsed:
                logger.warning(f"Tika returned no metadata for {filepath}")
                return result

            meta = parsed["metadata"]
            result["tika_available"] = True
            result["raw_metadata"] = meta

            # Content type
            result["content_type"] = self._get_first(meta, [
                "Content-Type",
                "content-type",
                "dc:format",
            ])

            # Content length
            length = self._get_first(meta, ["Content-Length", "content-length"])
            if length:
                try:
                    result["content_length"] = int(length)
                except (ValueError, TypeError):
                    pass

            # Language
            result["language"] = self._get_first(meta, [
                "language",
                "dc:language",
                "Content-Language",
            ])

            # Dublin Core
            result["title"] = self._get_first(meta, ["dc:title", "title"])
            result["creator"] = self._get_first(meta, ["dc:creator", "Author", "creator"])
            result["description"] = self._get_first(meta, [
                "dc:description",
                "description",
                "Comment",
            ])

            # GPS from XMP
            gps_lat = self._get_first(meta, [
                "geo:lat",
                "GPS:Latitude",
                "exif:GPSLatitude",
            ])
            gps_lon = self._get_first(meta, [
                "geo:long",
                "GPS:Longitude",
                "exif:GPSLongitude",
            ])
            if gps_lat and gps_lon:
                try:
                    result["xmp_gps_latitude"] = self._parse_gps_value(gps_lat)
                    result["xmp_gps_longitude"] = self._parse_gps_value(gps_lon)
                except (ValueError, TypeError):
                    pass

            # Camera metadata
            result["xmp_camera_make"] = self._get_first(meta, [
                "tiff:Make",
                "Make",
                "exif:Make",
            ])
            result["xmp_camera_model"] = self._get_first(meta, [
                "tiff:Model",
                "Model",
                "exif:Model",
            ])
            result["xmp_lens_model"] = self._get_first(meta, [
                "exif:LensModel",
                "Lens Model",
                "aux:Lens",
            ])
            result["xmp_focal_length"] = self._get_first(meta, [
                "exif:FocalLength",
                "Focal Length",
            ])
            result["xmp_iso"] = self._get_first(meta, [
                "exif:ISOSpeedRatings",
                "ISO Speed Ratings",
                "photographic Sensitivity",
            ])
            result["xmp_exposure_time"] = self._get_first(meta, [
                "exif:ExposureTime",
                "Exposure Time",
            ])
            result["xmp_f_number"] = self._get_first(meta, [
                "exif:FNumber",
                "F-Number",
            ])

            # Dates
            result["xmp_date_created"] = self._get_first(meta, [
                "xmp:CreateDate",
                "Creation-Date",
                "dcterms:created",
                "date",
            ])
            result["xmp_date_modified"] = self._get_first(meta, [
                "xmp:ModifyDate",
                "Last-Modified",
                "dcterms:modified",
            ])

            # Image dimensions
            width = self._get_first(meta, [
                "tiff:ImageWidth",
                "Image Width",
                "width",
            ])
            height = self._get_first(meta, [
                "tiff:ImageLength",
                "Image Height",
                "height",
            ])
            if width:
                try:
                    result["tika_image_width"] = int(str(width).split()[0])
                except (ValueError, TypeError):
                    pass
            if height:
                try:
                    result["tika_image_height"] = int(str(height).split()[0])
                except (ValueError, TypeError):
                    pass

            # Software
            result["xmp_software"] = self._get_first(meta, [
                "xmp:CreatorTool",
                "Software",
                "tiff:Software",
            ])
            result["xmp_color_space"] = self._get_first(meta, [
                "exif:ColorSpace",
                "Color Space",
            ])

            # Timezone extraction (important for geo inference when no GPS)
            tz_offset = self._get_first(meta, [
                "Exif SubIFD:Time Zone Original",
                "exif:OffsetTimeOriginal",
                "Exif SubIFD:Time Zone",
                "exif:OffsetTime",
            ])
            if tz_offset:
                result["timezone_offset"] = tz_offset.strip()
            
            # Additional GPS field variants for broader coverage
            if not result["xmp_gps_latitude"]:
                more_lat = self._get_first(meta, [
                    "Exif SubIFD:GPS Latitude",
                    "GPS Latitude",
                    "Composite:GPSLatitude",
                ])
                more_lon = self._get_first(meta, [
                    "Exif SubIFD:GPS Longitude",
                    "GPS Longitude",
                    "Composite:GPSLongitude",
                ])
                if more_lat and more_lon:
                    try:
                        result["xmp_gps_latitude"] = self._parse_gps_value(more_lat)
                        result["xmp_gps_longitude"] = self._parse_gps_value(more_lon)
                    except (ValueError, TypeError):
                        pass

            logger.info(
                f"🔍 Tika extracted {len(meta)} metadata fields from {filepath}"
            )

        except Exception as e:
            logger.error(f"Tika extraction failed: {e}")

        return result

    @staticmethod
    def _get_first(meta: dict, keys: list) -> Optional[str]:
        """Get the first non-empty value from a list of possible keys."""
        for key in keys:
            val = meta.get(key)
            if val:
                # Handle lists (Tika sometimes returns lists)
                if isinstance(val, list):
                    val = val[0] if val else None
                if val and str(val).strip():
                    return str(val).strip()
        return None

    @staticmethod
    def _parse_gps_value(value: str) -> float:
        """
        Parse a GPS coordinate from Tika format.
        
        Tika may return GPS as:
        - Decimal: "40.7128"
        - DMS string: "40° 42' 46.08\" N"
        - Rational: "40/1 42/1 4608/100"
        """
        value = str(value).strip()

        # Try direct float parse
        try:
            return round(float(value), 6)
        except ValueError:
            pass

        # Try DMS format: "40° 42' 46.08" N"
        import re
        dms_pattern = r"(-?\d+)[°]\s*(\d+)[′']\s*([\d.]+)[″\"]?\s*([NSEW])?"
        match = re.match(dms_pattern, value)
        if match:
            d = float(match.group(1))
            m = float(match.group(2))
            s = float(match.group(3))
            ref = match.group(4)
            decimal = d + m / 60.0 + s / 3600.0
            if ref in ("S", "W"):
                decimal = -decimal
            return round(decimal, 6)

        raise ValueError(f"Cannot parse GPS value: {value}")

    def extract_text_content(self, filepath: str) -> Optional[str]:
        """
        Extract text content from a file using Tika.
        
        Useful for extracting embedded text from PDFs,
        documents, etc. alongside image analysis.
        """
        if not self._check_tika():
            return None

        try:
            from tika import parser as tika_parser
            parsed = tika_parser.from_file(filepath)
            content = parsed.get("content", "")
            if content:
                return content.strip()
        except Exception as e:
            logger.error(f"Tika text extraction failed: {e}")

        return None
