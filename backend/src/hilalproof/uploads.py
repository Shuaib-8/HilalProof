"""Keeps uploads small and in memory.

Starlette writes any uploaded file over one megabyte to a temporary file on disk, and
FastAPI parses the whole request body before a route runs. This service promises that a
photo is never written to disk, so both defaults are replaced here.
"""

from fastapi import HTTPException, status
from starlette.formparsers import MultiPartParser
from starlette.types import ASGIApp, Message, Receive, Scope, Send

MAX_UPLOAD_BYTES = 25 * 1024 * 1024
# Room for the form's text fields and multipart boundaries around a photo at the cap.
_REQUEST_ALLOWANCE_BYTES = 64 * 1024
_TOO_LARGE = "The photo is larger than 25 MB. Please upload a smaller copy."


def keep_uploads_in_memory() -> None:
    """Raise the size at which Starlette moves an upload to disk above the upload cap."""
    MultiPartParser.spool_max_size = MAX_UPLOAD_BYTES + _REQUEST_ALLOWANCE_BYTES


class UploadLimitMiddleware:
    """Rejects a request body over the cap, from its declared length or as it streams in."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app
        self.limit = MAX_UPLOAD_BYTES + _REQUEST_ALLOWANCE_BYTES

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        declared = dict(scope["headers"]).get(b"content-length")
        if declared is not None and declared.isdigit() and int(declared) > self.limit:
            await _send_too_large(send)
            return

        received = 0

        async def counting_receive() -> Message:
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > self.limit:
                    # Raised inside the route's form parsing, where FastAPI turns it into
                    # a response before any more of the body is read.
                    raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, _TOO_LARGE)
            return message

        await self.app(scope, counting_receive, send)


async def _send_too_large(send: Send) -> None:
    body = b'{"detail":"' + _TOO_LARGE.encode() + b'"}'
    await send(
        {
            "type": "http.response.start",
            "status": status.HTTP_413_CONTENT_TOO_LARGE,
            "headers": [
                (b"content-type", b"application/json"),
                (b"content-length", str(len(body)).encode()),
            ],
        }
    )
    await send({"type": "http.response.body", "body": body})
