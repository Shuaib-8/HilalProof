"""The built-in sample sightings.

To add one, put a photo in `data/` and an entry in `data/samples.json`. No code changes.
"""

from functools import cache
from pathlib import Path

from pydantic import TypeAdapter

from hilalproof.models import SampleDetails

_DATA = Path(__file__).parent / "data"


class CatalogueEntry(SampleDetails):
    photo: str

    @property
    def photo_path(self) -> Path:
        return _DATA / self.photo


@cache
def sample_catalogue() -> dict[str, CatalogueEntry]:
    entries = TypeAdapter(list[CatalogueEntry]).validate_json((_DATA / "samples.json").read_bytes())
    return {entry.id: entry for entry in entries}
