---
title: Hilal Proof POC - Plan
type: feat
date: 2026-12-12
topic: hilal-proof-poc
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Hilal Proof POC - Plan

## Goal Capsule

- **Objective:** By Sunday 13 December 2026, 11:59 PM EST (Monday 14 December, 04:59 London), a BuildGood Moonshot-track judge can open a public link, submit or pick a crescent sighting, and see whether it was physically possible at that time and place, with reasons they can follow.
- **Means:** A Python service owns all astronomy and photo reading and serves a TypeScript front end that displays what it returns (KTD1).
- **Product authority:** Shuaib decides scope, wording of claims, hosting and every merge. Agents commit only when Shuaib invokes a shipping command, and never merge.
- **Execution profile:** Two pull requests. PR1 is the working core, to be merged and deployed on Saturday night. PR2 adds the sky diagram, samples and interface finish (KTD10).
- **Stop conditions:** Stop and report if a requirement would have to change to finish, or if U2's blocking astronomy tests cannot be made to pass. Those are the US Naval Observatory new-moon times, the almanac sunset and moonset, the grade boundaries and AE6.
- **Who finishes:** Shuaib merges both pull requests, chooses the host and deploys, photographs the crescent, records the demo video and submits.
- **Open blockers:** The GitHub repository `Shuaib-8/HilalProof` must exist, with `main` pushed, before a shipping run can open a pull request.

---

## Product Contract

### Summary

Hilal Proof is a public web app that checks a claimed crescent sighting. A person uploads a photo, confirms when and where it was taken, and gets one of three verdicts with plain reasons. Beside the photo, a sky diagram shows where the moon should have been relative to the sunset horizon. Three built-in sample sightings let a visitor try it without a photo of their own.

### Problem Frame

Each lunar month, sighting claims circulate as photos on messaging apps. Sighting committees and ordinary Muslims have forecast maps that say where a crescent could be seen, but nothing that checks one specific claim: this photo, at this time, from this place. Disputes about when a month begins therefore turn on trust in the person reporting.

The BuildGood Moonshot track asks "Does one hard part really work, and is the idea worth chasing?" The hard part here is a correct, explainable check of one claim. The larger idea is a global, auditable evidence record for sightings, in which scholars still decide when a month begins.

About 42 hours remained when this contract was written, and no code existed.

### Key Decisions

- **Build Hilal Proof.** (session-settled: user-approved — chosen over the Ramadan Open Study and the Unread Library: the astronomy is deterministic, so it can be tested against known answers.)
- **Scope is the core check plus the sky diagram.** (session-settled: user-directed — chosen over the full handoff scope and a verdict-only build: most to show without a half-working feature at the deadline.) Governs R1–R12, R16.
- **One checkout with `backend/` and `frontend/`, built by an unattended run that the user starts and merges.** (session-settled: user-directed — chosen over per-lane worktrees and over user-only commits: it fits a 2-core VPS and the time left.) Governs R19, R20.
- **Sample and demo photos are one first-hand photo plus openly licensed backups.** (session-settled: user-directed — chosen over public photos only: a first-hand sighting is the strongest demo, and backups cover cloud.) Governs R13, R14.
- **Hosting is chosen near the end.** (session-settled: user-directed — chosen over committing to this VPS now: the user will pick between the VPS, Fly.io, Render or similar.) Governs R18.
- **TypeScript front end, Python backend with uv and FastAPI.** The user set this stack. No conflict was found with the scope. It replaces the handoff's shared TypeScript types file with the service's own API contract.
- **"Impossible" is reserved for hard geometry.** A marginal sighting is "inconclusive", not "impossible", because cameras can capture crescents that visibility criteria rate as unlikely. Governs R5–R7.
- **Nothing is stored and nobody signs in.** It removes a storage lane and the submission's test-account requirement. Governs R15, R17.

### Requirements

**Submitting a sighting**

- R1. A visitor can upload one photo of a claimed crescent sighting.
- R2. The app reads the capture time and location from the photo's metadata when present.
- R3. The visitor can enter or correct the time and location by hand, including the time zone.
- R4. Before any verdict on an uploaded photo, the app shows the time and place it will check, and the visitor confirms them.

**Verdict**

- R5. The verdict is "impossible" when the claim contradicts hard geometry: the moon was below the horizon at that time and place, the time is before the new moon, or the crescent was too close to the sun to exist as a visible crescent.
- R6. The verdict is "consistent" when the geometry holds and an established visibility criterion rates a sighting as plausible.
- R7. The verdict is "inconclusive" when the time or place is missing or unconfirmed, or when the geometry holds but the visibility criterion rates a sighting as marginal.
- R8. Every verdict lists its reasons in plain language, with the computed facts behind them: moon altitude and direction, moon age, sunset and moonset times.
- R9. A verdict that rests on hand-entered time or place is labelled as self-reported.

**Sky diagram**

- R10. The verdict screen shows the uploaded photo beside a diagram of the western sky at the confirmed time.
- R11. The diagram shows the horizon, the sun's position, the moon's height and direction, and which side of the crescent should be lit.
- R12. The diagram draws only values the service returned.

**Samples**

- R13. The landing screen offers three one-click samples: one consistent, one impossible, one inconclusive.
- R14. Each sample uses a real photo and states its source, licence, time and place.

**Claims and trust**

- R15. The app keeps no photo and no sighting after the check, and says so on screen.
- R16. The app describes its output as evidence for sighting committees and states that it does not detect forged or edited photos.
- R17. The app has no sign-in.

**Delivery**

- R18. The app runs at a public HTTPS link and can be deployed to this VPS or to a managed host without code changes.
- R19. The astronomy is covered by automated tests against independently verified answers.
- R20. The repository's commit history shows the build happening across the build weekend.

### Key Flows

- F1. Check my own photo
  - **Trigger:** A visitor uploads a photo.
  - **Steps:** The app reads time and place from the photo. The visitor corrects or completes them and confirms. The app shows the verdict, its reasons and the sky diagram beside the photo.
  - **Covered by:** R1–R12, R15, R16
- F2. Try a sample
  - **Trigger:** A visitor picks one of the three samples on the landing screen.
  - **Steps:** The app loads the sample's photo, time and place, and goes straight to the verdict screen, which states them with the sample's provenance.
  - **Covered by:** R13, R14, R8, R10–R12
- F3. Photo without usable metadata
  - **Trigger:** The uploaded photo has no capture time or no location.
  - **Steps:** The app says what is missing and asks for it. If the visitor supplies it, the check runs and the verdict is labelled self-reported. If not, the verdict is "inconclusive".
  - **Covered by:** R3, R4, R7, R9

### Acceptance Examples

- AE1. **Covers R5.** Given a photo claimed for an evening in the three days before the new moon, when it is checked, then the verdict is "impossible" and the first reason names the new-moon time.
- AE2. **Covers R5.** Given a time and place where the moon had already set, when it is checked, then the verdict is "impossible" and the reasons give the moonset time.
- AE3. **Covers R6.** Given the first-hand photo taken this weekend with intact metadata, when it is checked, then the verdict is "consistent" and is not labelled self-reported.
- AE4. **Covers R7, R9.** Given a photo with no metadata and hand-entered time and place that pass the geometry, when it is checked, then the verdict follows R6 or R7 and carries the self-reported label.
- AE5. **Covers R7.** Given a photo with no location and a visitor who declines to enter one, when it is checked, then the verdict is "inconclusive" and the reason names the missing location.
- AE6. **Covers R19.** Given London and Jakarta on the evening of 7 February 2027, when the visibility criterion runs, then London rates as plausible and Jakarta does not, as independent published forecasts state.

### Success Criteria

- A first-time visitor reaches a verdict from the landing screen in under a minute without their own photo.
- A judge who does not know astronomy can say, after reading one verdict screen, why the app reached that verdict.
- The demo video runs four minutes or less and shows one consistent and one impossible case end to end.
- On-screen text and the submission note read as written by a person: plain, specific, no filler.
- The code and the live app do not change between the deadline and the winners' announcement.

### Scope Boundaries

**Deferred for later**

- AI image check for whether the photo shows a thin crescent lit on the correct side. Attempt it only if PR1 and PR2 are merged with time to spare; it needs an API key from the user.
- Public log of sightings.
- Moderation and accounts.
- The global evidence record that the Moonshot pitch describes.

**Outside this product's identity**

- Ruling on when a month begins.
- Forgery or edit detection.
- Forecast maps of where the crescent will be visible.

**Deferred to Follow-Up Work**

- Host-specific deployment (Caddy on the VPS, or Fly.io or Render configuration). The user chooses the host on Sunday; U7 delivers the host-neutral image.
- Adding the user's first-hand photo as the consistent sample. U9 makes this a data-only change.

**Considered and not built**

- Rate limiting on the public endpoints. The service stores nothing and each check is cheap; sustained abuse during judging would change this.
- Client-side metadata reading so the photo never leaves the device. It would weaken the self-reported label, which the server decides (KTD4).
- Git worktrees, Codex review, branch protection and `/ce-compound`. They cost more process than the weekend allows.

### Dependencies / Assumptions

- The user photographs the crescent on Saturday or Sunday evening; cloud may prevent it, so the public backups carry R13 alone if needed.
- BuildGood rules, read on 12 December 2026: a live public link, a demo video of four minutes or less, a short note, a code link, the AI tools used, and no changes after the deadline. A private repository is acceptable. Judges score Useful, Works, Clear, Creative and the track question, with no points for code or polish.
- Independent forecasts for 7 February 2027 agree that the crescent is visible from London and not from Jakarta, but only one blog publishes grade letters (London B, Jakarta E). U2 treats the direction as the test and the letters as an expectation to report on.
- The user registered for BuildGood before applications closed on 6 December.
- Schedule: PR1 merged on Saturday night; PR2 merged on Sunday; demo video recorded Sunday evening; freeze at about 22:00 London on Sunday. The first public deployment happens when the user picks a host, so running PR1's image on this VPS on Saturday night as a provisional link is the user's option, not a plan step.

### Outstanding Questions

**Deferred to Planning**

- Which host serves R18; the user decides near the end.
- Which provider would back the deferred AI image check.

### Sources / Research

- BuildGood site: `https://build.launchgood.com/`, `https://build.launchgood.com/tracks`, `https://build.launchgood.com/faq`, `https://build.launchgood.com/guide`.
- Astronomy Engine, Python edition: `https://github.com/cosinekitty/astronomy/blob/master/source/python/README.md`. PyPI `astronomy-engine` 2.1.19, MIT, self-contained.
- Yallop criterion: B. D. Yallop, "A Method for Predicting the First Sighting of the New Crescent Moon", HM Nautical Almanac Office Technical Note 69 (1997). The formula and grade thresholds were confirmed from three secondary sources that agree: `https://webspace.science.uu.nl/~gent0113/islam/islam_lunvis_method.htm`, `https://dubaiastronomy.com/crescent-watch/criteria/`, `https://www.moonsighting.live/methodology`. The note's own PDF could not be machine-read.
- New-moon times from the US Naval Observatory: 9 December 2026 00:52 UT and 6 February 2027 15:56 UT (`https://aa.usno.navy.mil/api/moon/phases/year?year=2026`, `https://aa.usno.navy.mil/api/moon/phases/year?year=2027`).
- Forecasts for 7 February 2027: `https://www.moonsighting.com/1448rmd.html`, `https://moonsighting.org.uk/moon/sighting-reports/report-1448-09.html`, `https://orbitalradar.com/moon-sighting`.
- Sample photo candidates on Wikimedia Commons with stated licence, time and place: `File:Ultra-thin_young_crescent_moon.jpg` (CC BY-SA 4.0, 25 March 2020 20:00:09 UTC+6, 49.31647 N 73.492303 E), `File:34_Hours_After_New_Moon.jpg` (CC BY-SA 4.0, 26 May 2009, Järvenpää, Finland, no time of day).
- Handoff candidates: `https://github.com/acamarata/moon-sighting/`, `https://www.moonsighting.live/blog/when-does-ramadan-start-2027`.
- Tooling installed for this build:
  - Backend: the `fastapi` skill and Context7 for current library documentation.
  - Interface: `impeccable` for design direction, `make-interfaces-feel-better` for finish.
  - Build and review: `/lfg`, or `/ce-work` per pull-request group with `/ce-code-review`.
  - Browser tests: `/ce-test-browser`.
  - Copy: `/ce-noslop`.

---

## Planning Contract

Product Contract preservation: changed: R20 and the product-authority line — the user chose an unattended shipping run, so commits are no longer the user's alone; merges still are. Clarified, no scope change: R4 applies to uploads, since F2 sends samples straight to a verdict; AE1 names the three-day window that KTD13 defines.

### Key Technical Decisions

- KTD1. **One deployable.** The FastAPI app serves the API under `/api` and the built front end as static files, packaged as one container image. (session-settled: user-approved — chosen over separate front-end and API hosts: one image runs unchanged on the VPS, Fly.io or Render.) Governs R18.
- KTD2. **Astronomy Engine for positions and events.** The `astronomy-engine` package computes sun and moon positions, sunset, moonset and new-moon time with no ephemeris download. Skyfield was rejected because it fetches a data file at first run, which complicates a host-neutral image.
- KTD3. **Yallop criterion, implemented in this repository.** The service computes Yallop's q value at the "best time" for that evening and place, which is sunset plus four ninths of the gap to moonset. It uses the geocentric altitude difference and the topocentric crescent width, with grade boundaries at +0.216, −0.014, −0.160, −0.232 and −0.293. Grades A–C map to plausible and D–F to marginal. Grade F is not treated as hard geometry, because a crescent well clear of the sun but low at sunset also grades F. (session-settled: user-approved — chosen over the Odeh criterion and over a third-party package: Yallop's grades are published with reference tables to test against.) Governs R5–R7.
- KTD4. **Two stateless calls; the server decides the self-reported label.** An inspect call returns what the photo's metadata says. The verdict call receives the photo again with the confirmed time and place, re-reads the metadata, and applies R9 when any confirmed value differs from what the inspect call returned for that photo. Nothing is written to disk. (session-settled: user-approved — chosen over reading metadata in the browser: the label cannot be set by the client.) Governs R2, R4, R9, R15.
- KTD5. **Capture time resolves to UTC in a fixed order.** The photo's own UTC offset, then the time zone of its coordinates, then its GPS time stamp, then the visitor's answer. The GPS stamp ranks below the coordinates because it records the last satellite fix, which can be minutes older than the shutter. Governs R2, R3.
- KTD6. **The API contract is the Pydantic models.** Front-end types are generated from the service's OpenAPI document and committed, so the two folders share one contract without a shared source file.
- KTD7. **Vite, React and Tailwind with npm; Vitest for front-end tests.** Three screens are held as one state machine with no router. (session-settled: user-approved — chosen over Jest and pnpm: Vitest shares Vite's configuration, and pnpm is not installed.)
- KTD8. **The sky diagram is inline SVG driven by a `sky` block in the verdict response.** The service returns sun and moon altitude and azimuth, the crescent's tilt and its lit fraction; the front end only projects them onto a west-facing panel. Governs R10–R12.
- KTD9. **Place search calls the Open-Meteo geocoding service from the browser.** It needs no key and returns coordinates with a time zone. Typed coordinates and browser geolocation are the fallbacks. (session-settled: user-approved — chosen over coordinates-only entry: a judge should be able to type a city.) Governs R3.
- KTD10. **Two pull requests.** (session-settled: user-directed — chosen over one pull request: the working core must be mergeable and deployable on Saturday night, before the rest is ready.) Governs R20.
- KTD12. **`AGENTS.md` is the single project instruction file, imported by `CLAUDE.md`.** Codex and Cursor read `AGENTS.md`; Claude Code reads `CLAUDE.md`, and the import works on every Claude Code version (`https://code.claude.com/docs/en/memory`). The file adds project rules only and does not repeat or override the user's global instructions.
- KTD11. **Uploads are capped at 25 MB and 50 megapixels and held in memory only.** A larger upload, or a small file that decodes to a huge image, could exhaust a small host before anyone noticed. The byte cap is enforced before the body is parsed, and the framework's default of spooling uploads over 1 MB to a temporary file is turned off. Governs R1, R15.
- KTD13. **The new-moon gate tests against the nearest new moon.** A claimed time in the three days before the next new moon is "before the new moon", and the first reason names that upcoming time. The window mirrors the three-day first-visibility window after a new moon. Governs R5.
- KTD14. **"Too close to the sun" is an elongation test.** It fires when the sun-moon separation at the claimed time is under 7 degrees, the Danjon limit. Governs R5.

### High-Level Technical Design

The check is two calls from the browser to one service. The browser keeps the photo for display; the service never stores it.

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant I as Intake
  participant E as Astronomy
  B->>A: inspect(photo)
  A->>I: read metadata
  I-->>A: time, place, what is missing, preview
  A-->>B: metadata report
  B->>B: visitor confirms or corrects
  B->>A: verdict(photo, confirmed time and place)
  A->>I: re-read metadata, compare
  A->>E: positions, events, Yallop grade
  E-->>A: facts
  A-->>B: verdict, reasons, facts, sky block
```

The verdict rule is a short chain of gates. Each exit produces the first reason shown.

```mermaid
flowchart TB
  S[Confirmed sighting] --> M{Time and place present?}
  M -->|no| INC1[Inconclusive: missing input]
  M -->|yes| N{Within three days before the next new moon?}
  N -->|yes| IMP1[Impossible: before new moon]
  N -->|no| H{Moon above horizon at that time?}
  H -->|no| IMP2[Impossible: moon had set or not risen]
  H -->|yes| D{Sun-moon separation under 7 degrees?}
  D -->|yes| IMP3[Impossible: too close to the sun]
  D -->|no| A{More than three days after the last new moon?}
  A -->|yes| CON[Consistent]
  A -->|no| Y{Yallop grade that evening}
  Y -->|D to F, or no best time| INC2[Inconclusive: marginal]
  Y -->|A to C| CON
```

The Yallop gate applies only in the three days after a new moon, because the criterion describes first visibility.

### Output Structure

```text
backend/
  pyproject.toml
  src/hilalproof/
    main.py
    api/routes.py
    models.py
    astronomy/ephemeris.py
    astronomy/visibility.py
    verdict.py
    intake/metadata.py
    samples/catalog.py
    samples/data/
  tests/
frontend/
  package.json
  src/
    api/schema.d.ts
    api/client.ts
    screens/
    components/
    lib/skyGeometry.ts
Dockerfile
.github/workflows/ci.yml
AGENTS.md
CLAUDE.md
README.md
```

### Risks & Dependencies

| Risk | Mitigation |
|---|---|
| The computed Yallop values disagree with the one blog that publishes them | U2 asserts the independently agreed direction and the USNO times; a disagreement with the blog's q values is reported to the user, not forced to pass |
| Phone photos arrive as HEIC, or with location stripped by the phone's share sheet | U4 reads HEIC; F3 covers stripped metadata as a normal path |
| The newest front-end toolchain versions do not yet work together | U1 takes the versions the Vite React TypeScript template installs and does not hand-pin newer ones |
| The type generator declares TypeScript 5 as its peer and the template installs TypeScript 7 | U5 runs the generator through `npx` with its own TypeScript 5, outside the front end's dependencies, and reports if its output fails type-checking |
| The documented public photo for the consistent sample grades as marginal | U9 computes each candidate's verdict before choosing it, and falls back to a documented two- or three-day-old crescent |
| The 2-core VPS runs short of memory during the image build | U7 builds the front end in its own stage and keeps the runtime stage to Python only |
| The geocoding service is unreachable during judging | KTD9's coordinate entry and geolocation fallbacks |
| The unattended run stalls on Sunday | PR1 is already merged and runnable; PR2 runs the submission notes before the interface finish, so a partial PR2 is still mergeable |

---

## Implementation Units

| U-ID | Title | Files touched | Depends on |
|---|---|---|---|
| U1 | Repository skeleton and tooling | `backend/pyproject.toml`, `frontend/package.json`, `.github/workflows/ci.yml`, `AGENTS.md` | — |
| U2 | Astronomy engine | `backend/src/hilalproof/astronomy/` | U1 |
| U3 | Verdict rules | `backend/src/hilalproof/verdict.py` | U2 |
| U4 | Photo metadata intake | `backend/src/hilalproof/intake/metadata.py` | U1 |
| U5 | API endpoints and contract | `backend/src/hilalproof/api/routes.py`, `backend/src/hilalproof/models.py`, `frontend/src/api/` | U3, U4 |
| U6 | Core web flow | `frontend/src/screens/`, `frontend/src/components/` | U5 |
| U7 | Container image and run notes | `Dockerfile`, `backend/src/hilalproof/main.py`, `README.md` | U6 |
| U8 | Sky diagram | `frontend/src/components/SkyDiagram.tsx`, `frontend/src/lib/skyGeometry.ts` | U7 |
| U9 | Sample sightings | `backend/src/hilalproof/samples/`, `frontend/src/screens/Landing.tsx` | U7 |
| U11 | Submission notes | `README.md`, `docs/submission.md` | U9 |
| U10 | Interface finish and copy | `frontend/src/` | U8, U9, U11 |

### PR1: Working core

Waits on: nothing.

### U1. Repository skeleton and tooling

- **Goal:** Both folders install, lint, type-check and run an empty test suite, locally and in CI.
- **Requirements:** R19, R20
- **Dependencies:** none
- **Files:** `backend/pyproject.toml`, `backend/src/hilalproof/__init__.py`, `backend/src/hilalproof/main.py`, `backend/tests/test_health.py`, `frontend/package.json`, `frontend/vite.config.ts`, `frontend/src/main.tsx`, `.github/workflows/ci.yml`, `.gitignore`, `AGENTS.md`, `CLAUDE.md`
- **Approach:**
  1. Create the backend as a uv project on Python 3.12 with FastAPI, ruff, pyrefly and pytest, and one health route under `/api`.
  2. Create the front end from the Vite React TypeScript template with Tailwind, Vitest and React Testing Library (KTD7), keeping the template's versions.
  3. Add a CI workflow that runs the Verification Contract's backend and front-end commands on every pull request.
  4. Write `AGENTS.md` as the one instruction file every coding tool shares, and a `CLAUDE.md` that contains only an `@AGENTS.md` import (KTD12).
  5. Keep `AGENTS.md` under about 40 lines and project-specific: the two folders and what each owns, the Verification Contract's commands, and the rules that are not in the user's global file. Those rules are that generated API types are never edited by hand, no upload is written to disk, and user-facing text passes `/ce-noslop`.
- **Execution note:** This is scaffolding; prove it with install and a passing health test, not unit coverage.
- **Test scenarios:**
  - The health route returns 200 with a fixed body.
  - Test expectation for the front end: none -- scaffold only; the template's smoke render is enough.
- **Verification:** The backend test, lint, format and type commands and the front-end test, lint, type and build commands pass on a clean checkout. The contract-drift, image and browser rows of the Verification Contract belong to U5, U7 and U10.

### U2. Astronomy engine

- **Goal:** Pure functions that return, for a UTC time and a place, the sun and moon positions, that evening's sunset and moonset, the new moons before and after, the sun-moon separation and the Yallop grade.
- **Requirements:** R5, R6, R7, R8, R19; AE6
- **Dependencies:** U1
- **Files:** `backend/src/hilalproof/astronomy/ephemeris.py`, `backend/src/hilalproof/astronomy/visibility.py`, `backend/tests/astronomy/test_ephemeris.py`, `backend/tests/astronomy/test_visibility.py`, `backend/tests/astronomy/fixtures.py`
- **Approach:**
  1. Wrap Astronomy Engine (KTD2) behind typed functions that take and return plain values, so nothing else imports the library.
  2. Compute topocentric positions with refraction, the moon's age from the preceding new moon, elongation and lit fraction.
  3. Implement Yallop's q value and grade bands (KTD3) from the technical note, evaluated at the best time between sunset and moonset.
  4. Return the crescent's tilt for the diagram (KTD8).
  5. Record each fixture's source next to its value.
- **Execution note:** Write the fixture tests first; the published tables are the specification.
- **Test scenarios:**
  - New-moon times match the US Naval Observatory to within one minute: 9 December 2026 00:52 UT and 6 February 2027 15:56 UT.
  - Sunset and moonset for London on a fixed date match a published almanac to within two minutes.
  - Each grade boundary maps to the correct letter on either side of its threshold (KTD3).
  - Covers AE6. On 7 February 2027, London grades A–C and Jakarta grades D–F.
  - On 6 February 2027, London and Jakarta both grade F or have no best time.
  - A time 12 hours before the 6 February 2027 new moon returns that new moon as the next one, with the previous one about 29 days earlier.
- **Non-blocking comparison:** Record computed q beside the blog's published values for 7 February 2027 (Jakarta −0.28, Casablanca +0.24, Mecca +0.07, Karachi −0.04) in the pull-request description. A difference is reported, not asserted and not tuned away.
  - An evening where the moon sets before the sun returns no best time and no grade.
  - A polar location where the sun does not set returns an explicit "no sunset" result, not an exception.
- **Verification:** All test scenarios pass, and every fixture names its source.

### U3. Verdict rules

- **Goal:** One pure function turns a confirmed sighting and the astronomy facts into a verdict, ordered reasons and the self-reported flag.
- **Requirements:** R5, R6, R7, R8, R9; AE1, AE2, AE4, AE5
- **Dependencies:** U2
- **Files:** `backend/src/hilalproof/verdict.py`, `backend/tests/test_verdict.py`
- **Approach:**
  1. Apply the gates in the order the High-Level Technical Design shows.
  2. Build each reason from a fixed sentence template plus the computed facts, so wording stays consistent and testable.
  3. Take the self-reported flag as an input; KTD4 decides it upstream.
- **Test scenarios:**
  - Covers AE1. An evening one day before the next new moon gives "impossible" with that new-moon time in the first reason (KTD13).
  - A daylight time 12 hours before the next new moon, with the moon above the horizon, gives "impossible: before new moon".
  - Covers AE2. A time after moonset gives "impossible" with the moonset time in the reasons.
  - A separation of 5 degrees gives "impossible" naming the separation (KTD14).
  - A grade F evening with a separation of 12 degrees gives "inconclusive".
  - A grade D evening gives "inconclusive" with a "marginal" reason.
  - A grade B evening gives "consistent".
  - A sighting five days after new moon with the moon up gives "consistent" without a Yallop reason.
  - Covers AE5. A missing place gives "inconclusive" naming the missing input, and no astronomy is computed.
  - Covers AE4. The self-reported flag passes through to the result unchanged for every verdict.
- **Verification:** Every exit of the decision flow has a test, and each verdict carries at least one reason.

### U4. Photo metadata intake

- **Goal:** Given image bytes, return the capture time in UTC, the coordinates, which of them are missing, and a small JPEG preview.
- **Requirements:** R1, R2, R15
- **Dependencies:** U1
- **Files:** `backend/src/hilalproof/intake/metadata.py`, `backend/tests/intake/test_metadata.py`, `backend/tests/intake/images/`
- **Approach:**
  1. Read EXIF from JPEG, PNG and HEIC in memory with Pillow and its HEIF plugin, refusing images over the pixel cap before decoding (KTD11).
  2. Resolve capture time by KTD5 and report which rung supplied it, using the `tzfpy` package for the coordinate rung.
  3. Produce a preview no wider than 1600 pixels, so the browser can show a HEIC upload.
  4. Generate the test images in the test setup, with known EXIF written into tiny synthetic pictures.
- **Test scenarios:**
  - A JPEG with offset time and GPS returns the exact UTC time and coordinates.
  - A JPEG with local time and GPS but no offset resolves the zone from the coordinates.
  - A JPEG with local time and no GPS reports the time as unresolved and the place as missing.
  - A PNG with no metadata reports both as missing.
  - A HEIC file with metadata returns the same values as its JPEG twin.
  - Southern and western coordinates keep their negative signs.
  - A JPEG with local time, GPS coordinates and a GPS time stamp ten minutes older takes its time from the coordinate zone, not the stamp.
  - A small file declaring 100 megapixels is refused without being decoded.
  - A file that is not an image returns a typed "unreadable" result.
- **Verification:** All scenarios pass, and no test or code path writes an uploaded file to disk.

### U5. API endpoints and contract

- **Goal:** The inspect and verdict calls exist, validate their input, and publish the contract the front end is generated from.
- **Requirements:** R1–R9, R15, R17; AE3, AE4
- **Dependencies:** U3, U4
- **Files:** `backend/src/hilalproof/models.py`, `backend/src/hilalproof/api/routes.py`, `backend/tests/api/test_inspect.py`, `backend/tests/api/test_verdict.py`, `frontend/src/api/schema.d.ts`, `frontend/src/api/client.ts`, `frontend/package.json`
- **Approach:**
  1. Define the request and response models once in `models.py` (KTD6), including the `sky` block (KTD8).
  2. Implement both calls as async routes on one router with response models, following the `fastapi` skill.
  3. In the verdict call, re-read the photo and set the self-reported flag by exact comparison with the values the inspect call returns, to the second and to five decimal places (KTD4).
  4. Enforce the upload caps and keep uploads off disk (KTD11): raise the multipart parser's spool threshold above the byte cap, and reject an oversize request from its declared length and its streamed byte count before the form is parsed.
  5. Accept a hand-entered time as a local time with a named zone, so R3's zone entry reaches the service unchanged.
  6. Add an npm script that regenerates `schema.d.ts` from the OpenAPI document, running the generator through `npx` with its own TypeScript 5, and a typed client built on the result.
- **Patterns to follow:** the `fastapi` skill's router, dependency and response-model conventions.
- **Test scenarios:**
  - Inspect with a metadata-rich JPEG returns time, place, source rungs and a preview.
  - Inspect with a 26 MB body is rejected with a clear error before the form is parsed.
  - A 5 MB upload is processed without a temporary file being created.
  - Verdict with a time 30 seconds off the photo's metadata is self-reported.
  - Covers AE3. Verdict with the same photo and unchanged values is not self-reported.
  - Covers AE4. Verdict with a metadata-free photo and typed values is self-reported.
  - Verdict with a photo whose time was edited by the visitor is self-reported.
  - Verdict with a latitude of 95 is rejected by validation.
  - Verdict with no photo and typed values succeeds and is self-reported.
  - The OpenAPI document contains both calls and the verdict response's `sky` block.
- **Verification:** Request tests pass, and regenerating `schema.d.ts` produces no diff.

### U6. Core web flow

- **Goal:** A visitor can upload a photo, confirm time and place, and read the verdict with its reasons and facts.
- **Requirements:** R1–R4, R8, R9, R15, R16, R17; F1, F3
- **Dependencies:** U5
- **Files:** `frontend/src/App.tsx`, `frontend/src/screens/Landing.tsx`, `frontend/src/screens/Confirm.tsx`, `frontend/src/screens/Verdict.tsx`, `frontend/src/components/PlaceSearch.tsx`, `frontend/src/components/ReasonList.tsx`, `frontend/src/lib/flow.ts`, `frontend/src/lib/flow.test.ts`
- **Approach:**
  1. Model the three screens as one reducer-driven state machine (KTD7).
  2. On the confirm screen, show what the photo said, mark what is missing, and offer place search with its fallbacks (KTD9).
  3. Give the confirm screen a local date-time input and a time-zone field that defaults to the chosen place's zone and can be edited. Under them, show the resulting UTC time and the local time at the place; that line is what the visitor confirms (R4).
  4. Lay out the verdict screen in one order at every width: the verdict word and self-reported label, then the photo with a slot beside it for U8's diagram, then reasons, then the facts table, then the R15 and R16 statements. Until U8 lands, the photo takes the full row.
  5. Offer two actions on the verdict screen: "Edit time or place", which returns to the confirm screen with the photo and values kept in the browser, and "Start over", which clears them.
  6. State R15 and R16 in plain sentences on the landing and verdict screens.
  7. Disable the submit button and show a short progress message while either call is running.
  8. Show a readable state for an unreadable file, a rejected upload, an unreachable service, a place search with no match or several matches, and a failed search or refused geolocation, which reveals the coordinate and zone fields.
- **Test scenarios:**
  - The flow reducer moves landing to confirm on a successful inspect, and to an error state on a failed one.
  - Confirming with a missing place and no entry still submits, and the verdict screen shows "inconclusive".
  - Editing the time on the confirm screen sends the edited value.
  - "Edit time or place" returns to confirm with the photo and values kept; "Start over" returns to landing with state cleared.
  - A second submit while a call is running is ignored.
- **Verification:** F1 and F3 work end to end in a browser against the running service, on a phone-width and a desktop-width viewport.

### U7. Container image and run notes

- **Goal:** One image serves the whole app on a single port, and the README says how to run it anywhere.
- **Requirements:** R18
- **Dependencies:** U6
- **Files:** `Dockerfile`, `.dockerignore`, `backend/src/hilalproof/main.py`, `backend/tests/test_static.py`, `README.md`
- **Approach:**
  1. Build the front end in a Node stage and copy its output into a Python runtime stage that installs the backend with uv (KTD1).
  2. Serve the built files from the FastAPI app, with unknown non-API paths falling back to the index page.
  3. Read the port from the environment, since managed hosts assign it.
  4. Document local run, image build and the one environment variable in the README, with a note to run the container under a restart-on-failure policy and to point a free uptime check at the health route until winners are announced.
- **Execution note:** Mostly packaging; prove it by building the image and loading the app from the running container.
- **Test scenarios:**
  - A request to `/` returns the index page when a build directory exists.
  - A request to an unknown `/api` path returns 404, not the index page.
- **Verification:** The built image starts, serves the landing screen and answers a verdict request on one port.

### PR2: Sky diagram, samples and finish

Waits on: PR1, merge order only. PR2 is a separate pull request because PR1 must reach production on Saturday night, before this group is ready.

### U8. Sky diagram

- **Goal:** The verdict screen shows the photo beside a diagram of the western sky built from the response's `sky` block.
- **Requirements:** R10, R11, R12
- **Dependencies:** U7
- **Files:** `frontend/src/components/SkyDiagram.tsx`, `frontend/src/lib/skyGeometry.ts`, `frontend/src/lib/skyGeometry.test.ts`, `frontend/src/screens/Verdict.tsx`
- **Approach:**
  1. Keep the projection from altitude and azimuth to panel coordinates in `skyGeometry.ts`, with no astronomy in it.
  2. Draw a panel spanning azimuth 180 to 360 degrees with west at the centre, always for the confirmed time: the horizon line, compass marks, the sun at its real altitude or below the line once set, the moon at its height and direction, and a crescent glyph tilted and lit as returned (KTD8).
  3. When the moon is below the horizon, draw it below the line, greyed, so an "impossible" verdict is visible at a glance.
  4. Clamp a sun or moon outside the panel's span to the nearest edge with a marker labelled with its real direction and height.
  5. Place the diagram in the slot U6's verdict layout reserves beside the photo.
  6. Give the diagram a text alternative that states the same facts.
- **Test scenarios:**
  - A moon at 10 degrees altitude and 250 degrees azimuth projects above the horizon line and left of due west.
  - A moon at minus 5 degrees projects below the horizon line.
  - A sun or moon azimuth of 90 degrees is clamped to the panel edge with a labelled off-panel marker.
  - A daytime sun at 20 degrees altitude projects above the horizon line.
  - The crescent's lit side faces the sun's side of the panel for a waxing evening crescent.
- **Verification:** For a consistent and an impossible case, the diagram agrees with the facts table when viewed in a browser.

### U9. Sample sightings

- **Goal:** Three one-click samples on the landing screen, each with a real photo and stated provenance.
- **Requirements:** R13, R14; F2
- **Dependencies:** U7
- **Files:** `backend/src/hilalproof/samples/catalog.py`, `backend/src/hilalproof/samples/data/samples.json`, `backend/src/hilalproof/samples/data/`, `backend/src/hilalproof/api/routes.py`, `backend/tests/api/test_samples.py`, `frontend/src/screens/Landing.tsx`, `frontend/src/api/schema.d.ts`
- **Approach:**
  1. Source openly licensed crescent photos whose pages document date, time and place, and record source URL, author and licence in `samples.json`.
  2. Add a call that lists samples with each one's image address and provenance, and let the verdict call accept a sample identifier in place of an upload.
  3. Show a sample's time, place, source, author and licence in a panel at the top of its verdict screen (F2).
  4. Compute each candidate photo's verdict before choosing it for a slot.
  5. Build the impossible sample from a real photo paired with a claimed time one day before a new moon, and label it on screen as a constructed claim.
  6. Build the inconclusive sample from a real photo presented without a location, as a messaging app would deliver it.
  7. Keep the catalogue data-only, so the user's first-hand photo is added by editing `samples.json` and dropping in one file.
- **Test scenarios:**
  - The list call returns three samples, one per verdict, each with source, licence, time and place fields filled.
  - Requesting a verdict for each sample returns the verdict its catalogue entry declares.
  - An unknown sample identifier returns 404.
- **Verification:** F2 works in a browser for all three samples, and each sample's provenance is visible on screen.

### U11. Submission notes

- **Goal:** The repository carries what the submission form asks for.
- **Requirements:** Success Criteria; Dependencies / Assumptions
- **Dependencies:** U9
- **Files:** `README.md`, `docs/submission.md`
- **Approach:**
  1. Write the short project note and the list of AI tools used.
  2. Outline a demo of four minutes or less: the problem, a consistent case, an impossible case, what the larger record would be.
  3. Pass both through `/ce-noslop`.
- **Test scenarios:**
  - Test expectation: none -- documentation only.
- **Verification:** `docs/submission.md` answers every field the BuildGood guide lists, with the live link and video link left for the user.

### U10. Interface finish and copy

- **Goal:** The app looks deliberate and reads plainly on a phone and a laptop.
- **Requirements:** R8, R15, R16; Success Criteria
- **Dependencies:** U8, U9, U11
- **Files:** `frontend/src/`, `frontend/index.html`
- **Approach:**
  1. Set the design direction with the `impeccable` skill, then apply `make-interfaces-feel-better` to spacing, type, states and motion.
  2. Pass every on-screen sentence, including verdict reasons from U3's templates, through `/ce-noslop`, and update `docs/submission.md` if it quotes wording that changed.
  3. Check keyboard use, focus order, colour contrast and reduced-motion behaviour.
  4. Run the three flows with `/ce-test-browser` at phone and desktop widths.
- **Test scenarios:**
  - Test expectation: none for unit tests -- styling and copy. The three browser flows are the proof.
- **Verification:** F1, F2 and F3 pass in the browser at both widths, and a reader unfamiliar with astronomy can restate the reason for a verdict.

---

## Verification Contract

| Scope | Command | Proves |
|---|---|---|
| Backend tests | `uv run pytest` in `backend/` | Astronomy, verdict rules, intake and API behaviour |
| Backend lint and format | `uv run ruff check` and `uv run ruff format --check` in `backend/` | Style |
| Backend types | `uv run pyrefly check` in `backend/` | Typed boundaries |
| Front-end tests | `npm test` in `frontend/` | Flow reducer and diagram geometry |
| Front-end lint and types | `npm run lint` and `npm run typecheck` in `frontend/` | Style and types |
| Contract drift | `npm run generate:api` in `frontend/` leaves no diff | Generated types match the service |
| Front-end build | `npm run build` in `frontend/` | The app bundles |
| Image | `docker build .` at the repository root, then run it | One port serves app and API |
| Browser flows | `/ce-test-browser` on F1, F2 and F3 | The product works as a visitor sees it |

---

## Definition of Done

- Every requirement R1–R19 is met in the running container, and R20 by the pull requests' commit history.
- Every command in the Verification Contract passes, and CI is green on each pull request.
- PR1 alone is a usable product: F1 and F3 work, and R15 and R16 are on screen.
- Each unit's Verification line holds.
- No uploaded photo is written to disk by any code path.
- Experimental and abandoned code is removed from the diff.
- User-facing text has passed `/ce-noslop`.
