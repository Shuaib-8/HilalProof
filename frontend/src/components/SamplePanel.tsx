import type { ReactElement } from 'react'
import type { Sample } from '../api/client.ts'
import { formatInZone, localInputToUtc } from '../lib/time.ts'

function claimedTime({ claim }: Sample): string {
  const instant = localInputToUtc(claim.local_time.slice(0, 19), claim.time_zone)
  return instant === null ? claim.local_time : formatInZone(instant, claim.time_zone)
}

// Padding makes the link tall enough to tap. The matching negative margin keeps the line where it was.
const CREDIT_LINK = '-my-3 inline-block py-3 underline'

/** What a sample claims, and where its photo came from. */
export function SamplePanel({ sample }: { sample: Sample }): ReactElement {
  const { claim, provenance } = sample
  return (
    <section className="panel space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-base font-medium">Sample: {sample.title}</h2>
        {sample.claim_is_constructed && (
          <span className="rounded-full bg-amber-300/10 px-2 py-0.5 text-xs text-amber-200">
            Made-up claim
          </span>
        )}
      </div>
      <p className="text-slate-200">{sample.claim_note}</p>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
        <dt className="text-slate-400">Claim checked</dt>
        <dd>
          {claimedTime(sample)}, {claim.place_name ?? 'no location given'}
        </dd>
        <dt className="text-slate-400">Photo taken</dt>
        <dd>{provenance.taken}</dd>
        <dt className="text-slate-400">Photo by</dt>
        <dd>
          {provenance.author},{' '}
          <a href={provenance.source_url} className={CREDIT_LINK} target="_blank" rel="noreferrer">
            Wikimedia Commons
          </a>
          ,{' '}
          <a href={provenance.licence_url} className={CREDIT_LINK} target="_blank" rel="noreferrer">
            {provenance.licence}
          </a>
          , {provenance.changes}
        </dd>
      </dl>
    </section>
  )
}
