import createClient from 'openapi-fetch'
import type { components, paths } from './schema'

export type InspectResponse = components['schemas']['InspectResponse']
export type VerdictResponse = components['schemas']['VerdictResponse']
export type Facts = components['schemas']['Facts']
export type Reason = components['schemas']['Reason']
export type Sky = components['schemas']['Sky']

/** What the visitor confirmed. Any value may be absent; the service then says so. */
export type ConfirmedSighting = {
  photo: File | null
  /** Wall-clock time at the place, as `YYYY-MM-DDTHH:MM:SS`. */
  localTime: string | null
  /** IANA zone name the local time is in. */
  timeZone: string | null
  latitude: number | null
  longitude: number | null
}

/** A failure the visitor can be told about in the service's own words. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// The API is served from the same origin as the page, in development and in production.
const client = createClient<paths>({
  baseUrl: window.location.origin,
  // Looked up on each call, not captured once, so a test can stand in for the network.
  fetch: (request) => globalThis.fetch(request),
})

const UNREACHABLE = 'The service could not be reached. Check your connection and try again.'

function toFormData(fields: Record<string, string | Blob | null>): FormData {
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) {
    if (value !== null) form.append(name, value)
  }
  return form
}

function describe(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'detail' in error) {
    const detail = (error as { detail: unknown }).detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) {
      return detail
        .map((item: { msg?: string }) => item.msg)
        .filter(Boolean)
        .join('. ')
    }
  }
  return 'The request was not accepted.'
}

export async function inspectPhoto(photo: File): Promise<InspectResponse> {
  try {
    const { data, error, response } = await client.POST('/api/inspect', {
      // The generated type describes the upload as a string; the browser sends the file.
      body: { photo: photo as unknown as string },
      bodySerializer: () => toFormData({ photo }),
    })
    if (data === undefined) throw new ApiError(response.status, describe(error))
    return data
  } catch (failure) {
    if (failure instanceof ApiError) throw failure
    throw new ApiError(0, UNREACHABLE)
  }
}

export async function requestVerdict(sighting: ConfirmedSighting): Promise<VerdictResponse> {
  const fields = {
    photo: sighting.photo,
    local_time: sighting.localTime,
    time_zone: sighting.timeZone,
    latitude: sighting.latitude === null ? null : String(sighting.latitude),
    longitude: sighting.longitude === null ? null : String(sighting.longitude),
  }
  try {
    const { data, error, response } = await client.POST('/api/verdict', {
      body: {},
      bodySerializer: () => toFormData(fields),
    })
    if (data === undefined) throw new ApiError(response.status, describe(error))
    return data
  } catch (failure) {
    if (failure instanceof ApiError) throw failure
    throw new ApiError(0, UNREACHABLE)
  }
}
