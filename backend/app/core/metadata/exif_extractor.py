"""
GeoTrace Intelligence - EXIF Metadata Extractor

Extracts EXIF data from images including GPS coordinates,
camera info, timestamps, and other metadata.
Supports JPEG, PNG, TIFF, HEIC and other formats.
"""

from typing import Dict, Any, Optional
from datetime import datetime

from PIL import Image
from PIL.ExifTags import TAGS, GPSTAGS

from app.utils.logger import logger

# Timezone offset → likely region mapping
TIMEZONE_REGIONS = {
    "+05:30": {"region": "India (IST)", "country": "India", "country_code": "IN"},
    "+05:45": {"region": "Nepal (NPT)", "country": "Nepal", "country_code": "NP"},
    "+09:00": {"region": "Japan/Korea (JST/KST)", "country": "Japan", "country_code": "JP"},
    "+08:00": {"region": "China/Singapore/Philippines (CST/SGT)", "country": "China", "country_code": "CN"},
    "+07:00": {"region": "Thailand/Vietnam/Indonesia (ICT)", "country": "Thailand", "country_code": "TH"},
    "+06:00": {"region": "Bangladesh/Bhutan (BST)", "country": "Bangladesh", "country_code": "BD"},
    "+04:00": {"region": "UAE/Oman (GST)", "country": "UAE", "country_code": "AE"},
    "+03:00": {"region": "East Africa/Middle East (EAT)", "country": "Saudi Arabia", "country_code": "SA"},
    "+02:00": {"region": "Eastern Europe/South Africa (EET/SAST)", "country": "", "country_code": ""},
    "+01:00": {"region": "Central Europe/West Africa (CET)", "country": "", "country_code": ""},
    "+00:00": {"region": "UK/West Africa (GMT/UTC)", "country": "United Kingdom", "country_code": "GB"},
    "-05:00": {"region": "US Eastern (EST)", "country": "United States", "country_code": "US"},
    "-06:00": {"region": "US Central (CST)", "country": "United States", "country_code": "US"},
    "-07:00": {"region": "US Mountain (MST)", "country": "United States", "country_code": "US"},
    "-08:00": {"region": "US Pacific (PST)", "country": "United States", "country_code": "US"},
    "-03:00": {"region": "Brazil/Argentina (BRT)", "country": "Brazil", "country_code": "BR"},
    "+09:30": {"region": "Australia Central (ACST)", "country": "Australia", "country_code": "AU"},
    "+10:00": {"region": "Australia Eastern (AEST)", "country": "Australia", "country_code": "AU"},
    "+12:00": {"region": "New Zealand (NZST)", "country": "New Zealand", "country_code": "NZ"},
    "+05:00": {"region": "Pakistan (PKT)", "country": "Pakistan", "country_code": "PK"},
    "+03:30": {"region": "Iran (IRST)", "country": "Iran", "country_code": "IR"},
    "+06:30": {"region": "Myanmar (MMT)", "country": "Myanmar", "country_code": "MM"},
}


class ExifExtractor:
    """
    Extracts EXIF metadata from image files.
    
    Uses Pillow (primary — handles JPEG, PNG, TIFF, HEIC, WebP)
    and exifread as backup for deeper EXIF tags.
    """

    def extract(self, filepath: str) -> Dict[str, Any]:
        """
        Extract all available EXIF metadata from an image.
        
        Returns a flat dictionary of metadata fields.
        """
        metadata = {
            "has_gps": False,
            "gps_latitude": None,
            "gps_longitude": None,
            "camera_make": None,
            "camera_model": None,
            "datetime_original": None,
            "image_width": None,
            "image_height": None,
            "orientation": None,
            "software": None,
            "timezone_offset": None,
            "timezone_region": None,
        }

        # === Strategy 1: Pillow EXIF (works with JPEG, PNG, TIFF, HEIC, WebP) ===
        try:
            with Image.open(filepath) as img:
                metadata["image_width"] = img.width
                metadata["image_height"] = img.height

                exif_data = img.getexif()
                if exif_data:
                    self._extract_pillow_exif(exif_data, metadata)

                    # Get GPS from Pillow IFD
                    gps_ifd = exif_data.get_ifd(0x8825)  # GPSInfo IFD
                    if gps_ifd:
                        lat = self._pillow_gps_to_decimal(gps_ifd)
                        if lat:
                            metadata["has_gps"] = True
                            metadata["gps_latitude"] = lat[0]
                            metadata["gps_longitude"] = lat[1]
                            logger.info(f"📍 GPS found (Pillow): ({lat[0]:.6f}, {lat[1]:.6f})")

        except Exception as e:
            logger.warning(f"Pillow EXIF extraction failed: {e}")

        # === Strategy 2: exifread for deeper tags (JPEG/TIFF only) ===
        if not metadata["has_gps"]:
            try:
                import exifread
                with open(filepath, "rb") as f:
                    tags = exifread.process_file(f, details=False)

                if tags:
                    if not metadata["camera_make"]:
                        metadata["camera_make"] = str(tags.get("Image Make", "")).strip()
                    if not metadata["camera_model"]:
                        metadata["camera_model"] = str(tags.get("Image Model", "")).strip()
                    if not metadata["software"]:
                        metadata["software"] = str(tags.get("Image Software", "")).strip()
                    if not metadata["orientation"]:
                        metadata["orientation"] = str(tags.get("Image Orientation", "")).strip()

                    if not metadata["datetime_original"]:
                        dt_str = str(tags.get("EXIF DateTimeOriginal", ""))
                        if dt_str:
                            try:
                                metadata["datetime_original"] = datetime.strptime(
                                    dt_str, "%Y:%m:%d %H:%M:%S"
                                ).isoformat()
                            except ValueError:
                                metadata["datetime_original"] = dt_str

                    # Parse GPS coordinates from exifread
                    gps_lat = self._parse_exifread_gps(tags, "GPS GPSLatitude", "GPS GPSLatitudeRef")
                    gps_lon = self._parse_exifread_gps(tags, "GPS GPSLongitude", "GPS GPSLongitudeRef")

                    if gps_lat is not None and gps_lon is not None:
                        metadata["has_gps"] = True
                        metadata["gps_latitude"] = round(gps_lat, 6)
                        metadata["gps_longitude"] = round(gps_lon, 6)
                        logger.info(f"📍 GPS found (exifread): ({gps_lat:.6f}, {gps_lon:.6f})")

                    # Extract timezone from OffsetTimeOriginal tag
                    tz_offset = str(tags.get("EXIF OffsetTimeOriginal", "")).strip()
                    if tz_offset and tz_offset != "":
                        metadata["timezone_offset"] = tz_offset
                        tz_info = TIMEZONE_REGIONS.get(tz_offset)
                        if tz_info:
                            metadata["timezone_region"] = tz_info["region"]
                            logger.info(f"🕐 Timezone: {tz_offset} → {tz_info['region']}")

            except Exception as e:
                logger.warning(f"EXIF extraction (exifread) failed: {e}")

        return metadata

    @staticmethod
    def _extract_pillow_exif(exif_data, metadata: dict):
        """Extract basic EXIF fields from Pillow's getexif() result."""
        tag_map = {
            271: "camera_make",      # Make
            272: "camera_model",     # Model
            305: "software",         # Software
            274: "orientation",      # Orientation
        }
        for tag_id, field in tag_map.items():
            val = exif_data.get(tag_id)
            if val and not metadata.get(field):
                metadata[field] = str(val).strip()

        # DateTime
        dt_tag = exif_data.get(36867) or exif_data.get(306)  # DateTimeOriginal or DateTime
        if dt_tag and not metadata.get("datetime_original"):
            try:
                metadata["datetime_original"] = datetime.strptime(
                    str(dt_tag), "%Y:%m:%d %H:%M:%S"
                ).isoformat()
            except ValueError:
                metadata["datetime_original"] = str(dt_tag)

        # Timezone offset from OffsetTimeOriginal (tag 36881)
        tz_val = exif_data.get(36881)
        if tz_val:
            tz_str = str(tz_val).strip()
            if tz_str:
                metadata["timezone_offset"] = tz_str
                tz_info = TIMEZONE_REGIONS.get(tz_str)
                if tz_info:
                    metadata["timezone_region"] = tz_info["region"]

    @staticmethod
    def _pillow_gps_to_decimal(gps_ifd: dict) -> Optional[tuple]:
        """
        Convert Pillow GPS IFD to (latitude, longitude) decimal degrees.
        
        GPS IFD keys:
          1 = LatitudeRef (N/S), 2 = Latitude,
          3 = LongitudeRef (E/W), 4 = Longitude
        """
        try:
            lat_ref = gps_ifd.get(1, "N")
            lat_data = gps_ifd.get(2)
            lon_ref = gps_ifd.get(3, "E")
            lon_data = gps_ifd.get(4)

            if not lat_data or not lon_data:
                return None

            def to_decimal(coord, ref):
                # coord is typically ((deg_num, deg_den), (min_num, min_den), (sec_num, sec_den))
                # or (deg, min, sec) as floats
                if isinstance(coord, (list, tuple)) and len(coord) >= 3:
                    parts = []
                    for v in coord:
                        if isinstance(v, (list, tuple)) and len(v) == 2:
                            parts.append(float(v[0]) / float(v[1]) if v[1] else 0)
                        elif isinstance(v, (int, float)):
                            parts.append(float(v))
                        else:
                            parts.append(float(v))
                    decimal = parts[0] + parts[1] / 60.0 + parts[2] / 3600.0
                else:
                    decimal = float(coord)
                if str(ref).upper() in ("S", "W"):
                    decimal = -decimal
                return round(decimal, 6)

            lat = to_decimal(lat_data, lat_ref)
            lon = to_decimal(lon_data, lon_ref)
            if lat == 0.0 and lon == 0.0:
                return None  # Likely default/empty
            return (lat, lon)
        except Exception as e:
            logger.warning(f"Pillow GPS parse error: {e}")
            return None

    @staticmethod
    def _parse_exifread_gps(
        tags: dict, coord_tag: str, ref_tag: str
    ) -> Optional[float]:
        """
        Convert exifread GPS tags to decimal degrees.
        """
        coord = tags.get(coord_tag)
        ref = tags.get(ref_tag)

        if not coord or not ref:
            return None

        try:
            values = coord.values
            degrees = float(values[0].num) / float(values[0].den)
            minutes = float(values[1].num) / float(values[1].den)
            seconds = float(values[2].num) / float(values[2].den)

            decimal = degrees + (minutes / 60) + (seconds / 3600)

            if str(ref) in ["S", "W"]:
                decimal = -decimal

            return decimal
        except (IndexError, ZeroDivisionError, AttributeError) as e:
            logger.warning(f"GPS coordinate parse error: {e}")
            return None
