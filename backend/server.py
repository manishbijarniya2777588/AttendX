"""FastAPI entrypoint for the Attendance Management SaaS."""
from dotenv import load_dotenv
from pathlib import Path
import os
import logging

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
import socketio

from db import get_db, close_db
from seed import startup as seed_startup
from sockets import sio

# Import sub-routers
from routes.auth import router as auth_router
from routes.users import router as users_router
from routes.subjects import router as subjects_router
from routes.attendance import router as attendance_router
from routes.medical import router as medical_router
from routes.timetable import router as timetable_router
from routes.alerts import router as alerts_router
from routes.holidays import router as holidays_router
from routes.extra_classes import router as extra_router
from routes.audit import router as audit_router


logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

fastapi_app = FastAPI(title="Attendance Management SaaS")

# /api umbrella router
api_router = APIRouter(prefix="/api")


@api_router.api_route("/health", methods=["GET", "HEAD"])
async def health():
    return {"status": "ok"}


api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(subjects_router)
api_router.include_router(attendance_router)
api_router.include_router(medical_router)
api_router.include_router(timetable_router)
api_router.include_router(alerts_router)
api_router.include_router(holidays_router)
api_router.include_router(extra_router)
api_router.include_router(audit_router)

fastapi_app.include_router(api_router)

# CORS
_raw_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "*").split(",") if o.strip()]
_cors_kwargs = {
    "allow_credentials": True,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}
if _raw_origins == ["*"]:
    _cors_kwargs["allow_origin_regex"] = "https?://.*"
else:
    _cors_kwargs["allow_origins"] = _raw_origins

fastapi_app.add_middleware(CORSMiddleware, **_cors_kwargs)


# Serve built React frontend (single-service production deployment)
FRONTEND_BUILD_DIR = (ROOT_DIR.parent / "frontend" / "build").resolve()
if (FRONTEND_BUILD_DIR / "index.html").is_file():
    _static_dir = FRONTEND_BUILD_DIR / "static"
    if _static_dir.is_dir():
        fastapi_app.mount("/static", StaticFiles(directory=str(_static_dir)), name="frontend-static")

    @fastapi_app.api_route("/{full_path:path}", methods=["GET", "HEAD"], include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not Found")
        if full_path:
            candidate = (FRONTEND_BUILD_DIR / full_path).resolve()
            if candidate.is_file() and candidate.is_relative_to(FRONTEND_BUILD_DIR):
                return FileResponse(candidate)
        return FileResponse(FRONTEND_BUILD_DIR / "index.html")
else:
    @fastapi_app.api_route("/", methods=["GET", "HEAD"], include_in_schema=False)
    async def root_status():
        return {"status": "ok"}


@fastapi_app.on_event("startup")
async def on_startup():
    try:
        await seed_startup()
        logger.info("Seed + indexes complete.")
    except Exception as e:
        logger.exception("Startup error: %s", e)


@fastapi_app.on_event("shutdown")
async def on_shutdown():
    close_db()


# Mount Socket.IO on top of the FastAPI app.
# The combined ASGI app is what supervisor / uvicorn will serve.
app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app, socketio_path="/api/socket.io")
