import { expect, test } from 'vitest'
import type { InspectResponse } from '../api/client.ts'
import { checkDraft, pickPlace, toSighting } from './draft.ts'
import { draftFromInspection } from './flow.ts'
import type { Draft } from './flow.ts'
import type { PlaceMatch } from './geocoding.ts'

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

const london: PlaceMatch = {
  name: 'London',
  region: 'England',
  country: 'United Kingdom',
  latitude: 51.50853,
  longitude: -0.12574,
  timeZone: 'Europe/London',
}

const timedWithoutPlace: InspectResponse = {
  captured_at_utc: '2027-02-07T17:30:00Z',
  time_source: 'photo_utc_offset',
  camera_local_time: '2027-02-07T17:30:00',
  latitude: null,
  longitude: null,
  time_zone: null,
  preview_data_url: 'data:image/jpeg;base64,AAAA',
}

test('picking a place in another zone keeps the instant the photo recorded', () => {
  const draft = draftFromInspection(timedWithoutPlace, 'Asia/Jakarta')
  const picked = { ...draft, ...pickPlace(draft, timedWithoutPlace, london) }

  expect(picked.localTime).toBe('2027-02-07T17:30:00')
  expect(checkDraft(picked).instant?.toISOString()).toBe('2027-02-07T17:30:00.000Z')
})

test('picking a place keeps a typed clock time as local time there', () => {
  const draft = {
    ...draftFromInspection(timedWithoutPlace, 'Asia/Jakarta'),
    localTime: '2027-02-07T18:00:00',
  }
  const picked = { ...draft, ...pickPlace(draft, timedWithoutPlace, london) }

  expect(picked.localTime).toBe('2027-02-07T18:00:00')
  expect(picked.timeZone).toBe('Europe/London')
})

test('correcting the place keeps a clock time whose zone came from the old coordinates', () => {
  const inspection: InspectResponse = {
    ...timedWithoutPlace,
    captured_at_utc: '2027-02-07T10:30:00Z',
    time_source: 'zone_of_coordinates',
    latitude: -6.2088,
    longitude: 106.8456,
    time_zone: 'Asia/Jakarta',
  }
  const draft = draftFromInspection(inspection, 'UTC')
  const picked = { ...draft, ...pickPlace(draft, inspection, london) }

  expect(picked.localTime).toBe('2027-02-07T17:30:00')
})
