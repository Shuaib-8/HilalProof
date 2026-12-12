import type { ReactElement } from 'react'

/** What the app does with a photo, and what its answer is and is not. */
export function Statements(): ReactElement {
  return (
    <ul className="space-y-2 text-sm text-slate-400">
      <li>
        Your photo is read to find its time and place, then discarded. Nothing about your
        sighting is stored.
      </li>
      <li>
        The result is evidence for a sighting committee to weigh, not a ruling on when a month
        begins.
      </li>
      <li>
        It checks the sky, not the picture. It cannot tell whether a photo has been edited or
        staged.
      </li>
    </ul>
  )
}
