import { expect, test } from 'vitest'
import type { InspectResponse, VerdictResponse } from '../api/client.ts'
import { draftFromInspection, flowReducer, initialState } from './flow.ts'
import type { FlowState, Upload } from './flow.ts'

const photo = new File(['pixels'], 'moon.jpg', { type: 'image/jpeg' })

function inspection(overrides: Partial<InspectResponse> = {}): InspectResponse {
  return {
    captured_at_utc: '2027-02-07T17:30:00Z',
    time_source: 'photo_utc_offset',
    camera_local_time: '2027-02-07T17:30:00',
    latitude: 51.5072,
    longitude: -0.1276,
    time_zone: 'Europe/London',
    preview_data_url: 'data:image/jpeg;base64,AAAA',
    ...overrides,
  }
}

const upload: Upload = { photo, inspection: inspection() }

const verdict: VerdictResponse = {
  verdict: 'inconclusive',
  self_reported: false,
  reasons: [{ code: 'missing_place', text: 'No location was found in the photo.' }],
  facts: null,
}

function confirmState(): FlowState {
  return flowReducer(initialState, { type: 'inspectSucceeded', upload, fallbackZone: 'UTC' })
}

test('a successful inspect moves from landing to confirm with the photo values filled in', () => {
  const state = confirmState()

  expect(state.screen).toBe('confirm')
  if (state.screen !== 'confirm') return
  expect(state.draft).toEqual({
    localTime: '2027-02-07T17:30:00',
    timeZone: 'Europe/London',
    latitude: '51.5072',
    longitude: '-0.1276',
    placeLabel: null,
  })
})

test('a failed inspect stays on landing and shows the message', () => {
  const started = flowReducer(initialState, { type: 'inspectStarted' })

  const state = flowReducer(started, { type: 'inspectFailed', message: 'Not an image.' })

  expect(state).toEqual({ screen: 'landing', busy: false, error: 'Not an image.' })
})

test('editing the time on the confirm screen changes what will be sent', () => {
  const state = flowReducer(confirmState(), {
    type: 'draftChanged',
    changes: { localTime: '2027-02-07T18:00:00' },
  })

  expect(state.screen === 'confirm' && state.draft.localTime).toBe('2027-02-07T18:00:00')
})

test('a second submit while a call is running is ignored', () => {
  const running = flowReducer(confirmState(), { type: 'verdictStarted' })

  expect(flowReducer(running, { type: 'verdictStarted' })).toBe(running)
})

test('a verdict can be reached with the place still missing', () => {
  const withoutPlace = flowReducer(confirmState(), {
    type: 'draftChanged',
    changes: { latitude: '', longitude: '' },
  })
  const running = flowReducer(withoutPlace, { type: 'verdictStarted' })

  const state = flowReducer(running, { type: 'verdictSucceeded', verdict })

  expect(state.screen === 'verdict' && state.verdict.verdict).toBe('inconclusive')
})

test('editing from the verdict returns to confirm with the photo and values kept', () => {
  const edited = flowReducer(confirmState(), {
    type: 'draftChanged',
    changes: { latitude: '52' },
  })
  const judged = flowReducer(flowReducer(edited, { type: 'verdictStarted' }), {
    type: 'verdictSucceeded',
    verdict,
  })

  const state = flowReducer(judged, { type: 'editRequested' })

  expect(state.screen).toBe('confirm')
  if (state.screen !== 'confirm') return
  expect(state.upload.photo).toBe(photo)
  expect(state.draft.latitude).toBe('52')
  expect(state.busy).toBe(false)
})

test('starting over clears the photo and returns to landing', () => {
  const judged = flowReducer(flowReducer(confirmState(), { type: 'verdictStarted' }), {
    type: 'verdictSucceeded',
    verdict,
  })

  expect(flowReducer(judged, { type: 'startedOver' })).toBe(initialState)
})

test('a time the photo places in UTC is shown in the fallback zone when it has no place', () => {
  const draft = draftFromInspection(
    inspection({ latitude: null, longitude: null, time_zone: null }),
    'Asia/Jakarta',
  )

  expect(draft.localTime).toBe('2027-02-08T00:30:00')
  expect(draft.timeZone).toBe('Asia/Jakarta')
  expect(draft.latitude).toBe('')
})

test('a camera time with no zone is offered as written, for the visitor to place', () => {
  const draft = draftFromInspection(
    inspection({ captured_at_utc: null, time_source: null, time_zone: null }),
    'Europe/London',
  )

  expect(draft.localTime).toBe('2027-02-07T17:30:00')
})

test('a photo with no time leaves the time empty', () => {
  const draft = draftFromInspection(
    inspection({ captured_at_utc: null, time_source: null, camera_local_time: null }),
    'Europe/London',
  )

  expect(draft.localTime).toBe('')
})

test('the draft cannot change while a verdict is on its way', () => {
  const checking = flowReducer(confirmState(), { type: 'verdictStarted' })

  expect(flowReducer(checking, { type: 'draftChanged', changes: { latitude: '10' } })).toBe(checking)
})
