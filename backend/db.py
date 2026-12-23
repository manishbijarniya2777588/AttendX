"""MongoDB connection module. Provides a single AsyncIOMotorDatabase instance."""
import os
from motor.motor_asyncio import AsyncIOMotorClient

_client: AsyncIOMotorClient | None = None
_db = None


def get_db():
    """Return the singleton Motor database."""
    global _client, _db
    if _db is None:
        mongo_url = os.environ.get("MONGO_URL")
        if not mongo_url:
            raise RuntimeError("MONGO_URL environment variable is not set")
        _client = AsyncIOMotorClient(mongo_url)
        db_name = os.environ.get("DB_NAME")
        _db = _client[db_name] if db_name else _client.get_default_database(default="attendance_db")
    return _db


def close_db():
    global _client, _db
    if _client is not None:
        _client.close()
        _client = None
        _db = None
