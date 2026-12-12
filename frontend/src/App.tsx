import { useEffect, useReducer, useRef } from 'react'
import type { ReactElement } from 'react'
import { ApiError, inspectPhoto, requestSampleVerdict, requestVerdict } from './api/client.ts'
import type { Sample } from './api/client.ts'
import { toSighting } from './lib/draft.ts'
import { flowReducer, initialState } from './lib/flow.ts'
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

  async function inspect(photo: File): Promise<void> {
    dispatch({ type: 'inspectStarted' })
    try {
      const inspection = await inspectPhoto(photo)
      dispatch({
        type: 'inspectSucceeded',
        upload: { photo, inspection },
        fallbackZone: browserZone(),
      })
    } catch (failure) {
      dispatch({ type: 'inspectFailed', message: messageFor(failure) })
    }
  }

  async function trySample(sample: Sample): Promise<void> {
    dispatch({ type: 'sampleStarted' })
    try {
      const verdict = await requestSampleVerdict(sample)
      dispatch({ type: 'sampleSucceeded', sample, verdict })
    } catch (failure) {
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
      <p className="mb-10 flex items-center gap-2 text-sm font-medium tracking-wide text-amber-200">
        <img src="/favicon.svg" alt="" className="size-6 rounded" />
        Hilal Proof
      </p>
      <main ref={main}>
        {state.screen === 'landing' && (
          <Landing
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
            onStartOver={() => dispatch({ type: 'startedOver' })}
          />
        )}
        {state.screen === 'verdict' && (
          <Verdict
            verdict={state.verdict}
            photoUrl={state.upload.inspection.preview_data_url}
            onEdit={() => dispatch({ type: 'editRequested' })}
            onStartOver={() => dispatch({ type: 'startedOver' })}
          />
        )}
        {state.screen === 'sampleVerdict' && (
          <Verdict
            verdict={state.verdict}
            photoUrl={state.sample.image_url}
            sample={state.sample}
            onStartOver={() => dispatch({ type: 'startedOver' })}
          />
        )}
      </main>
    </div>
  )
}
