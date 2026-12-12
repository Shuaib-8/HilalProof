"""Writes the API's OpenAPI document to a file, for generating the front end's types.

Usage: python -m hilalproof.export_openapi <output-path>
"""

import json
import sys
from pathlib import Path

from hilalproof.main import app


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    output = Path(sys.argv[1])
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(app.openapi(), indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
