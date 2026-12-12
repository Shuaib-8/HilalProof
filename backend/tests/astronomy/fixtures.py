"""Published reference values the astronomy code is tested against.

Every value names the source it was read from, so a failing test can be checked
against the source rather than against this file.
"""

from datetime import UTC, datetime

from hilalproof.astronomy.ephemeris import Place

LONDON = Place(latitude=51.5072, longitude=-0.1276)
JAKARTA = Place(latitude=-6.2088, longitude=106.8456)
TROMSO = Place(latitude=69.6492, longitude=18.9553)

# US Naval Observatory, Astronomical Applications API, moon phases for the year.
# https://aa.usno.navy.mil/api/moon/phases/year?year=2026
NEW_MOON_DECEMBER_2026 = datetime(2026, 12, 9, 0, 52, tzinfo=UTC)
# https://aa.usno.navy.mil/api/moon/phases/year?year=2027
NEW_MOON_FEBRUARY_2027 = datetime(2027, 2, 6, 15, 56, tzinfo=UTC)

# US Naval Observatory, "Complete Sun and Moon Data for One Day", London, 7 February 2027.
# https://aa.usno.navy.mil/api/rstt/oneday?date=2027-02-07&coords=51.5072,-0.1276&tz=0
LONDON_SUNSET_7_FEB_2027 = datetime(2027, 2, 7, 17, 0, tzinfo=UTC)
LONDON_MOONSET_7_FEB_2027 = datetime(2027, 2, 7, 18, 6, tzinfo=UTC)

# Yallop grade boundaries, HM Nautical Almanac Office Technical Note 69 (1997), as
# reproduced by https://webspace.science.uu.nl/~gent0113/islam/islam_lunvis_method.htm
YALLOP_BOUNDARIES = {"A": 0.216, "B": -0.014, "C": -0.160, "D": -0.232, "E": -0.293}
