"""Application entry point."""

import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, status
from fastapi.responses import FileResponse

from hilalproof.api.routes import router
from hilalproof.uploads import UploadLimitMiddleware, keep_uploads_in_memory

# Set in the container image to the built front end. Unset in development, where the
# front end's own dev server proxies API calls here.
STATIC_DIR_VARIABLE = "HILALPROOF_STATIC_DIR"


def _static_dir_from_environment() -> Path | None:
    configured = os.environ.get(STATIC_DIR_VARIABLE)
    return Path(configured) if configured else None


def _serve_site(app: FastAPI, static_dir: Path) -> None:
    root = static_dir.resolve()
    index = root / "index.html"

    @app.get("/{path:path}", include_in_schema=False)
    async def site(path: str) -> FileResponse:
        if path == "api" or path.startswith("api/"):
            raise HTTPException(status.HTTP_404_NOT_FOUND)
        # A null byte cannot be part of any file name, and resolving one raises.
        requested = (root / path.replace("\0", "")).resolve()
        if requested.is_file() and requested.is_relative_to(root):
            return FileResponse(requested)
        return FileResponse(index)


def create_app(static_dir: Path | None = None) -> FastAPI:
    keep_uploads_in_memory()
    app = FastAPI(
        title="Hilal Proof",
        summary="Checks whether a claimed crescent sighting was astronomically possible.",
        version="0.1.0",
    )
    app.add_middleware(UploadLimitMiddleware)
    app.include_router(router)
    if static_dir is not None and (static_dir / "index.html").is_file():
        _serve_site(app, static_dir)
    return app


app = create_app(_static_dir_from_environment())
