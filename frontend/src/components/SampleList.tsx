import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import { listSamples } from '../api/client.ts'
import type { Sample } from '../api/client.ts'

type SampleListProps = {
  busy: boolean
  /** The sample last picked, whose card shows progress. */
  pickedId: string | null
  error: string | null
  onPick: (sample: Sample) => void
}

/** The built-in sightings. Shows nothing if they cannot be loaded: uploading still works. */
export function SampleList({
  busy,
  pickedId,
  error,
  onPick,
}: SampleListProps): ReactElement | null {
  const [samples, setSamples] = useState<Sample[]>([])

  useEffect(() => {
    let stillShown = true
    listSamples().then(
      (loaded) => {
        if (stillShown) setSamples(loaded)
      },
      () => undefined,
    )
    return (): void => {
      stillShown = false
    }
  }, [])

  if (samples.length === 0) return null
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Or try a sample</h2>
      {error !== null && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {samples.map((sample) => (
          <li key={sample.id}>
            <button
              type="button"
              disabled={busy}
              onClick={() => onPick(sample)}
              className="flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 text-left hover:border-slate-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <img src={sample.image_url} alt="" className="aspect-[3/2] w-full object-cover object-top" />
              <span className="space-y-1 p-4">
                <span className="block font-medium">{sample.title}</span>
                <span className="block text-sm text-slate-400">
                  {busy && sample.id === pickedId ? 'Checking the sky…' : sample.summary}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
