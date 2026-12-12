"""Application entry point."""

from fastapi import FastAPI

from hilalproof.api.routes import router


def create_app() -> FastAPI:
    app = FastAPI(
        title="Hilal Proof",
        summary="Checks whether a claimed crescent sighting was astronomically possible.",
        version="0.1.0",
    )
    app.include_router(router)
    return app


app = create_app()
