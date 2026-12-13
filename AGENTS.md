# Hilal Proof

A web app that checks whether a claimed crescent-moon sighting was astronomically
possible at its stated time and place.

## Layout

- `backend/` — Python 3.12, FastAPI. Owns all astronomy, photo-metadata reading and the
  verdict. Serves the built front end in production.
- `frontend/` — TypeScript, React, Vite, Tailwind. Displays what the API returns and
  computes no astronomy.
- `docs/plans/` — the plan the first version was built from. A record, not kept up to date.
- `docs/solutions/` — lessons from problems already solved here, one file each. Search it
  before debugging, or before changing how the app is checked or deployed.

## Commands

Backend, from `backend/`:

- `uv run pytest`
- `uv run ruff check` and `uv run ruff format --check`
- `uv run pyrefly check`
- `uv run uvicorn hilalproof.main:app --reload --port 8000`

Front end, from `frontend/`:

- `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`
- `npm run dev` (proxies `/api` to port 8000)

## Project rules

- `frontend/src/api/schema.d.ts` is generated from the API's OpenAPI document. Never edit
  it by hand; change the Pydantic models in `backend/src/hilalproof/models.py` and
  regenerate.
- No code path writes an uploaded photo to disk. Uploads are read and checked in memory.
- The service keeps no sighting after it answers. Do not add storage or logging of photo
  contents, coordinates or times.
- User-facing text is plain and specific. The app presents evidence, not rulings, and
  never claims to detect forged or edited photos.
- A merge to `main` is a release. Once the checks pass, the `deploy` job in
  `.github/workflows/ci.yml` deploys that commit to the live site. After a merge, confirm the
  job passed before calling a change live.
