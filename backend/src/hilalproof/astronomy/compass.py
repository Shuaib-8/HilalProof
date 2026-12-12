"""Names for directions along the horizon."""

_COMPASS_POINTS = (
    "north",
    "north-northeast",
    "northeast",
    "east-northeast",
    "east",
    "east-southeast",
    "southeast",
    "south-southeast",
    "south",
    "south-southwest",
    "southwest",
    "west-southwest",
    "west",
    "west-northwest",
    "northwest",
    "north-northwest",
)


def compass_point(azimuth_deg: float) -> str:
    return _COMPASS_POINTS[round(azimuth_deg % 360 / 22.5) % 16]
