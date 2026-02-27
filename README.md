# GeoTrace Intelligence

**A Geospatial Metadata & Movement Reconstruction System**

Upload images (single or batch), extract deep metadata via Apache Tika & EXIF, detect landmarks with ResNet50 deep learning, infer location from timezone/scene/OCR when GPS is stripped, reconstruct movement timelines, and generate exportable intelligence reports — all visualized on an interactive Leaflet.js satellite map.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Python 3.12, FastAPI, Uvicorn, SQLAlchemy (async + asyncpg) |
| **Database** | PostgreSQL 14+ (via asyncpg) |
| **Metadata** | Apache Tika 3.x (Docker), Pillow EXIF, exifread (fallback) |
| **AI / Vision** | ResNet50 (PyTorch/torchvision) for landmark detection, EasyOCR for text recognition, OpenCV + Pillow for scene classification |
| **Geospatial** | Geopy / Nominatim (reverse geocoding), Haversine distance |
| **Frontend** | React 19, Vite 6.4, Tailwind CSS 4, Framer Motion, Lucide React |
| **Mapping** | Leaflet.js, react-leaflet (Esri Satellite + OpenStreetMap + Dark tiles) |
| **Charts** | Recharts |
| **Agent** | Rule-based geospatial inference agent with decision engine, multi-signal location fusion, and explainable confidence scoring |
| **Infrastructure** | Docker (Apache Tika), Vite proxy, NumpySafe JSON serialization |

---

## Architecture

```
              ┌─────────────────────────┐
              │    Image Upload          │
              │  (Single or Batch ≤50)   │
              └────────────┬────────────┘
                           │
            ┌──────────────▼──────────────┐
            │   Metadata Extraction Layer   │
            │  Pillow EXIF + exifread       │
            │  + Apache Tika (Docker)       │
            │  GPS, Camera, Timezone, XMP   │
            └──────────────┬──────────────┘
                           │
                 ┌─────────▼─────────┐
                 │  GEOSPATIAL AGENT  │
                 │  (Decision Engine) │
                 └────┬─────────┬────┘
                      │         │
           GPS Found? │         │ No GPS?
                      │         │
            ┌─────────▼───┐ ┌───▼──────────────────┐
            │  PATH A:    │ │  PATH B:              │
            │  Direct GPS │ │  AI Fallback Inference │
            │  Geocoding  │ │                        │
            │  (95% conf) │ │  ├─ ResNet50 Landmark  │
            └─────────────┘ │  ├─ EasyOCR Text       │
                            │  ├─ OpenCV Scene Class. │
                            │  └─ Timezone→Region Map │
                            └────────────┬───────────┘
                                         │
                              ┌──────────▼──────────┐
                              │   Location Fusion    │
                              │  (Weighted Signals)  │
                              └──────────┬──────────┘
                                         │
                              ┌──────────▼──────────┐
                              │  Confidence Engine   │
                              │  (Explainable Score) │
                              └──────────┬──────────┘
                                         │
                          ┌──────────────▼──────────────┐
                          │    Interactive Dashboard     │
                          │  Satellite Map + Location    │
                          │  Multi-Image Navigator       │
                          │  Reports + Evidence Matrix   │
                          └─────────────────────────────┘
```

---

## Prerequisites

Before running the project, ensure you have:

1. **Python 3.11+** — [python.org](https://www.python.org/downloads/)
2. **Node.js 18+** — [nodejs.org](https://nodejs.org/)
3. **PostgreSQL 14+** — [postgresql.org](https://www.postgresql.org/download/)
4. **Docker** — for Apache Tika (or Java 8+ for manual JAR)

---

## Setup

### 1. Clone & Install Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# Linux / macOS
source venv/bin/activate

pip install -r requirements.txt
```

Key Python packages installed:
- `fastapi`, `uvicorn[standard]`, `sqlalchemy[asyncio]`, `asyncpg`
- `torch`, `torchvision` (CPU — ResNet50 for landmark detection)
- `opencv-python` (scene classification, visual features)
- `easyocr` (text recognition)
- `Pillow` (EXIF extraction, image processing)
- `exifread` (fallback EXIF parsing)
- `tika` (Apache Tika client)
- `geopy` (reverse geocoding)
- `numpy`

### 2. Setup PostgreSQL

Install PostgreSQL and create the database:

```bash
# Open psql shell (or use pgAdmin)
psql -U postgres

# Inside psql:
CREATE DATABASE geotrace;
\q
```

Update `backend/.env` with your credentials:

```env
DATABASE_URL=postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/geotrace
```

> Tables are created automatically on first server startup via SQLAlchemy `create_all()`.

### 3. Setup Apache Tika

Apache Tika provides deep metadata extraction (XMP, IPTC, Dublin Core, GPS from alternate fields, timezone, content-type detection, language detection) beyond basic EXIF. Supports **1000+ file formats**.

**Option A: Docker (recommended)**

```bash
docker run -d -p 9998:9998 apache/tika:latest
```

The backend auto-connects to `http://localhost:9998`.

**Option B: Manual JAR**

Ensure **Java 8+** is installed, then:

```bash
# Download the Tika server JAR
curl -O https://dlcdn.apache.org/tika/3.2.0/tika-server-standard-3.2.0.jar

# Start the Tika server
java -jar tika-server-standard-3.2.0.jar
```

Set in `backend/.env`:

```env
TIKA_SERVER_ENDPOINT=http://localhost:9998
```

### 4. Install Frontend

```bash
cd frontend
npm install
```

> **No API keys required.** All AI runs locally (ResNet50, EasyOCR, OpenCV). No Google Cloud, no cloud costs.

---

## Running the Application

### Start Apache Tika (Docker)

```bash
docker run -d -p 9998:9998 apache/tika:latest
```

### Start Backend

```bash
cd backend
venv\Scripts\activate          # Windows
uvicorn app.main:app --reload --port 8000
```

Backend runs at **http://localhost:8000** — API docs at **/docs** (Swagger UI).

### Start Frontend

```bash
cd frontend
npm run dev
```

Frontend runs at **http://localhost:5173**.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/upload/single` | Upload a single image for analysis |
| `POST` | `/api/upload/batch` | Upload multiple images (up to 50), creates a session |
| `POST` | `/api/analyze/{image_id}` | Run full geospatial intelligence analysis pipeline |
| `GET`  | `/api/movement/{session_id}` | Get movement reconstruction timeline for a batch session |
| `GET`  | `/api/report/{session_id}/json` | Export intelligence report as JSON |
| `GET`  | `/api/report/{session_id}/pdf` | Generate and download PDF report |

---

## Features

### Dual-Path Geospatial Agent
- **Path A (GPS Direct):** When EXIF/XMP metadata contains GPS → extracts coordinates, reverse geocodes to full address (city, state, country) with 95% confidence
- **Path B (AI Fallback):** When GPS is stripped (downloaded/shared images) → activates four AI modules:
  - **ResNet50 Landmark Detection** — classifies images against 1000 ImageNet classes, maps 50+ categories to geographic contexts
  - **EasyOCR Text Recognition** — reads text from signs, documents, billboards for location clues
  - **OpenCV Scene Classification** — classifies environment (forest, urban, beach, mountain, indoor, etc.)
  - **Timezone → Region Mapping** — maps 22+ timezone offsets to countries/regions (e.g., +05:30 → India)

### Metadata Extraction
- **Pillow EXIF** (primary) — handles JPEG, PNG, TIFF, HEIC, WebP
- **exifread** (fallback) — deeper EXIF tag parsing for JPEG/TIFF
- **Apache Tika** (comprehensive) — 1000+ file formats, extracts XMP, IPTC, Dublin Core, timezone, GPS from alternate fields
- Dual-extraction strategy: Pillow first, exifread backup, Tika fills remaining gaps

### Multi-Signal Location Fusion
- Collects signals from all active modules (GPS, landmark, OCR, scene, timezone/device)
- Weights signals by reliability (GPS: 0.95, Landmark: 0.70, OCR: 0.50, Scene: 0.30, Device/Timezone: 0.10–0.35)
- Produces fused location estimate with explainable confidence breakdown

### Multi-Image Batch Analysis
- Upload up to 50 images at once
- Each image analyzed independently through the full pipeline
- **Multi-image navigator** in dashboard to switch between results
- Shows GPS/AI badge, country/region, and scene type for each image

### Movement Reconstruction
- Multi-image sessions sorted by timestamp
- Haversine distance calculation between waypoints
- Travel mode estimation (walking, driving, flying)
- Interactive satellite map with numbered markers, polylines, and movement path

### Intelligence Reports
- Executive summary
- Per-image analysis details
- Movement analysis with distance, time span, travel modes
- Evidence matrix (GPS, landmark, OCR, scene, device signal coverage)
- Confidence assessment (average, min, max, level)
- Location list and investigative recommendations
- **Export as PDF or JSON**

### Frontend Dashboard
- Dark intelligence-themed UI with Tailwind CSS 4
- **Interactive satellite map** (Esri World Imagery) with layer switching (Satellite/Street/Dark)
- Numbered waypoint markers with popup details
- **Location Intelligence panel** — GPS coordinates, estimated address, timezone/region, camera info, landmark detection, scene type, OCR text, AI predictions, detection summary
- **Metadata panel** — camera make/model, timestamps, dimensions, Tika status, lens info, ISO, exposure
- **Multi-image selector** — clickable cards with GPS/AI badges for batch uploads
- Confidence gauge, signal radar chart, evidence matrix
- Timeline slider for multi-image sessions
- Framer Motion animations throughout

### File Format Support
- JPEG, PNG, TIFF, WebP, BMP (standard image formats)
- HEIC/HEIF (iPhone photos) — via Pillow + Tika
- RAW formats (via Apache Tika)
- PDF, DOCX, and 1000+ other formats (metadata extraction via Tika)

---

## Project Structure

```
Tracepic/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── router.py                # Central API router
│   │   │   └── routes/
│   │   │       ├── upload.py             # Single + batch image upload
│   │   │       ├── analysis.py           # Full analysis pipeline trigger
│   │   │       ├── movement.py           # Movement timeline reconstruction
│   │   │       └── report.py             # Report generation + PDF/JSON export
│   │   ├── core/
│   │   │   ├── agent/
│   │   │   │   ├── geospatial_agent.py   # Main intelligence agent (dual-path)
│   │   │   │   ├── decision_engine.py    # Module selection rules
│   │   │   │   └── confidence_engine.py  # Weighted confidence scoring
│   │   │   ├── metadata/
│   │   │   │   ├── exif_extractor.py     # Pillow + exifread EXIF (GPS, camera, timezone)
│   │   │   │   └── tika_extractor.py     # Apache Tika deep metadata (1000+ formats)
│   │   │   ├── vision/
│   │   │   │   ├── landmark_detector.py  # ResNet50 landmark/place detection (offline)
│   │   │   │   ├── ocr_engine.py         # EasyOCR text recognition
│   │   │   │   └── scene_classifier.py   # OpenCV/Pillow scene classification
│   │   │   ├── geospatial/
│   │   │   │   ├── geocoder.py           # Nominatim reverse geocoding
│   │   │   │   └── location_fusion.py    # Multi-signal location fusion
│   │   │   └── reporting/
│   │   │       └── summary_generator.py  # Intelligence report generator
│   │   ├── models/
│   │   │   ├── image.py                  # SQLAlchemy Image model
│   │   │   └── movement_schema.py        # Pydantic movement schemas
│   │   ├── services/
│   │   │   ├── analysis_service.py       # Analysis orchestrator
│   │   │   ├── image_service.py          # Image CRUD operations
│   │   │   └── movement_service.py       # Movement reconstruction logic
│   │   ├── utils/
│   │   │   └── logger.py                 # Structured logging
│   │   ├── config.py                     # Pydantic settings from .env
│   │   ├── dependencies.py               # DB engine, session factory, init_db
│   │   └── main.py                       # FastAPI app factory + NumpySafe JSON
│   ├── uploads/                          # Uploaded files (auto-created)
│   ├── .env                              # Environment variables
│   └── requirements.txt                  # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx             # Main hub: upload, map, multi-image nav, analysis
│   │   │   ├── Movement.jsx              # Movement reconstruction page
│   │   │   ├── Reports.jsx               # Report viewer + export (JSON/PDF)
│   │   │   └── MapPage.jsx               # Full-screen interactive map
│   │   ├── components/
│   │   │   ├── map/
│   │   │   │   └── MapView.jsx           # Leaflet.js map (satellite/street/dark layers)
│   │   │   ├── upload/
│   │   │   │   └── ImageUploader.jsx     # Drag-and-drop file uploader
│   │   │   ├── dashboard/
│   │   │   │   ├── LocationDetails.jsx   # GPS, address, timezone, landmarks, AI predictions
│   │   │   │   ├── MetadataPanel.jsx     # Camera, timestamps, dimensions, Tika info
│   │   │   │   ├── IntelligenceSummary.jsx
│   │   │   │   ├── ConfidenceGauge.jsx   # Animated confidence meter
│   │   │   │   ├── RadarChart.jsx        # Signal strength radar
│   │   │   │   ├── EvidenceMatrix.jsx    # Signal evidence grid
│   │   │   │   └── TimelineSlider.jsx    # Multi-image timeline
│   │   │   └── layout/
│   │   │       ├── Sidebar.jsx           # Navigation sidebar
│   │   │       └── TopBar.jsx            # Top bar with status
│   │   ├── api/
│   │   │   └── client.js                 # API client helpers
│   │   └── App.jsx                       # Root component & routing
│   ├── package.json
│   ├── vite.config.js                    # Vite config with /api proxy to :8000
│   └── tailwind.config.js
├── JURY_PRESENTATION.md                  # Detailed jury presentation document
└── README.md
```

---

## Environment Variables

Create `backend/.env`:

```env
# PostgreSQL connection string (required)
DATABASE_URL=postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/geotrace

# Apache Tika server endpoint (default: http://localhost:9998)
TIKA_SERVER_ENDPOINT=http://localhost:9998

# App settings
APP_NAME=GeoTrace Intelligence
APP_ENV=development
UPLOAD_DIR=uploads
API_PREFIX=/api
```

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL async connection string | Yes |
| `TIKA_SERVER_ENDPOINT` | Apache Tika Docker URL | Yes (for deep metadata) |
| `APP_NAME` | Application display name | No (default: GeoTrace Intelligence) |
| `APP_ENV` | Environment (development/production) | No |
| `UPLOAD_DIR` | Directory for uploaded files | No (default: uploads) |

> **No API keys needed.** All AI models (ResNet50, EasyOCR, OpenCV) run locally and offline.

---

## How It Works

1. **Upload** — User uploads one or multiple images via drag-and-drop
2. **Extract** — System extracts EXIF metadata (Pillow), deep metadata (Tika), camera info, timestamps, timezone
3. **Decide** — Geospatial Agent checks if GPS exists:
   - **Yes:** Reverse geocodes to address with 95% confidence
   - **No:** Activates AI fallback (landmark + OCR + scene + timezone)
4. **Fuse** — Location Fusion merges all signals with weighted confidence
5. **Display** — Dashboard shows map, location details, metadata, confidence gauge, radar chart
6. **Navigate** — For batch uploads, multi-image selector lets user switch between results
7. **Report** — Generate exportable JSON/PDF intelligence reports

---

## License

MIT
