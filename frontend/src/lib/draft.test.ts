import { expect, test } from 'vitest'
import { checkDraft, toSighting } from './draft.ts'
import type { Draft } from './flow.ts'

const complete: Draft = {
  localTime: '2027-02-07T17:30:00',
  timeZone: 'Europe/London',
  latitude: '51.5072',
  longitude: '-0.1276',
  placeLabel: null,
}

test('a complete draft has no problems and resolves to an instant', () => {
  const check = checkDraft(complete)

  expect(check.problems).toEqual([])
  expect(check.instant?.toISOString()).toBe('2027-02-07T17:30:00.000Z')
})

test('an empty time and place are allowed, so the service can answer inconclusive', () => {
  const empty: Draft = { ...complete, localTime: '', latitude: '', longitude: '' }

  expect(checkDraft(empty).problems).toEqual([])
  expect(toSighting(empty, null)).toEqual({
    photo: null,
    localTime: null,
    timeZone: null,
    latitude: null,
    longitude: null,
  })
})

test('a latitude out of range, half a coordinate and an unknown zone are each a problem', () => {
  expect(checkDraft({ ...complete, latitude: '95' }).problems).toHaveLength(1)
  expect(checkDraft({ ...complete, longitude: '' }).problems).toHaveLength(1)
  expect(checkDraft({ ...complete, timeZone: 'Mars/Olympus' }).problems).toHaveLength(1)
})

test('a time typed without seconds is sent with them', () => {
  const sighting = toSighting({ ...complete, localTime: '2027-02-07T17:30' }, null)

  expect(sighting.localTime).toBe('2027-02-07T17:30:00')
})
