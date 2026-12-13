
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
3. **Our own place search, or a paid plan.** Open-Meteo's free service has been seen to
   accept a search and never answer. The app now gives up after eight seconds and asks for
   coordinates, but a visitor still cannot search by name while that lasts. It also has usage
   limits, and it receives the place names people type.
4. **Arabic, Urdu, Malay and Indonesian**, including right-to-left layout.
5. **Accessibility check with real screen readers.** Only automated tests and keyboard-friendly
   markup have been done so far.

## From the design audit

A design review of the live site on 13 December 2026 scored it 24 out of 40 on the ten
standard usability heuristics. Its summary: the content is specific to this product, and the
visual shell is a generic dark layout. Five quick fixes were made then. These remain, in
suggested order within each group.

**Getting around and passing the result on**

1. **The Back button and refresh.** The phone's Back button leaves the site, and a refresh
   loses the photo and everything typed. Give each screen a history entry.
2. **Copy or print a verdict.** A plain-text summary with the verdict, deciding reason, time,
   place and the "evidence, not a ruling" line. See "Share a verdict" above.
3. **Check another photo from the top of the verdict.** Today the only way on is "Start over"
   at the foot of a long page. Also accept a dropped or pasted photo on the landing screen.
4. **One meaning for the main button.** After a real verdict it is "Edit time or place", and
   after a sample it is "Check your own photo".

**Mistakes the form allows**

1. **"Use my location" on someone else's photo.** It fills in the viewer's own position and
   says nothing about that. It also leaves the time zone unchanged, so the time and place can
   disagree. Rename it, and set the zone from the coordinates.
2. **The date reads month-first in some browsers.** "02/07/2027" sits above a summary that
   says 7 February. Use separate date and time inputs without seconds.
3. **Time zone typed as "Europe/London".** Derive it from the place and show it in words, with
   a way to change it.
4. **"Start over" has no undo** and sits beside the main button.
5. **Coordinates.** A pair copied from a map cannot be pasted into one box, and the iPhone
   number pad has no minus sign.
6. **A photo with no time or place gets no guidance.** Say that messaging apps remove them and
   that the sender's stated time and place should be entered.
7. **Errors beside the field at fault**, not only in the summary panel, and tied to the input
   for screen readers.

**Words and numbers a lay reader will not follow**

1. **Explain the Yallop grade and q** where they appear, and "Lit fraction" and "Sun to moon".
2. **Moon age in days when it is long.** A claim before the new moon shows "688.4 hours".
3. **One way to write a zone and an angle.** "GMT+6" and "GMT+06", "4.4°" and "4.4 degrees"
   both appear.
4. **Reword "Consistent".** In green, with "The moon was where this sighting says it was", it
   can be read as "genuine". Consider "A crescent could have been seen at this time and place".

**Layout and look**

1. **Group the thirteen facts** under four headings, and keep each label beside its value on a
   phone.
2. **Make the sky diagram the centre of the verdict.** It is the one element no other product
   has. Crop it to the band around the horizon, add altitude marks, and give it more room.
3. **Fewer identical cards.** Every section is the same rounded bordered box, including the
   single upload button. Let the diagram's dusk colours and horizon line set the page's look.
4. **Sample verdicts lead with the credit panel.** Move the credit and licence below the facts.
5. **A photo with no diagram fills the page**, pushing the reason below the fold.
6. **Samples push the limits statements far down** the landing page on a phone.

**Smaller points**

- Show progress while uploading and while finding a location.
- Follow the device's light or dark setting by default.
- Describe the sample photos for screen readers.
- Show two equal reasons as equals, not as one lead and one bullet.
- Show the Open-Meteo note only when the search box is in use.
- Give the title a neutral colour and a hover state; it is amber like the warning labels.
- Name the light-mode colours by purpose. Today light mode redefines what the dark colour
  names mean.
- Check the contrast of placeholder text in dark mode. The review estimated 4.2 to 1, below
  the 4.5 minimum, and it was not measured.

## Tests and code

- Cover the messages shown on screen when place search or browser location fails. The time
  limit on place search has its own test; the messages do not.
- Find out why Render never receives this repository's commits. Deploys are started from CI
  as a workaround; `docs/solutions/integration-issues/` has the details and says when the
  workaround can go.
- Keep the browser check scripts in the repository. They live outside it today, and
  `docs/solutions/workflow-issues/` describes what they must do.
- Cover the limits of the self-reported check: five decimal places and whole seconds.
- Replace the true/false argument of `geocentric_altitude_deg` with separate sun and moon
  functions.

## Deliberately out of scope

These are decisions, not gaps.

- Ruling on when a month begins.
- Detecting forged or edited photos.
- Forecast maps of where the crescent will be visible.
