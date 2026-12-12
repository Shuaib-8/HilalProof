# BuildGood submission: Hilal Proof

Track: Moonshot

| Field | Answer |
|---|---|
| Live link | <https://hilalproof.onrender.com> |
| Demo video, 4 minutes or less | _to add once recorded_ |
| Code | <https://github.com/Shuaib-8/HilalProof> |

## Short note

Every Ramadan, people forward photos of the new crescent and ask whether the month has
begun. Some of those photos have the wrong date or place, and a few claim a moon that could
not have been in the sky at all. Sighting committees have to sort through them quickly.

Hilal Proof checks one photo at a time. It reads when and where the photo was taken, lets
you correct that, and works out where the moon was at that moment. It then answers
**consistent**, **impossible** or **inconclusive**, with the reasons and a diagram of the
sky.

The hard part is the astronomy, and it works. Sun and moon times are tested against the US
Naval Observatory, and crescent visibility uses Yallop's published criterion.

It is evidence for a committee, not a ruling, and it cannot tell whether a photo was edited.

The larger idea is a shared record of checked sightings: each claim with its time, place and
reasons, so communities can see what was reported and what was possible. That record is not
built yet.

## AI tools used

- Claude Code, with the Compound Engineering plugin, for planning, code, tests and review.
- Perplexity, for early research on the idea and the visibility criteria.

No AI model runs inside the app. Every verdict comes from calculation.

## Demo outline

| Time | Show | Say |
|---|---|---|
| 0:00 | The landing screen | Why forwarded crescent photos cause confusion, and who has to judge them |
| 0:30 | The Kazakhstan sample | A real crescent so thin that the photographer says only the camera caught it. They put the moon 2°40′ up; the app works out 2.5°, so the claim holds |
| 1:15 | The Finland sample | The same check on a date we made up, before the new moon. It is caught, and the diagram shows the moon below the horizon |
| 2:00 | Upload a photo of your own | The time and place come from the photo, you confirm them, and the verdict follows |
| 3:00 | The forwarded photo sample | With the location removed it says so, and does not guess |
| 3:25 | The three statements at the foot of the page | What it does not do: rule on the month, or detect edited photos |
| 3:40 | Back to the landing screen | The shared record this could become |

## Photo credits

The sample photos are from Wikimedia Commons under CC BY-SA 4.0. Each sample's verdict
screen names the photographer and links to the original.
