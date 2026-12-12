import { expect, test } from 'vitest'
import { isKnownZone, localInputToUtc, utcToLocalInput, withSeconds } from './time.ts'

test('a UTC instant reads as wall-clock time in the zone', () => {
  const instant = new Date('2027-02-07T11:30:00Z')

  expect(utcToLocalInput(instant, 'Asia/Jakarta')).toBe('2027-02-07T18:30:00')
  expect(utcToLocalInput(instant, 'Europe/London')).toBe('2027-02-07T11:30:00')
})

test('wall-clock time in a zone converts back to the same instant', () => {
  expect(localInputToUtc('2027-02-07T18:30:00', 'Asia/Jakarta')?.toISOString()).toBe(
    '2027-02-07T11:30:00.000Z',
  )
})

test('summer time is applied where the zone observes it', () => {
  expect(localInputToUtc('2027-07-01T21:00:00', 'Europe/London')?.toISOString()).toBe(
    '2027-07-01T20:00:00.000Z',
  )
})

test('a round trip keeps the seconds, so an untouched time matches the photo exactly', () => {
  const instant = new Date('2026-12-12T16:41:37Z')

  const local = utcToLocalInput(instant, 'America/New_York')

  expect(localInputToUtc(local, 'America/New_York')?.getTime()).toBe(instant.getTime())
})

test('an unknown zone or a malformed time gives no instant', () => {
  expect(localInputToUtc('2027-02-07T18:30:00', 'Mars/Olympus')).toBeNull()
  expect(localInputToUtc('yesterday evening', 'Europe/London')).toBeNull()
  expect(isKnownZone('')).toBe(false)
})

test('seconds are written out when a date-time input drops them', () => {
  expect(withSeconds('2027-02-07T18:30')).toBe('2027-02-07T18:30:00')
  expect(withSeconds('2027-02-07T18:30:15')).toBe('2027-02-07T18:30:15')
})
