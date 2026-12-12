/** Turns the confirm screen's text inputs into what the service is sent. */

import type { ConfirmedSighting, InspectResponse } from '../api/client.ts'
import type { Draft } from './flow.ts'
import { describePlace } from './geocoding.ts'
import type { PlaceMatch } from './geocoding.ts'
import { isKnownZone, localInputToUtc, utcToLocalInput, withSeconds } from './time.ts'

export type DraftCheck = {
  /** The instant the entered time refers to, or null when no usable time is entered. */
  instant: Date | null
  latitude: number | null
  longitude: number | null
  /** Things the visitor must fix before the sighting can be sent. */
  problems: string[]
}

function coordinate(text: string, limit: number): number | null | 'invalid' {
  if (text.trim() === '') return null
  const value = Number(text)
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : 'invalid'
}

export function checkDraft(draft: Draft): DraftCheck {
  const problems: string[] = []

  let instant: Date | null = null
  if (draft.localTime !== '') {
    if (!isKnownZone(draft.timeZone)) {
      problems.push('Choose a time zone from the list, such as Europe/London.')
    } else {
      instant = localInputToUtc(withSeconds(draft.localTime), draft.timeZone)
      if (instant === null) problems.push('Enter the date and time in full.')
    }
  }

  const latitude = coordinate(draft.latitude, 90)
  const longitude = coordinate(draft.longitude, 180)
  if (latitude === 'invalid') problems.push('Latitude must be a number between −90 and 90.')
  if (longitude === 'invalid') problems.push('Longitude must be a number between −180 and 180.')
  if ((latitude === null) !== (longitude === null)) {
    problems.push('Enter both latitude and longitude, or leave both empty.')
  }

  return {
    instant,
    latitude: typeof latitude === 'number' ? latitude : null,
    longitude: typeof longitude === 'number' ? longitude : null,
    problems,
  }
}

export function toSighting(draft: Draft, photo: File | null): ConfirmedSighting {
  const check = checkDraft(draft)
  const hasPlace = check.latitude !== null && check.longitude !== null
  return {
    photo,
    localTime: check.instant === null ? null : withSeconds(draft.localTime),
    timeZone: check.instant === null ? null : draft.timeZone,
    latitude: hasPlace ? check.latitude : null,
    longitude: hasPlace ? check.longitude : null,
  }
}

/**
 * The draft changes for a place picked from search.
 *
 * The place brings its own time zone. When the photo itself fixed the instant and the
 * visitor has not edited it, the clock time is rewritten in that zone so the instant stays
 * put. Otherwise the clock time is what is known, and it is kept as local time there.
 */
export function pickPlace(
  draft: Draft,
  inspection: InspectResponse,
  match: PlaceMatch,
): Partial<Draft> {
  const changes: Partial<Draft> = {
    latitude: String(match.latitude),
    longitude: String(match.longitude),
    placeLabel: describePlace(match),
  }
  if (match.timeZone === null || !isKnownZone(match.timeZone)) return changes

  const { instant } = checkDraft(draft)
  const photoFixedInstant =
    inspection.captured_at_utc !== null && inspection.time_source !== 'zone_of_coordinates'
      ? Math.floor(Date.parse(inspection.captured_at_utc) / 1000)
      : null
  const unedited = instant !== null && instant.getTime() / 1000 === photoFixedInstant
  return {
    ...changes,
    timeZone: match.timeZone,
    ...(unedited ? { localTime: utcToLocalInput(instant, match.timeZone) } : {}),
  }
}
