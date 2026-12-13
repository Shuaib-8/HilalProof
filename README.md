# Hilal Proof

**Try it: <https://hilalproof.onrender.com>**



https://github.com/user-attachments/assets/edb88fe5-070a-4f51-b636-22e64b4863e5



Hilal Proof checks a claimed sighting of the new crescent moon. Upload a photo, confirm
when and where it was taken, and it tells you whether the moon could have been seen at
that time and place: **consistent**, **impossible** or **inconclusive**, with the reasons
and the numbers behind them.

It is evidence for a sighting committee to weigh, not a ruling on when a month begins. It
checks the sky, not the picture, so it cannot tell whether a photo was edited or staged.
Photos are read in memory and discarded; nothing about a sighting is stored.

| Three samples to try | A verdict, with the sky at that moment |
|---|---|
| ![The landing screen, with a photo upload and three samples](docs/screenshots/desktop-1-landing.png) | ![A consistent verdict for a thin crescent photographed in Kazakhstan](docs/screenshots/desktop-7-sample.png) |

More screens, at desktop and phone widths, are in [`docs/screenshots/`](docs/screenshots/).
Numbers 2 to 6 and the light-mode ones use a drawing made for testing. The sample photos are
real, from Wikimedia Commons under CC BY-SA 4.0, and each verdict screen names the
photographer.

The page is dark by default. A button at the top right switches it to light, and the choice
is remembered on that device. The name at the top left goes back to the start from any
screen.

| Light mode | On a phone |
|---|---|
| ![A consistent verdict in light mode](docs/screenshots/desktop-light-3-verdict.png) | <img src="docs/screenshots/phone-2-confirm.png" width="260" alt="The confirm screen on a phone, with the time and place read from the photo"> |

## How it decides

1. A claim in the three days before a new moon is impossible: the new crescent does not
   exist yet.
2. A moon clearly below the horizon at the claimed time is impossible.
3. A moon less than 7 degrees from the sun is impossible: no crescent forms that close.
4. A moon more than three days old and above the horizon is consistent.
5. A younger moon claimed in daylight is inconclusive: a crescent that thin is normally seen
   after sunset.
6. Any other young moon is graded by Yallop's criterion (HM Nautical Almanac Office Technical
   Note 69, 1997). Grades A to C are consistent. Grades D to F are inconclusive, because a
   camera can record a crescent the eye cannot see.

Positions come from [Astronomy Engine](https://github.com/cosinekitty/astronomy). The tests
check new-moon, sunset and moonset times against the US Naval Observatory.

## Run it

With Docker, as one container serving the page and the API on one port:

```bash
docker build -t hilalproof .
docker run --restart unless-stopped -p 8000:8000 hilalproof
```

Then open <http://localhost:8000>.

- `PORT` sets the port the app listens on inside the container. Managed hosts such as
  Fly.io and Render set it for you.
- Run it under a restart-on-failure policy, as above, so a crash or reboot does not leave
  a dead link.
- Point a free uptime check at `/api/health` so you hear about an outage before a visitor
  does.
- Put it behind HTTPS. A managed host does this for you; on your own server use a reverse
  proxy such as Caddy.

### On Render

`render.yaml` describes the service. In the Render dashboard choose **New > Blueprint**, pick
this repository and apply it. Render builds the Dockerfile and serves it over HTTPS.

Later deploys are started by the `deploy` job in `.github/workflows/ci.yml`, once the checks
pass on `main`. It calls the service's deploy hook, whose address is kept in the repository
secret `RENDER_DEPLOY_HOOK_URL` (Render > service > Settings > Deploy Hook). A merge reaches
the live site in about a minute, so every merge to `main` is a release.

The app fits a 512 MB plan: one photo is decoded at a time, and the largest accepted photos
peak at about 420 MB.

## Add a sample

Put a photo in `backend/src/hilalproof/samples/data/` and an entry in `samples.json` beside
it. No code changes. The tests check that each sample gets the verdict its entry declares.

## Develop

Two processes, with the front end's dev server proxying `/api` to the backend:

```bash
cd backend && uv sync && uv run uvicorn hilalproof.main:app --reload --port 8000
cd frontend && npm install && npm run dev
```

Checks:

```bash
cd backend && uv run pytest && uv run ruff check && uv run ruff format --check && uv run pyrefly check
cd frontend && npm test && npm run lint && npm run typecheck && npm run build
```

The front end's API types in `frontend/src/api/schema.d.ts` are generated from the
backend's models. After changing `backend/src/hilalproof/models.py` or a route, run
`npm run generate:api` in `frontend/` and commit the result.

## More in this repository

- [`BACKLOG.md`](BACKLOG.md): what was left out, including the findings of a design audit.
- [`docs/submission.md`](docs/submission.md): the BuildGood submission notes and the outline
  of the demo video.
- [`docs/slides/`](docs/slides/): four slides for the demo, as PowerPoint, HTML and pictures.
- [`docs/solutions/`](docs/solutions/): lessons from problems already solved here.
- [`docs/plans/`](docs/plans/): the plan the first version was built from. It is a record of
  that weekend and is not kept up to date.
