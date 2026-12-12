# Hilal Proof backend

FastAPI service that reads a photo's capture time and place and checks the claimed
crescent sighting against the moon's computed position.

```bash
uv sync
uv run uvicorn hilalproof.main:app --reload --port 8000
uv run pytest
```
