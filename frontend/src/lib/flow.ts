/** The app's screens and what moves a visitor between them, as one state machine. */

import type { InspectResponse, Sample, VerdictResponse } from '../api/client.ts'
import { utcToLocalInput } from './time.ts'

/** The time and place as the visitor currently has them, in the form the inputs hold. */
export type Draft = {
  /** `YYYY-MM-DDTHH:MM:SS`, or empty when no time is known. */
  localTime: string
  timeZone: string
  latitude: string
  longitude: string
  /** Name of a place picked from search, shown beside the coordinates. */
  placeLabel: string | null
}

export type Upload = {
  photo: File
  inspection: InspectResponse
}

export type FlowState =
  | { screen: 'landing'; busy: boolean; error: string | null }
  | { screen: 'confirm'; upload: Upload; draft: Draft; busy: boolean; error: string | null }
  | { screen: 'verdict'; upload: Upload; draft: Draft; verdict: VerdictResponse }
  | { screen: 'sampleVerdict'; sample: Sample; verdict: VerdictResponse }

export type FlowAction =
  | { type: 'inspectStarted' }
  | { type: 'sampleStarted' }
  | { type: 'sampleSucceeded'; sample: Sample; verdict: VerdictResponse }
  | { type: 'sampleFailed'; message: string }
  | { type: 'inspectSucceeded'; upload: Upload; fallbackZone: string }
  | { type: 'inspectFailed'; message: string }
  | { type: 'draftChanged'; changes: Partial<Draft> }
  | { type: 'verdictStarted' }
  | { type: 'verdictSucceeded'; verdict: VerdictResponse }
  | { type: 'verdictFailed'; message: string }
  | { type: 'editRequested' }
  | { type: 'startedOver' }

export const initialState: FlowState = { screen: 'landing', busy: false, error: null }

/**
 * Fill the confirm screen from what the photo said.
 *
 * A time the photo placed in UTC is shown in the zone of the photo's coordinates, or the
 * visitor's own zone when it has none. Either way the instant is unchanged, so confirming
 * without editing sends back exactly what the photo said.
 */
export function draftFromInspection(inspection: InspectResponse, fallbackZone: string): Draft {
  const timeZone = inspection.time_zone ?? fallbackZone
  let localTime = ''
  if (inspection.captured_at_utc !== null) {
    localTime = utcToLocalInput(new Date(inspection.captured_at_utc), timeZone)
  } else if (inspection.camera_local_time !== null) {
    localTime = inspection.camera_local_time.slice(0, 19)
  }
  return {
    localTime,
    timeZone,
    latitude: inspection.latitude === null ? '' : String(inspection.latitude),
    longitude: inspection.longitude === null ? '' : String(inspection.longitude),
    placeLabel: null,
  }
}

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'inspectStarted':
    case 'sampleStarted':
      return state.screen === 'landing' && !state.busy
        ? { screen: 'landing', busy: true, error: null }
        : state
    case 'inspectSucceeded':
      return {
        screen: 'confirm',
        upload: action.upload,
        draft: draftFromInspection(action.upload.inspection, action.fallbackZone),
        busy: false,
        error: null,
      }
    case 'sampleSucceeded':
      return { screen: 'sampleVerdict', sample: action.sample, verdict: action.verdict }
    case 'inspectFailed':
    case 'sampleFailed':
      return { screen: 'landing', busy: false, error: action.message }
    case 'draftChanged':
      // Locked while a check runs, so the verdict always belongs to the values shown with it.
      return state.screen === 'confirm' && !state.busy
        ? { ...state, draft: { ...state.draft, ...action.changes }, error: null }
        : state
    case 'verdictStarted':
      return state.screen === 'confirm' && !state.busy ? { ...state, busy: true, error: null } : state
    case 'verdictSucceeded':
      return state.screen === 'confirm'
        ? { screen: 'verdict', upload: state.upload, draft: state.draft, verdict: action.verdict }
        : state
    case 'verdictFailed':
      return state.screen === 'confirm' ? { ...state, busy: false, error: action.message } : state
    case 'editRequested':
      return state.screen === 'verdict'
        ? { screen: 'confirm', upload: state.upload, draft: state.draft, busy: false, error: null }
        : state
    case 'startedOver':
      return initialState
  }
}
