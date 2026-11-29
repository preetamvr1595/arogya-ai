import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.api import router
from app.core.config import settings
from app.db.database import Base, SessionLocal, engine
from app.db.seed import seed_demo

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed_demo(db)
    yield


app = FastAPI(title="Arogya Connect API", version="0.1.0", lifespan=lifespan)
origins = [o.strip() for o in settings.cors_origins.split(",")]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)

# Serve the built frontend if present (single-container demo).
_static = os.environ.get("STATIC_DIR", "")
if _static and os.path.isdir(_static):
    from fastapi.responses import FileResponse
    from fastapi.staticfiles import StaticFiles
    app.mount("/assets", StaticFiles(directory=os.path.join(_static, "assets")), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        """Serve real files, otherwise index.html so client-side routes (/talk, /doctor) survive refresh."""
        if path.startswith("api/"):
            from fastapi import HTTPException
            raise HTTPException(404, "Not found")
        full = os.path.realpath(os.path.join(_static, path))
        if path and full.startswith(os.path.realpath(_static) + os.sep) and os.path.isfile(full):
            return FileResponse(full)
        return FileResponse(os.path.join(_static, "index.html"))
