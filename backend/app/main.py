"""
GeoTrace Intelligence - FastAPI Application Entry Point

Initializes the FastAPI app, CORS middleware, and routes.
Serves as the single entry point for uvicorn.
"""

import json
import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
import os

from app.config import settings
from app.api.router import api_router
from app.utils.logger import logger


class NumpySafeEncoder(json.JSONEncoder):
    """JSON encoder that handles numpy types (float64, int64, bool_, etc.)."""
    def default(self, obj):
        if isinstance(obj, (np.integer,)):
            return int(obj)
        if isinstance(obj, (np.floating,)):
            return float(obj)
        if isinstance(obj, (np.bool_,)):
            return bool(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super().default(obj)


class NumpySafeJSONResponse(JSONResponse):
    """JSONResponse that safely serializes numpy types."""
    def render(self, content) -> bytes:
        return json.dumps(
            content,
            ensure_ascii=False,
            allow_nan=False,
            indent=None,
            separators=(",", ":"),
            cls=NumpySafeEncoder,
        ).encode("utf-8")


def create_app() -> FastAPI:
    """Factory function to create and configure the FastAPI application."""
    
    app = FastAPI(
        title=settings.APP_NAME,
        description="Geospatial Metadata & Movement Reconstruction System",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        default_response_class=NumpySafeJSONResponse,
    )

    # --- CORS Middleware (allow React dev server) ---
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # --- Ensure upload directory exists ---
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    # --- Mount static files for uploaded images ---
    app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

    # --- Include API routes ---
    app.include_router(api_router, prefix=settings.API_PREFIX)

    # --- Startup / Shutdown events ---
    @app.on_event("startup")
    async def startup_event():
        logger.info(f"🛰️  {settings.APP_NAME} starting up...")
        logger.info(f"📡 Environment: {settings.APP_ENV}")
        # Initialize database tables
        from app.dependencies import init_db
        await init_db()

    @app.on_event("shutdown")
    async def shutdown_event():
        logger.info("🛰️  GeoTrace Intelligence shutting down...")

    return app


# Create the app instance (uvicorn entry point)
app = create_app()


@app.get("/", tags=["Health"])
async def root():
    """Root health check endpoint."""
    return {
        "service": settings.APP_NAME,
        "status": "operational",
        "version": "1.0.0",
    }
