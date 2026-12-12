import type { ReactElement } from 'react'
import type { Reason } from '../api/client.ts'

/** The deciding reason first and prominent, then the facts that support it. */
export function ReasonList({ reasons }: { reasons: Reason[] }): ReactElement {
  const [deciding, ...supporting] = reasons
  return (
    <div className="space-y-3">
      {deciding !== undefined && <p className="text-lg text-slate-100">{deciding.text}</p>}
      {supporting.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-slate-300">
          {supporting.map((reason) => (
            <li key={reason.code}>{reason.text}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
