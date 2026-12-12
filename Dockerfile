# One image serves the whole app: the API under /api and the built front end at /.

FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.12 /uv /bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PYTHONUNBUFFERED=1

# Dependencies first, so editing the source does not reinstall them.
COPY backend/pyproject.toml backend/uv.lock backend/README.md ./
RUN uv sync --locked --no-dev --no-install-project
COPY backend/src ./src
RUN uv sync --locked --no-dev

COPY --from=web /web/dist ./static
ENV HILALPROOF_STATIC_DIR=/app/static \
    PORT=8000
# Hands a decoded photo's memory back to the system at once, not just to the process, so a
# few large photos in a row fit on a 512 MB host.
ENV MALLOC_MMAP_THRESHOLD_=1048576
EXPOSE 8000
USER nobody

# Managed hosts assign the port through PORT; the shell form lets it be read at start.
CMD ["sh", "-c", "exec /app/.venv/bin/uvicorn hilalproof.main:app --host 0.0.0.0 --port \"$PORT\""]
