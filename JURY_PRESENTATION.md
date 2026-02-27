# GeoTrace Intelligence — Jury Presentation Document

## Team Project: **Tracepic — Geospatial Intelligence from Images**

---

## 1. Problem Understanding

### The Problem

Every photograph carries hidden data — GPS coordinates, camera details, timestamps, timezone offsets — embedded as **EXIF/XMP metadata**. This metadata is a goldmine for:

- **Law enforcement** investigating crimes using suspect photographs
- **Journalists** verifying the origin of images shared on social media
- **Cybersecurity teams** tracing data leaks through embedded metadata
- **OSINT (Open Source Intelligence) analysts** reconstructing movement patterns
- **Missing person investigations** tracking last-known locations

However, **three critical challenges** make this difficult in practice:

| Challenge | Detail |
|-----------|--------|
| **Metadata stripping** | Social media platforms (WhatsApp, Instagram, Twitter) strip GPS and EXIF data from shared/downloaded images, making direct extraction impossible |
| **Scattered tools** | Investigators currently use 5-10 separate tools (ExifTool, Google Maps, OSINT frameworks) — there is no single unified platform |
| **No fallback for stripped images** | When GPS is removed, existing tools provide zero location intelligence — the image becomes a dead end |

### Why This Matters

- **2.5 billion+ smartphone photos** are taken daily worldwide, each potentially containing geolocation evidence
- Over **87% of images shared on messaging apps** have their metadata stripped before delivery
- Law enforcement agencies report that **digital image evidence** is involved in over **60% of cybercrime cases**
- Currently, when metadata is stripped, the investigative trail goes completely cold — there is no automated way to still infer location

### Our Understanding

We recognized that the problem is not just "extracting GPS from photos" — that's trivial when GPS exists. The **real problem** is: _How do you determine where a photo was taken when all metadata has been stripped?_ This requires an **AI-powered, multi-signal intelligence approach** that goes beyond simple metadata reading.

---

## 2. Solution Clarity

### What We Built

**GeoTrace Intelligence** is a full-stack geospatial intelligence platform that extracts location data from images using a **dual-path agent architecture**:

```
                        ┌─────────────────────┐
                        │    Image Upload      │
                        │  (Single or Batch)   │
                        └──────────┬──────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │   Metadata Extraction Layer   │
                    │  EXIF (Pillow) + Apache Tika  │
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
                    ┌─────────▼───┐ ┌───▼──────────────┐
                    │  PATH A:    │ │  PATH B:          │
                    │  Direct GPS │ │  AI Fallback      │
                    │  Geocoding  │ │  Inference Engine  │
                    │  (95% conf) │ │                    │
                    └─────────────┘ │  ┌──────────────┐ │
                                    │  │ Landmark Det. │ │
                                    │  │ (ResNet50)    │ │
                                    │  ├──────────────┤ │
                                    │  │ OCR Engine    │ │
                                    │  │ (EasyOCR)     │ │
                                    │  ├──────────────┤ │
                                    │  │ Scene Classif.│ │
                                    │  │ (OpenCV)      │ │
                                    │  ├──────────────┤ │
                                    │  │ Timezone →    │ │
                                    │  │ Region Map    │ │
                                    │  └──────────────┘ │
                                    └────────┬─────────┘
                                             │
                                   ┌─────────▼─────────┐
                                   │   Location Fusion  │
                                   │ (Weighted Signals)  │
                                   └─────────┬─────────┘
                                             │
                                   ┌─────────▼─────────┐
                                   │  Confidence Engine  │
                                   │  (Explainable Score)│
                                   └─────────┬─────────┘
                                             │
                              ┌──────────────▼──────────────┐
                              │    Interactive Dashboard     │
                              │  Map + Location + Reports    │
                              └─────────────────────────────┘
```

### Technical Architecture

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend API** | Python 3.12, FastAPI, Uvicorn | RESTful API with async request handling |
| **Database** | PostgreSQL + SQLAlchemy (async) | Persistent storage for images, sessions, analysis results |
| **Metadata Engine** | Pillow EXIF + Apache Tika (Docker) | Dual-extraction: Pillow handles JPEG/HEIC/WebP, Tika handles 1000+ file formats including XMP, IPTC, Dublin Core |
| **AI Vision** | ResNet50 (PyTorch), EasyOCR, OpenCV | Landmark detection (50+ class mappings), text recognition, scene classification — all running **locally, offline** |
| **Geospatial** | Geopy, Nominatim, Haversine | Reverse geocoding, distance calculation, movement reconstruction |
| **Agent System** | Custom rule-based agent | Decision engine selects which AI modules to activate based on available signals |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4 | Modern SPA with responsive dark-themed UI |
| **Mapping** | Leaflet.js + react-leaflet | Interactive satellite/street maps with numbered waypoints and movement paths |
| **Visualization** | Recharts, Framer Motion | Radar charts, confidence gauges, animated transitions |

### The Agent System (Core Innovation)

The **Geospatial Agent** is the brain of our system. It's not a simple "extract and display" tool — it's an intelligent pipeline that **makes decisions**:

```
GeospatialAgent
├── DecisionEngine        → Decides WHICH modules to run
├── ExifExtractor          → Extracts GPS, camera, timestamps
├── TikaExtractor          → Deep metadata (1000+ formats)
├── LandmarkDetector       → ResNet50 (1000 ImageNet classes → 50+ landmark mappings)
├── OCREngine              → EasyOCR text extraction
├── SceneClassifier        → OpenCV/Pillow scene analysis
├── LocationFusion         → Merges all signals with weighted confidence
└── ConfidenceEngine       → Explainable scoring (high/medium/low)
```

**How the Confidence Engine Works:**

| Signal Source | Weight | Example |
|--------------|--------|---------|
| GPS (EXIF) | 0.95 | Direct coordinates from photo metadata |
| Landmark Detection | 0.70 | ResNet50 identifies "church" → European/historic region |
| OCR Text | 0.50 | Sign text reads "Mumbai Airport" → India |
| Scene Classification | 0.30 | Scene classified as "beach/coastal" |
| Timezone / Device | 0.10–0.35 | Timezone +05:30 → India (IST) |

Final confidence = **weighted average** of all active signals. The system explains exactly which signals contributed and how much.

### Key Features

| Feature | Description |
|---------|-------------|
| **Single & Batch Upload** | Upload 1 or up to 50 images at once |
| **GPS Extraction** | Extracts coordinates from EXIF, XMP, Tika metadata |
| **AI Location Inference** | When GPS is stripped, uses vision AI to estimate location |
| **Timezone → Region Mapping** | Maps 22+ timezone offsets to geographic regions |
| **Landmark Detection** | ResNet50 identifies 50+ landmark categories with geographic context |
| **OCR Text Detection** | Reads text on signs, documents, billboards for location clues |
| **Scene Classification** | Classifies scenes (forest, urban, beach, mountain, etc.) |
| **Movement Reconstruction** | Multi-image batch analysis reconstructs a subject's travel path |
| **Interactive Map** | Satellite/street view with numbered waypoints and movement polylines |
| **Multi-Image Navigator** | Switch between individual image results in batch uploads |
| **Confidence Scoring** | Explainable confidence with per-signal breakdown |
| **Intelligence Reports** | Exportable JSON/PDF reports with executive summary |
| **HEIC Support** | Handles iPhone HEIC photos alongside JPEG, PNG, TIFF, WebP |
| **Apache Tika Integration** | Extracts metadata from 1000+ file formats via Docker |

### API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/upload/single` | POST | Upload single image |
| `/api/upload/batch` | POST | Upload multiple images (creates session) |
| `/api/analyze/{image_id}` | POST | Run full analysis pipeline |
| `/api/movement/{session_id}` | GET | Get movement timeline for batch |
| `/api/report/{session_id}/json` | GET | Export JSON intelligence report |
| `/api/report/{session_id}/pdf` | GET | Generate PDF report |

### Frontend Pages

| Page | Purpose |
|------|---------|
| **Dashboard** | Main analysis hub — upload, map, location details, metadata, charts |
| **Movement** | Movement reconstruction timeline and path visualization |
| **Reports** | Full intelligence reports with evidence matrix |
| **Map** | Dedicated full-screen interactive map view |

---

## 3. Uniqueness & Creative Execution

### What Makes This Project Unique

#### 1. Dual-Path Agent Architecture (Not Found in Existing Tools)

Most image metadata tools (ExifTool, Jeffrey's EXIF Viewer, etc.) **stop when GPS is missing**. Our system doesn't. It activates an **AI fallback inference pipeline** that combines four independent signals to estimate location even from completely stripped images. This agent-based approach — where a decision engine selects which modules to run — is unique among student/hackathon projects.

#### 2. Multi-Signal Location Fusion

We don't rely on a single AI model. We **fuse** four different types of signals:
- **Visual landmarks** (what the AI sees in the image)
- **Text recognition** (what text appears — signs, documents)
- **Scene context** (forest? beach? city?)
- **Timezone inference** (what timezone the camera was set to)

Each signal is independently weighted by reliability, and the fusion engine combines them with explainable confidence scoring. This mimics how a real intelligence analyst would triangulate information.

#### 3. Timezone-to-Region Intelligence

A creative signal that most tools ignore: if a photo's metadata contains a timezone offset (e.g., `+05:30`), we map it to a likely geographic region (`India — IST`). Our system maps **22+ timezone offsets** to countries/regions. Even when GPS is stripped, the timezone often survives — and it narrows the search dramatically.

#### 4. Apache Tika for Universal File Support

While most image tools only handle JPEG/PNG, we integrated **Apache Tika** (running via Docker) which supports **1000+ file formats**. This means our system can extract metadata from PDFs, HEIC (iPhone), RAW camera files, documents, and even audio/video files. Tika also recovers GPS from XMP metadata when EXIF is empty.

#### 5. Movement Reconstruction from Batch Uploads

Upload multiple photos and the system **reconstructs a movement timeline** — plotting the subject's travel path on a map with timestamps, distances, estimated travel speeds, and transport modes. This is the kind of capability typically found only in professional OSINT platforms.

#### 6. Fully Offline AI (No Cloud API Dependency)

Our landmark detection uses **ResNet50 (PyTorch)** running entirely locally. No Google Cloud API key, no internet dependency, no per-query costs. The model maps 1000 ImageNet classes to 50+ geographic contexts. This makes the system deployable in air-gapped environments (important for law enforcement/military use).

#### 7. Explainable Confidence Scoring

Every result comes with a transparent confidence score. The user can see:
- Overall confidence percentage (e.g., 72% MEDIUM)
- Per-signal breakdown (Landmark: 0.65, Scene: 0.40, Timezone: 0.35)
- Which modules were activated and why
- A radar chart visualizing signal strengths

This explainability is critical for forensic/legal use where investigators need to justify their findings.

#### 8. Professional-Grade UI

The full React dashboard includes:
- **Satellite map** (Esri World Imagery) with layer switching
- **Numbered waypoint markers** with popup details
- **Movement polylines** connecting waypoints
- **Multi-image selector** for navigating batch results
- **Confidence gauge**, **radar chart**, and **evidence matrix**
- **Dark theme** designed for forensic/intelligence operations aesthetic
- **Framer Motion** animations throughout

### Comparison with Existing Tools

| Feature | ExifTool | Jeffrey's EXIF | Google Vision API | **GeoTrace (Ours)** |
|---------|----------|---------------|-------------------|---------------------|
| GPS Extraction | Yes | Yes | No | **Yes** |
| Works without GPS | No | No | Partial | **Yes (4 AI signals)** |
| Timezone Inference | No | No | No | **Yes (22+ zones)** |
| Landmark Detection | No | No | Yes (cloud) | **Yes (local, offline)** |
| OCR Text Detection | No | No | Yes (cloud) | **Yes (local)** |
| Scene Classification | No | No | Yes (cloud) | **Yes (local)** |
| Movement Reconstruction | No | No | No | **Yes** |
| Multi-Signal Fusion | No | No | No | **Yes** |
| Explainable Confidence | No | No | No | **Yes** |
| 1000+ File Formats | Yes | No | No | **Yes (Apache Tika)** |
| Interactive Map | No | No | No | **Yes (Leaflet.js)** |
| Intelligence Reports | No | No | No | **Yes (JSON/PDF)** |
| Batch Analysis | No | No | No | **Yes (up to 50)** |
| Cost | Free (CLI) | Free (web) | $1.50/1000 images | **Free (fully local)** |

### Technical Innovation Summary

1. **Agent-based architecture** with decision engine for intelligent module selection
2. **Multi-modal signal fusion** (vision + text + scene + timezone + device)
3. **Dual metadata extraction** (Pillow EXIF + Apache Tika for 1000+ formats)
4. **Offline deep learning** (ResNet50 + EasyOCR, no cloud dependency)
5. **Timezone geolocation** as a novel supplementary signal
6. **Movement reconstruction** from multi-image batch analysis
7. **Explainable AI** with per-signal confidence breakdown

---

## Project Stats

| Metric | Value |
|--------|-------|
| Total Files | 60+ |
| Backend (Python) | ~3,500 lines |
| Frontend (React) | ~3,000 lines |
| API Endpoints | 6 RESTful routes |
| AI Models | ResNet50, EasyOCR, OpenCV Scene Classifier |
| Timezone Mappings | 22+ |
| Landmark Mappings | 50+ ImageNet classes → geographic contexts |
| Object Geo-Hints | 18 object categories → region hints |
| File Format Support | 1000+ (via Apache Tika) |
| Database | PostgreSQL with async SQLAlchemy |
| Docker Services | Apache Tika (metadata), PostgreSQL (data) |

---

## How to Demo

1. **Upload a GPS-tagged photo** → Watch it extract exact coordinates, reverse geocode to full address, and plot on satellite map
2. **Upload a downloaded/shared image (no GPS)** → Watch the AI infer location from landmarks, scene, text, and timezone
3. **Upload multiple photos as batch** → Navigate between results, see each image's analysis, view movement path on map
4. **Show the confidence breakdown** → Explain how the radar chart and evidence matrix show which signals contributed
5. **Generate a report** → Export the intelligence report as JSON/PDF

---

*Built with Python, FastAPI, React, PyTorch, OpenCV, Apache Tika, PostgreSQL, and Leaflet.js*
