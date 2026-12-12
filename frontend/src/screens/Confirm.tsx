import type { FormEvent, ReactElement } from 'react'
import { PlaceSearch } from '../components/PlaceSearch.tsx'
import { checkDraft } from '../lib/draft.ts'
import type { Draft, Upload } from '../lib/flow.ts'
import { describePlace } from '../lib/geocoding.ts'
import { formatInZone } from '../lib/time.ts'

type ConfirmProps = {
  upload: Upload
  draft: Draft
  busy: boolean
  error: string | null
  onChange: (changes: Partial<Draft>) => void
  onSubmit: () => void
  onStartOver: () => void
}

const TIME_ZONES: string[] = Intl.supportedValuesOf('timeZone')

function foundInPhoto(found: boolean): ReactElement {
  return found ? (
    <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-300">
      Read from the photo
    </span>
  ) : (
    <span className="rounded-full bg-amber-300/10 px-2 py-0.5 text-xs text-amber-200">
      Not in the photo
    </span>
  )
}

export function Confirm({
  upload,
  draft,
  busy,
  error,
  onChange,
  onSubmit,
  onStartOver,
}: ConfirmProps): ReactElement {
  const { inspection } = upload
  const check = checkDraft(draft)
  const hasPlace = check.latitude !== null && check.longitude !== null

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (!busy && check.problems.length === 0) onSubmit()
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Confirm the time and place</h1>
        <p className="text-slate-300">
          This is what will be checked. Correct anything that is wrong or missing.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <img
          src={inspection.preview_data_url}
          alt="The photo you uploaded"
          className="w-full rounded-2xl border border-slate-800 object-contain"
        />

        <div className="space-y-6">
          <fieldset className="panel space-y-4">
            <legend className="sr-only">When the photo was taken</legend>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-medium">When</h2>
              {foundInPhoto(inspection.captured_at_utc !== null)}
            </div>
            {inspection.captured_at_utc === null && inspection.camera_local_time !== null && (
              <p className="text-sm text-amber-200">
                The photo records a clock time but not its time zone. Check the zone below.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span className="text-slate-400">Local date and time</span>
                <input
                  type="datetime-local"
                  step={1}
                  value={draft.localTime}
                  onChange={(event) => onChange({ localTime: event.target.value })}
                  className="field w-full"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-slate-400">Time zone</span>
                <input
                  list="time-zones"
                  value={draft.timeZone}
                  onChange={(event) => onChange({ timeZone: event.target.value })}
                  className="field w-full"
                />
                <datalist id="time-zones">
                  {TIME_ZONES.map((zone) => (
                    <option key={zone} value={zone} />
                  ))}
                </datalist>
              </label>
            </div>
          </fieldset>

          <fieldset className="panel space-y-4">
            <legend className="sr-only">Where the photo was taken</legend>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-medium">Where</h2>
              {foundInPhoto(inspection.latitude !== null)}
            </div>
            <PlaceSearch
              onPick={(match) =>
                onChange({
                  latitude: String(match.latitude),
                  longitude: String(match.longitude),
                  placeLabel: describePlace(match),
                  ...(match.timeZone === null ? {} : { timeZone: match.timeZone }),
                })
              }
              onLocate={(latitude, longitude) =>
                onChange({
                  latitude: latitude.toFixed(5),
                  longitude: longitude.toFixed(5),
                  placeLabel: 'Your current location',
                })
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span className="text-slate-400">Latitude</span>
                <input
                  inputMode="decimal"
                  value={draft.latitude}
                  onChange={(event) => onChange({ latitude: event.target.value, placeLabel: null })}
                  placeholder="51.5072"
                  className="field w-full"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-slate-400">Longitude</span>
                <input
                  inputMode="decimal"
                  value={draft.longitude}
                  onChange={(event) =>
                    onChange({ longitude: event.target.value, placeLabel: null })
                  }
                  placeholder="-0.1276"
                  className="field w-full"
                />
              </label>
            </div>
          </fieldset>
        </div>
      </div>

      <section className="panel space-y-3" aria-live="polite">
        <h2 className="font-medium">We will check</h2>
        <p className="text-slate-200">
          {check.instant === null ? (
            <>No time entered.</>
          ) : (
            <>
              {formatInZone(check.instant, draft.timeZone)}
              <span className="text-slate-400"> ({formatInZone(check.instant, 'UTC')})</span>
            </>
          )}{' '}
          {hasPlace ? (
            <>
              at {check.latitude}, {check.longitude}
              {draft.placeLabel !== null && (
                <span className="text-slate-400"> ({draft.placeLabel})</span>
              )}
              .
            </>
          ) : (
            <>No place entered.</>
          )}
        </p>
        {(check.instant === null || !hasPlace) && check.problems.length === 0 && (
          <p className="text-sm text-amber-200">
            Without both a time and a place the result can only be “inconclusive”.
          </p>
        )}
        {check.problems.map((problem) => (
          <p key={problem} className="text-sm text-rose-300">
            {problem}
          </p>
        ))}
        {error !== null && (
          <p role="alert" className="text-sm text-rose-300">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="submit"
            className="button-primary"
            disabled={busy || check.problems.length > 0}
          >
            {busy ? 'Checking the sky…' : 'Check this sighting'}
          </button>
          <button type="button" className="button-quiet" onClick={onStartOver} disabled={busy}>
            Start over
          </button>
        </div>
      </section>
    </form>
  )
}
