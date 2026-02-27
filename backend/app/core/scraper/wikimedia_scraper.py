"""
GeoTrace Intelligence - Wikimedia Commons Image Scraper

Scrapes geotagged images from Wikimedia Commons — completely FREE, no API key required.
Wikimedia Commons has millions of geotagged images with rich metadata.

API Docs: https://www.mediawiki.org/wiki/API:Main_page
Geo Search: https://www.mediawiki.org/wiki/Extension:GeoData
"""

import os
import uuid
from typing import Dict, Any, List, Optional

import httpx

from app.config import settings
from app.utils.logger import logger


WIKIMEDIA_API = "https://commons.wikimedia.org/w/api.php"


class WikimediaScraper:
    """
    Scrapes geotagged images from Wikimedia Commons.

    NO API KEY REQUIRED — fully open and free.

    Supports:
    - Search by location (lat/lon + radius)
    - Search by text/category query
    - Downloads images with full metadata preserved
    - Extracts GPS coordinates, descriptions, categories
    """

    def __init__(self):
        self.headers = {
            "User-Agent": "GeoTraceIntelligence/1.0 (geotrace-hackathon; contact@geotrace.dev)",
        }

    async def search_geotagged(
        self,
        query: str = "",
        lat: Optional[float] = None,
        lon: Optional[float] = None,
        radius_km: float = 10.0,
        per_page: int = 20,
        min_date: Optional[str] = None,
        max_date: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """
        Search Wikimedia Commons for geotagged images.

        Strategy:
        - If lat/lon provided: use GeoData geosearch API
        - If query provided: use text search + filter for geo
        - Combines both for best results
        """
        results = []

        if lat is not None and lon is not None:
            results = await self._geo_search(lat, lon, radius_km, per_page)

        if query:
            text_results = await self._text_search(query, per_page)
            # Merge avoiding duplicates
            existing_ids = {r["page_id"] for r in results}
            for r in text_results:
                if r["page_id"] not in existing_ids:
                    results.append(r)

        # Trim to requested count
        results = results[:per_page]

        logger.info(f"🔍 Wikimedia search: found {len(results)} images for '{query or 'geo'}'")
        return results

    async def _geo_search(
        self, lat: float, lon: float, radius_km: float, limit: int
    ) -> List[Dict[str, Any]]:
        """Search by geographic coordinates using the GeoData extension."""
        radius_m = min(int(radius_km * 1000), 10000)  # Max 10km for geosearch

        params = {
            "action": "query",
            "format": "json",
            "generator": "geosearch",
            "ggscoord": f"{lat}|{lon}",
            "ggsradius": radius_m,
            "ggslimit": min(limit, 50),
            "ggsnamespace": 6,  # File namespace
            "prop": "imageinfo|coordinates",
            "iiprop": "url|size|mime|extmetadata|timestamp",
            "iiurlwidth": 800,
            "colimit": 50,
        }

        return await self._fetch_results(params)

    async def _text_search(self, query: str, limit: int) -> List[Dict[str, Any]]:
        """Search by text query, filtering for files with coordinates."""
        params = {
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrsearch": f"filetype:bitmap {query}",
            "gsrnamespace": 6,  # File namespace
            "gsrlimit": min(limit, 50),
            "prop": "imageinfo|coordinates",
            "iiprop": "url|size|mime|extmetadata|timestamp",
            "iiurlwidth": 800,
            "colimit": 50,
        }

        return await self._fetch_results(params)

    async def _fetch_results(self, params: dict) -> List[Dict[str, Any]]:
        """Execute API request and parse results into standardized format."""
        try:
            async with httpx.AsyncClient(
                timeout=20.0, headers=self.headers, follow_redirects=True
            ) as client:
                resp = await client.get(WIKIMEDIA_API, params=params)
                resp.raise_for_status()
                data = resp.json()

            pages = data.get("query", {}).get("pages", {})
            results = []

            for page_id, page in pages.items():
                if int(page_id) < 0:
                    continue  # Skip missing pages

                info = page.get("imageinfo", [{}])[0] if page.get("imageinfo") else {}
                coords = page.get("coordinates", [{}])[0] if page.get("coordinates") else {}
                extmeta = info.get("extmetadata", {})

                title = page.get("title", "").replace("File:", "")
                description = self._extract_text(extmeta.get("ImageDescription", {}))
                artist = self._extract_text(extmeta.get("Artist", {}))
                date = self._extract_text(extmeta.get("DateTimeOriginal", {})) or info.get("timestamp", "")
                license_name = self._extract_text(extmeta.get("LicenseShortName", {}))

                result = {
                    "page_id": int(page_id),
                    "title": title,
                    "description": description[:200] if description else "",
                    "artist": artist,
                    "date_taken": date,
                    "license": license_name,
                    "latitude": coords.get("lat"),
                    "longitude": coords.get("lon"),
                    "url_thumb": info.get("thumburl", ""),
                    "url_medium": info.get("thumburl", "").replace("/800px-", "/1024px-") if info.get("thumburl") else "",
                    "url_original": info.get("url", ""),
                    "mime_type": info.get("mime", ""),
                    "file_size": info.get("size", 0),
                    "width": info.get("width", 0),
                    "height": info.get("height", 0),
                    "wiki_url": f"https://commons.wikimedia.org/wiki/File:{title.replace(' ', '_')}",
                    "source": "wikimedia_commons",
                }

                results.append(result)

            return results

        except httpx.HTTPError as e:
            logger.error(f"Wikimedia API request failed: {e}")
            return []
        except Exception as e:
            logger.error(f"Wikimedia scraper error: {e}")
            return []

    @staticmethod
    def _extract_text(meta_field: dict) -> str:
        """Extract plain text from a Wikimedia extmetadata field."""
        value = meta_field.get("value", "")
        if not value:
            return ""
        # Strip basic HTML tags
        import re
        clean = re.sub(r"<[^>]+>", "", str(value))
        return clean.strip()

    async def download_image(self, photo: Dict[str, Any]) -> Optional[str]:
        """
        Download a Wikimedia Commons image to the uploads directory.

        Prefers original > medium > thumbnail.
        Returns the local file path, or None on failure.
        """
        url = photo.get("url_original") or photo.get("url_medium") or photo.get("url_thumb")
        if not url:
            return None

        try:
            upload_dir = settings.UPLOAD_DIR
            os.makedirs(upload_dir, exist_ok=True)

            # Determine extension from URL or mime type
            ext = "jpg"
            if "." in url.rsplit("/", 1)[-1]:
                ext = url.rsplit(".", 1)[-1].split("?")[0].lower()
            if ext not in ("jpg", "jpeg", "png", "tiff", "webp", "gif", "svg", "bmp"):
                ext = "jpg"

            filename = f"wiki_{photo.get('page_id', uuid.uuid4().hex)}.{ext}"
            filepath = os.path.join(upload_dir, filename)

            async with httpx.AsyncClient(
                timeout=30.0, headers=self.headers, follow_redirects=True
            ) as client:
                resp = await client.get(url)
                resp.raise_for_status()

                with open(filepath, "wb") as f:
                    f.write(resp.content)

            logger.info(f"📥 Downloaded Wikimedia image: {filename} ({len(resp.content)} bytes)")
            return filepath

        except Exception as e:
            logger.error(f"Wikimedia download failed for page {photo.get('page_id')}: {e}")
            return None

    async def search_and_download(
        self,
        query: str = "",
        lat: Optional[float] = None,
        lon: Optional[float] = None,
        radius_km: float = 10.0,
        max_images: int = 10,
    ) -> List[Dict[str, Any]]:
        """
        Combined search + download: finds geotagged images and downloads them.

        Returns list of dicts with photo metadata + local filepath.
        """
        photos = await self.search_geotagged(
            query=query, lat=lat, lon=lon,
            radius_km=radius_km, per_page=max_images,
        )

        results = []
        for photo in photos[:max_images]:
            filepath = await self.download_image(photo)
            if filepath:
                photo["local_filepath"] = filepath
                results.append(photo)

        logger.info(f"📦 Scraped {len(results)} images from Wikimedia Commons")
        return results
