import { useEffect, useReducer, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { ApiError, inspectPhoto, requestSampleVerdict, requestVerdict } from './api/client.ts'
import type { Sample } from './api/client.ts'
import { toSighting } from './lib/draft.ts'
import { flowReducer, initialState } from './lib/flow.ts'
import { chooseTheme, savedTheme } from './lib/theme.ts'
import type { Theme } from './lib/theme.ts'
import { browserZone } from './lib/time.ts'
import { Confirm } from './screens/Confirm.tsx'
import { Landing } from './screens/Landing.tsx'
import { Verdict } from './screens/Verdict.tsx'

const UNEXPECTED = 'Something went wrong. Please try again.'

function messageFor(failure: unknown): string {
  return failure instanceof ApiError ? failure.message : UNEXPECTED
}

export default function App(): ReactElement {
  const [state, dispatch] = useReducer(flowReducer, initialState)
  const [theme, setTheme] = useState<Theme>(savedTheme)
  // Counts returns to the start. An answer to a request made before the latest one is dropped,
  // so a slow upload cannot pull the visitor off the landing screen they just went back to.
  const [visit, setVisit] = useState(0)
  const currentVisit = useRef(visit)

  const main = useRef<HTMLElement>(null)
  const shownScreen = useRef(state.screen)

  // A new screen replaces the old one in place. Start it at the top and move focus to its
  // heading, so a phone does not open it half-way down and a screen reader announces it.
  useEffect(() => {
    if (shownScreen.current === state.screen) return
    shownScreen.current = state.screen
    window.scrollTo(0, 0)
    const heading = main.current?.querySelector('h1')
    heading?.setAttribute('tabindex', '-1')
    heading?.focus({ preventScroll: true })
  }, [state.screen])

  function startOver(): void {
    currentVisit.current += 1
    setVisit(currentVisit.current)
    dispatch({ type: 'startedOver' })
    window.scrollTo(0, 0)
  }

  function switchTheme(): void {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    chooseTheme(next)
    setTheme(next)
  }

  async function inspect(photo: File): Promise<void> {
    const startedIn = currentVisit.current
    dispatch({ type: 'inspectStarted' })
    try {
      const inspection = await inspectPhoto(photo)
      if (startedIn !== currentVisit.current) return
      dispatch({
        type: 'inspectSucceeded',
        upload: { photo, inspection },
        fallbackZone: browserZone(),
      })
    } catch (failure) {
      if (startedIn !== currentVisit.current) return
      dispatch({ type: 'inspectFailed', message: messageFor(failure) })
    }
  }

  async function trySample(sample: Sample): Promise<void> {
    const startedIn = currentVisit.current
    dispatch({ type: 'sampleStarted' })
    try {
      const verdict = await requestSampleVerdict(sample)
      if (startedIn !== currentVisit.current) return
      dispatch({ type: 'sampleSucceeded', sample, verdict })
    } catch (failure) {
      if (startedIn !== currentVisit.current) return
      dispatch({ type: 'sampleFailed', message: messageFor(failure) })
    }
  }

  async function check(): Promise<void> {
    if (state.screen !== 'confirm' || state.busy) return
    dispatch({ type: 'verdictStarted' })
    try {
      const verdict = await requestVerdict(toSighting(state.draft, state.upload.photo))
      dispatch({ type: 'verdictSucceeded', verdict })
    } catch (failure) {
      dispatch({ type: 'verdictFailed', message: messageFor(failure) })
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-10 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={startOver}
          aria-label="Hilal Proof, back to the start"
          className="flex min-h-11 cursor-pointer items-center gap-2 rounded text-sm font-medium tracking-wide text-amber-200"
        >
          <img src="/favicon.svg" alt="" className="size-6 rounded" />
          Hilal Proof
        </button>
        <button type="button" onClick={switchTheme} className="button-quiet">
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </header>
      <main ref={main}>
        {state.screen === 'landing' && (
          <Landing
            key={visit}
            busy={state.busy}
            error={state.error}
            onPhoto={(photo) => void inspect(photo)}
            onSample={(sample) => void trySample(sample)}
          />
        )}
        {state.screen === 'confirm' && (
          <Confirm
            upload={state.upload}
            draft={state.draft}
            busy={state.busy}
            error={state.error}
            onChange={(changes) => dispatch({ type: 'draftChanged', changes })}
            onSubmit={() => void check()}
            onStartOver={startOver}
          />
        )}
        {state.screen === 'verdict' && (
          <Verdict
            verdict={state.verdict}
            photoUrl={state.upload.inspection.preview_data_url}
            onEdit={() => dispatch({ type: 'editRequested' })}
            onStartOver={startOver}
          />
        )}
        {state.screen === 'sampleVerdict' && (
          <Verdict
            verdict={state.verdict}
            photoUrl={state.sample.image_url}
            sample={state.sample}
            onStartOver={startOver}
          />
        )}
      </main>
    </div>
  )
}
