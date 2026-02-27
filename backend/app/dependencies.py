"""
GeoTrace Intelligence - Dependency Injection & Database Setup

Provides database session factory and initialization.
"""

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

from app.config import settings


# --- Database Engine (PostgreSQL via asyncpg) ---
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    pool_size=10,
    max_overflow=20,
)

# --- Session Factory ---
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


# --- Base Model for SQLAlchemy ---
class Base(DeclarativeBase):
    pass


async def get_db():
    """Dependency: yields an async database session."""
    async with async_session() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    """Create all database tables on startup."""
    async with engine.begin() as conn:
        # Import all models so they register with Base.metadata
        from app.models import image_schema, location_schema, movement_schema
        await conn.run_sync(Base.metadata.create_all)
