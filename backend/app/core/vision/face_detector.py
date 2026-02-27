"""
GeoTrace Intelligence - Face Detector & Clustering

Detects faces in images using OpenCV's Haar Cascade classifier,
extracts face crops, computes feature descriptors, and clusters
similar faces across multiple images.

Used for identifying recurring individuals across batch uploads —
a key signal in movement reconstruction and intelligence analysis.
"""

import base64
import math
from typing import Dict, Any, Optional, List, Tuple
from io import BytesIO

try:
    import cv2
    import numpy as np
    CV2_AVAILABLE = True
except ImportError:
    CV2_AVAILABLE = False
    cv2 = None
    np = None

from app.utils.logger import logger


# ---------- Constants ----------
FACE_SIZE = 128  # Standardized face crop size
CLUSTER_THRESHOLD = 0.55  # Histogram distance threshold for same-person cluster
MIN_FACE_SIZE = (40, 40)  # Minimum face detection size in pixels


class FaceDetector:
    """
    Detects faces in images using OpenCV's Haar Cascade.

    For each detected face:
    - Extracts a cropped, resized face image
    - Computes a color histogram descriptor for clustering
    - Returns base64-encoded face thumbnails for the frontend
    """

    def __init__(self):
        self._cascade = None
        if CV2_AVAILABLE:
            self._load_cascade()

    def _load_cascade(self):
        """Load the Haar Cascade face detector (bundled with OpenCV)."""
        try:
            cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
            self._cascade = cv2.CascadeClassifier(cascade_path)
            if self._cascade.empty():
                logger.warning("⚠️ Haar Cascade failed to load — face detection disabled")
                self._cascade = None
            else:
                logger.info("👤 Face detector loaded (Haar Cascade)")
        except Exception as e:
            logger.error(f"Face detector init error: {e}")
            self._cascade = None

    def detect_faces(self, filepath: str) -> List[Dict[str, Any]]:
        """
        Detect all faces in an image.

        Returns a list of face dicts, each containing:
        - bbox: {x, y, w, h} bounding box
        - thumbnail: base64-encoded JPEG of the cropped face
        - descriptor: normalized color histogram (for clustering)
        """
        if not CV2_AVAILABLE or self._cascade is None:
            logger.warning("Face detection unavailable — OpenCV or cascade not loaded")
            return []

        try:
            img = cv2.imread(filepath)
            if img is None:
                logger.error(f"Cannot read image for face detection: {filepath}")
                return []

            # Resize large images for performance
            h, w = img.shape[:2]
            scale = 1.0
            max_dim = 1200
            if max(h, w) > max_dim:
                scale = max_dim / max(h, w)
                img_resized = cv2.resize(img, (int(w * scale), int(h * scale)))
            else:
                img_resized = img

            # Convert to grayscale for detection
            gray = cv2.cvtColor(img_resized, cv2.COLOR_BGR2GRAY)
            gray = cv2.equalizeHist(gray)

            # Run face detection
            faces_raw = self._cascade.detectMultiScale(
                gray,
                scaleFactor=1.1,
                minNeighbors=5,
                minSize=MIN_FACE_SIZE,
                flags=cv2.CASCADE_SCALE_IMAGE,
            )

            if len(faces_raw) == 0:
                return []

            faces = []
            for (x, y, fw, fh) in faces_raw:
                # Scale coordinates back to original image size
                ox = int(x / scale)
                oy = int(y / scale)
                ofw = int(fw / scale)
                ofh = int(fh / scale)

                # Add padding around the face (20%)
                pad_x = int(ofw * 0.2)
                pad_y = int(ofh * 0.2)
                cx1 = max(0, ox - pad_x)
                cy1 = max(0, oy - pad_y)
                cx2 = min(img.shape[1], ox + ofw + pad_x)
                cy2 = min(img.shape[0], oy + ofh + pad_y)

                face_crop = img[cy1:cy2, cx1:cx2]
                if face_crop.size == 0:
                    continue

                # Resize to standard size
                face_resized = cv2.resize(face_crop, (FACE_SIZE, FACE_SIZE))

                # Compute descriptor (HSV histogram)
                descriptor = self._compute_descriptor(face_resized)

                # Encode as base64 JPEG thumbnail
                thumbnail_b64 = self._encode_thumbnail(face_resized)

                faces.append({
                    "bbox": {"x": ox, "y": oy, "w": ofw, "h": ofh},
                    "thumbnail": thumbnail_b64,
                    "descriptor": descriptor.tolist(),
                })

            logger.info(f"👤 Detected {len(faces)} face(s) in {filepath}")
            return faces

        except Exception as e:
            logger.error(f"Face detection error: {e}")
            return []

    @staticmethod
    def _compute_descriptor(face_img: "np.ndarray") -> "np.ndarray":
        """
        Compute a feature descriptor for a face crop.

        Uses a combination of:
        - HSV Hue histogram (skin tone)
        - Grayscale LBP-like histogram (texture)

        Returns a normalized feature vector for distance comparison.
        """
        # HSV histogram (captures skin tone / color)
        hsv = cv2.cvtColor(face_img, cv2.COLOR_BGR2HSV)
        hist_h = cv2.calcHist([hsv], [0], None, [32], [0, 180])
        hist_s = cv2.calcHist([hsv], [1], None, [32], [0, 256])

        # Grayscale histogram (captures brightness distribution)
        gray = cv2.cvtColor(face_img, cv2.COLOR_BGR2GRAY)
        hist_gray = cv2.calcHist([gray], [0], None, [32], [0, 256])

        # Concatenate and normalize
        descriptor = np.concatenate([hist_h, hist_s, hist_gray]).flatten()
        norm = np.linalg.norm(descriptor)
        if norm > 0:
            descriptor = descriptor / norm

        return descriptor

    @staticmethod
    def _encode_thumbnail(face_img: "np.ndarray", quality: int = 85) -> str:
        """Encode a face crop as a base64 JPEG string."""
        _, buffer = cv2.imencode(".jpg", face_img, [cv2.IMWRITE_JPEG_QUALITY, quality])
        return base64.b64encode(buffer).decode("utf-8")


class FaceClusterer:
    """
    Clusters detected faces across multiple images by descriptor similarity.

    Uses agglomerative-style greedy clustering: for each face, find the closest
    existing cluster centroid. If the distance is below threshold, merge;
    otherwise, create a new cluster.
    """

    def __init__(self, threshold: float = CLUSTER_THRESHOLD):
        self.threshold = threshold

    def cluster(
        self, all_faces: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Cluster a flat list of faces into person-groups.

        Args:
            all_faces: list of dicts, each with:
                - image_id: str
                - filename: str
                - face_index: int (face # within that image)
                - thumbnail: str (base64)
                - descriptor: list[float]
                - bbox: dict

        Returns:
            List of cluster dicts:
            [
                {
                    "cluster_id": 0,
                    "label": "Person A",
                    "face_count": 3,
                    "appearances": [
                        {"image_id": ..., "filename": ..., "thumbnail": ..., "bbox": ...},
                        ...
                    ]
                },
                ...
            ]
        """
        if not all_faces:
            return []

        clusters: List[Dict[str, Any]] = []
        # Each cluster stores: centroid (np.ndarray), members (list)

        for face in all_faces:
            desc = np.array(face["descriptor"], dtype=np.float32)
            best_cluster_idx = -1
            best_distance = float("inf")

            # Find closest cluster
            for i, cluster in enumerate(clusters):
                centroid = cluster["_centroid"]
                dist = self._histogram_distance(desc, centroid)
                if dist < best_distance:
                    best_distance = dist
                    best_cluster_idx = i

            if best_cluster_idx >= 0 and best_distance < self.threshold:
                # Merge into existing cluster
                cluster = clusters[best_cluster_idx]
                cluster["appearances"].append({
                    "image_id": face["image_id"],
                    "filename": face["filename"],
                    "thumbnail": face["thumbnail"],
                    "bbox": face["bbox"],
                })
                # Update centroid (running average)
                n = len(cluster["appearances"])
                cluster["_centroid"] = (
                    cluster["_centroid"] * (n - 1) + desc
                ) / n
            else:
                # New cluster
                clusters.append({
                    "_centroid": desc.copy(),
                    "appearances": [{
                        "image_id": face["image_id"],
                        "filename": face["filename"],
                        "thumbnail": face["thumbnail"],
                        "bbox": face["bbox"],
                    }],
                })

        # Build output (remove internal centroid, add labels)
        output = []
        # Sort clusters by size (largest first)
        clusters.sort(key=lambda c: len(c["appearances"]), reverse=True)

        for idx, cluster in enumerate(clusters):
            label = f"Person {chr(65 + idx)}" if idx < 26 else f"Person {idx + 1}"
            output.append({
                "cluster_id": idx,
                "label": label,
                "face_count": len(cluster["appearances"]),
                "image_count": len(set(a["image_id"] for a in cluster["appearances"])),
                "appearances": cluster["appearances"],
            })

        logger.info(
            f"👥 Clustered {len(all_faces)} faces into {len(output)} person(s)"
        )
        return output

    @staticmethod
    def _histogram_distance(a: "np.ndarray", b: "np.ndarray") -> float:
        """
        Compute distance between two face descriptors.
        Uses 1 - correlation (0 = identical, 2 = opposite).
        """
        corr = cv2.compareHist(
            a.reshape(-1, 1).astype(np.float32),
            b.reshape(-1, 1).astype(np.float32),
            cv2.HISTCMP_CORREL,
        )
        return 1.0 - corr
