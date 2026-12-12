import { useState } from 'react'
import type { ChangeEvent, ReactElement } from 'react'
import type { Sample } from '../api/client.ts'
import { SampleList } from '../components/SampleList.tsx'
import { Statements } from '../components/Statements.tsx'

type LandingProps = {
  busy: boolean
  error: string | null
  onPhoto: (photo: File) => void
  onSample: (sample: Sample) => void
}

export function Landing({ busy, error, onPhoto, onSample }: LandingProps): ReactElement {
  // Progress and errors show beside whichever control was used, so they are in view on a phone.
  const [pickedId, setPickedId] = useState<string | null>(null)

  function pick(sample: Sample): void {
    setPickedId(sample.id)
    onSample(sample)
  }

  function choose(event: ChangeEvent<HTMLInputElement>): void {
    const photo = event.target.files?.[0]
    // Clearing the input lets the same file be chosen again after an error.
    event.target.value = ''
    if (photo === undefined) return
    setPickedId(null)
    onPhoto(photo)
  }

  return (
    <div className="space-y-10">
      <header className="space-y-4">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Was that crescent really there?
        </h1>
        <p className="max-w-2xl text-lg text-slate-300">
          Upload a photo of a claimed new-moon sighting. Hilal Proof works out where the moon
          was at that time and place, and tells you whether the sighting was possible.
        </p>
      </header>

      <section className="panel space-y-4">
        <label className={`button-primary inline-flex ${busy ? 'pointer-events-none opacity-60' : ''}`}>
          <input
            type="file"
            accept="image/jpeg,image/png,image/heic,image/heif"
            className="sr-only"
            disabled={busy}
            onChange={choose}
          />
          {busy && pickedId === null ? 'Reading your photo…' : 'Choose a photo'}
        </label>
        <p className="text-sm text-slate-400">
          JPEG, PNG or HEIC, up to 25 MB. If your phone removed the time or location when the
          photo was shared, you can enter them on the next step.
        </p>
        {error !== null && pickedId === null && (
          <p role="alert" className="text-sm text-rose-300">
            {error}
          </p>
        )}
      </section>

      <SampleList
        busy={busy}
        pickedId={pickedId}
        error={pickedId === null ? null : error}
        onPick={pick}
      />

      <Statements />
    </div>
  )
}
