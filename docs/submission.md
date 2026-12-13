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

- Claude Code, with the Compound Engineering plugin, for planning, code, tests, review and
  the hosting setup.
- The Impeccable plugin for Claude Code, for a design audit of the finished front end.
- Perplexity, for early research on the idea and the visibility criteria.

No AI model runs inside the app. Every verdict comes from calculation.

## Demo outline

Three of the four slides in [`slides/`](slides/) open and close the video, and everything
between them is the live site. Slide 2 shows the app in three screenshots. It is for anyone
reading the deck without the demo, so skip it when recording.

| Time | Show | Say |
|---|---|---|
| 0:00 | Slide 1, the problem | Why forwarded crescent photos cause confusion, and who has to judge them |
| 0:25 | The Kazakhstan sample | A real crescent so thin that the photographer says only the camera caught it. They put the moon 2°40′ up; the app works out 2.5°, so the claim holds |
| 1:05 | The Finland sample | The same check on a date we made up, before the new moon. It is caught, and the diagram shows the moon below the horizon |
| 1:45 | Upload the London photo, `img/rajab-2026-sighting-ex.jpg` | It came from Facebook, which strips the time and place, so the ones in the file are our estimates. Confirm them and read the verdict: consistent, grade A |
| 2:45 | The forwarded photo sample | With the location removed it says so, and does not guess |
| 3:05 | The line under the verdict, and the three statements at the foot of the page | What it does not do: rule on the month, or detect edited photos |
| 3:15 | Slide 3, why you can trust the answer | Every verdict is a calculation, checked against the US Naval Observatory and Yallop's criterion. No AI model inside |
| 3:35 | Slide 4, the larger idea | The shared record this could become, and that it is not built yet. Name the photographer of the London photo |

## Points the video must land

Tick each one off after a take. The judges score four things plus the Moonshot question,
so the points are grouped that way.

**Moonshot: "Does one hard part really work, and is the idea worth chasing?"**

- [ ] Say the hard part in one sentence: a correct check of one claim that you can follow.
> *"The hard part is the astronomy: was this crescent physically possible at that time and place?"*
- [ ] Say that the sun and moon times are tested against the US Naval Observatory, and
      that visibility uses Yallop's published criterion.
- [ ] Say the larger idea: a shared record of checked sightings. Say plainly that it is
      not built yet.

**Useful**

- [ ] Open with the problem: forwarded crescent photos, and committees who have to sort
      through them quickly.
- [ ] Say who it is for: sighting committees, and anyone who receives one of these photos.
- [ ] Say that scholars still decide when the month begins. This gives them evidence.

**Works**

- [ ] Show all three answers on screen: consistent (Kazakhstan), impossible (Finland),
      inconclusive (the forwarded photo).
- [ ] Show a real upload from start to finish on the live link, with the address bar
      visible. The upload is the London photo in `img/rajab-2026-sighting-ex.jpg`.
- [ ] Show the app reading the time and place from the file, and you confirming them. Say
      that they are our estimates, because Facebook removed the photographer's own.
- [ ] On the Kazakhstan sample, point at the two numbers: the photographer put the moon
      2°40′ up, and the app works out 2.5°.

**Clear**

- [ ] Stay on one verdict screen long enough to read it: the answer, the reasons, the
      table of facts, the sky diagram.
- [ ] On the Finland sample, point at the moon below the horizon in the diagram.
- [ ] Say that the Finland claim is one we made up, and that the photographer did not
      make it. The screen says so too.

**Creative**

- [ ] Say that many sites forecast where the crescent can be seen, and that this checks a
      photo someone has already sent. We found no other tool that does this, from a quick
      search.
- [ ] Say that no AI model runs inside the app. Every verdict is a calculation, so the
      same claim always gets the same answer.

**Honest limits, said out loud**

- [ ] It cannot tell whether a photo was edited.
- [ ] It does not look for the moon in the picture. It checks the claimed time and place.
- [ ] When it cannot tell, it says inconclusive and does not guess.
- [ ] It keeps nothing: no photo, place or time is stored after it answers.
- [ ] Point at the line under every verdict: "This checks the sky, not the photo. It is
      evidence, not a ruling."

**Before recording**

- Open the live link once a minute or so beforehand, so the first screen loads at once.
- Record at a window size where a verdict screen needs little scrolling.
- Keep it under 4 minutes. If a take runs long, cut the walk back to the landing screen
  and say the closing line over the three statements.
- Try one place search in your own browser first. The lookup service has failed to answer
  at times. If it does, the app says so after eight seconds; type coordinates instead.
- Choose dark or light mode before you start and stay in it.
- The video is the one thing that can be redone after a mistake. The live link cannot
  change after the deadline, and every merge to `main` now deploys, so merge nothing once
  the submission is in.

## Photo credits

The sample photos are from Wikimedia Commons under CC BY-SA 4.0. Each sample's verdict
screen names the photographer and links to the original.

The photo uploaded in the video is by Abdulmukith Ahmed, who
[posted it on Facebook](https://www.facebook.com/story.php?story_fbid=10176834259135195&id=740850194)
on 11 December 2026. Facebook removes a photo's time and place, so the ones checked in the
video are our estimates: 17:02 GMT, in London EC1. The copy in
[`img/rajab-2026-sighting-ex.jpg`](../img/rajab-2026-sighting-ex.jpg) carries those estimates
inside the file. For that claim the app answers consistent, Yallop grade A (q = 1.101).
