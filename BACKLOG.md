
# Backlog

Work that was left out of the buildathon version, and why each item is worth doing. Items
within a section are in suggested order. Nothing here is needed for the app to work today.

## The larger idea

The app checks one claim and forgets it. The bigger goal is a shared record that shows what
was reported each month and what was possible.

1. **Public log of checked sightings.** Each entry holds the claim's time, place, verdict and
   reasons. This ends the promise that nothing is stored, so it needs explicit consent, a
   choice to share only an approximate place, and a way to withdraw an entry.
2. **Committee view.** All claims for one evening together, so a committee can set aside the
   impossible ones first and see whether the rest agree.
3. **Moderation and accounts.** Needed once anyone can publish to the log.
4. **Share a verdict.** A link or image to send back to the group chat the photo came from.
   Useful without the log if the link itself carries the time and place.

## Stronger evidence

1. **Compare the photo with the sky.** Check that the photo shows a thin crescent, tilted and
   lit on the side the diagram predicts. This could be done with an AI vision model, which
   needs a provider and an API key. It must be shown as a hint beside the verdict and never
   decide it.
2. **Allow for the local horizon.** Hills and buildings hide a low moon. Elevation data for
   the place would show when a claim a few degrees up was blocked.
3. **Show the weather.** Historical cloud cover for the place and time would be useful context.
4. **Show a second criterion.** Odeh's criterion beside Yallop's, so a committee that uses
   either can see where they differ.

## Known limits to fix

1. **The repeated hour when clocks go back.** A photo taken in that hour can be checked an
   hour off and labelled self-reported. Ask the visitor which of the two times they mean.
2. **Location requests that arrive late.** If someone starts over while the browser is still
   finding their location, the answer could fill in the next photo's form. Not seen happening.
3. **Time-zone data in the container** comes from the base image. Adding the `tzdata` package
   would remove that dependency.

## Before wider use

1. **Rate limiting.** Uploads are capped and one photo is decoded at a time, so a visitor who
   sends many large photos makes everyone else wait.
2. **Error monitoring** that never records photos, places or times.
3. **Our own place search, or a paid plan.** Open-Meteo's free service has usage limits, and
   it receives the place names people type.
4. **Arabic, Urdu, Malay and Indonesian**, including right-to-left layout.
5. **Accessibility check with real screen readers.** Only automated tests and keyboard-friendly
   markup have been done so far.

## Tests and code

- Cover the failure messages of place search and browser location.
- Cover the limits of the self-reported check: five decimal places and whole seconds.
- Replace the true/false argument of `geocentric_altitude_deg` with separate sun and moon
  functions.

## Deliberately out of scope

These are decisions, not gaps.

- Ruling on when a month begins.
- Detecting forged or edited photos.
- Forecast maps of where the crescent will be visible.
