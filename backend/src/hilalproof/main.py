"""Application entry point."""

from fastapi import FastAPI

from hilalproof.api.routes import router
from hilalproof.uploads import UploadLimitMiddleware, keep_uploads_in_memory


def create_app() -> FastAPI:
    keep_uploads_in_memory()
    app = FastAPI(
        title="Hilal Proof",
        summary="Checks whether a claimed crescent sighting was astronomically possible.",
        version="0.1.0",
    )
    app.add_middleware(UploadLimitMiddleware)
    app.include_router(router)
    return app


app = create_app()
