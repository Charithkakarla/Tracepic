"""
GeoTrace Intelligence - Reverse Geocoder

Converts GPS coordinates to human-readable addresses
using GeoPy + OpenStreetMap (Nominatim).
"""

from typing import Dict, Any, Optional

from geopy.geocoders import Nominatim
from geopy.exc import GeocoderTimedOut, GeocoderUnavailable

from app.config import settings
from app.utils.logger import logger


class ReverseGeocoder:
    """
    Reverse geocoding: (lat, lon) → address, city, country.
    
    Uses OpenStreetMap Nominatim (free, no API key needed).
    """

    def __init__(self):
        self.geolocator = Nominatim(
            user_agent=settings.GEOCODING_USER_AGENT,
            timeout=10,
        )

    async def reverse(self, lat: float, lon: float) -> Optional[Dict[str, Any]]:
        """
        Reverse geocode coordinates to a location result.
        
        Args:
            lat: Latitude in decimal degrees
            lon: Longitude in decimal degrees
            
        Returns:
            Location dict with address, city, country, etc.
        """
        try:
            location = self.geolocator.reverse(
                f"{lat}, {lon}",
                exactly_one=True,
                language="en",
            )

            if not location:
                logger.warning(f"No geocoding result for ({lat}, {lon})")
                return None

            address = location.raw.get("address", {})

            result = {
                "coordinates": {"latitude": lat, "longitude": lon},
                "address": location.address,
                "city": (
                    address.get("city")
                    or address.get("town")
                    or address.get("village")
                    or address.get("municipality")
                ),
                "state": address.get("state"),
                "country": address.get("country"),
                "country_code": address.get("country_code", "").upper(),
                "postal_code": address.get("postcode"),
                "source": "gps_reverse_geocode",
                "uncertainty_radius_km": 0.01,  # GPS is very precise
            }

            logger.info(f"📍 Geocoded: {result['city']}, {result['country']}")
            return result

        except GeocoderTimedOut:
            logger.warning("Geocoder timed out")
            return self._fallback_result(lat, lon, "timeout")

        except GeocoderUnavailable:
            logger.warning("Geocoder service unavailable")
            return self._fallback_result(lat, lon, "unavailable")

        except Exception as e:
            logger.error(f"Reverse geocoding failed: {e}")
            return self._fallback_result(lat, lon, str(e))

    @staticmethod
    def _fallback_result(lat: float, lon: float, reason: str) -> Dict[str, Any]:
        """Return a minimal result when geocoding fails."""
        return {
            "coordinates": {"latitude": lat, "longitude": lon},
            "address": f"Coordinates: {lat:.4f}, {lon:.4f}",
            "city": None,
            "state": None,
            "country": None,
            "source": "gps_coordinates_only",
            "note": f"Reverse geocoding failed: {reason}",
            "uncertainty_radius_km": 0.01,
        }
