import type { ReactElement } from 'react'
import type { Sample, VerdictResponse } from '../api/client.ts'
import { FactsTable } from '../components/FactsTable.tsx'
import { ReasonList } from '../components/ReasonList.tsx'
import { SamplePanel } from '../components/SamplePanel.tsx'
import { SkyDiagram } from '../components/SkyDiagram.tsx'
import { Statements } from '../components/Statements.tsx'

type VerdictProps = {
  verdict: VerdictResponse
  photoUrl: string
  /** Set when the verdict is for a built-in sample. */
  sample?: Sample
  /** Absent for a sample, which has nothing of the visitor's to correct. */
  onEdit?: () => void
  onStartOver: () => void
}

const HEADLINES: Record<VerdictResponse['verdict'], { word: string; tone: string; gloss: string }> = {
  consistent: {
    word: 'Consistent',
    tone: 'text-emerald-300',
    gloss: 'The moon was where this sighting says it was.',
  },
  impossible: {
    word: 'Impossible',
    tone: 'text-rose-300',
    gloss: 'The moon could not have been seen at this time and place.',
  },
  inconclusive: {
    word: 'Inconclusive',
    tone: 'text-amber-200',
    gloss: 'The sky alone cannot confirm or rule out this sighting.',
  },
}

export function Verdict({
  verdict,
  photoUrl,
  sample,
  onEdit,
  onStartOver,
}: VerdictProps): ReactElement {
  const headline = HEADLINES[verdict.verdict]

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <p className="text-sm tracking-wide text-slate-400 uppercase">Verdict</p>
        <h1 className={`text-5xl font-semibold tracking-tight ${headline.tone}`}>
          {headline.word}
        </h1>
        <p className="text-lg text-slate-300">{headline.gloss}</p>
        <p className="text-slate-400">
          This checks the sky, not the photo. It is evidence, not a ruling.
        </p>
        {verdict.self_reported && (
          <p className="inline-block rounded-full bg-amber-300/10 px-3 py-1 text-sm text-amber-200">
            Self-reported: the time or place was entered by hand, not read from the photo.
          </p>
        )}
      </header>

      {sample !== undefined && <SamplePanel sample={sample} />}

      <div className={verdict.facts === null ? '' : 'grid grid-cols-1 items-start gap-6 md:grid-cols-2'}>
        <img
          src={photoUrl}
          alt="The photo that was checked"
          className="max-h-[28rem] w-full rounded-2xl border border-slate-800 object-contain"
        />
        {verdict.facts !== null && <SkyDiagram facts={verdict.facts} />}
      </div>

      <section className="panel space-y-3">
        <h2 className="font-medium">Why</h2>
        <ReasonList reasons={verdict.reasons} />
      </section>

      {verdict.facts !== null && (
        <section className="panel space-y-3">
          <h2 className="font-medium">The numbers</h2>
          <FactsTable facts={verdict.facts} />
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        {onEdit !== undefined && (
          <button type="button" className="button-primary" onClick={onEdit}>
            Edit time or place
          </button>
        )}
        <button
          type="button"
          className={onEdit === undefined ? 'button-primary' : 'button-quiet'}
          onClick={onStartOver}
        >
          {sample === undefined ? 'Start over' : 'Check your own photo'}
        </button>
      </div>

      <Statements />
    </article>
  )
}
