/** Place-name lookup through Open-Meteo's geocoding service, which needs no key. */

export type PlaceMatch = {
  name: string
  region: string | null
  country: string | null
  latitude: number
  longitude: number
  timeZone: string | null
}

type OpenMeteoResult = {
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
  timezone?: string
}

const ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search'

/** How long to wait for the service. It has been seen to accept a request and never answer. */
export const SEARCH_TIMEOUT_MS = 8000

/**
 * Up to five matches for a place name. Rejects when the service cannot be reached or does
 * not answer in time.
 */
export async function searchPlaces(name: string): Promise<PlaceMatch[]> {
  const query = new URLSearchParams({ name, count: '5', language: 'en', format: 'json' })
  const patience = new AbortController()
  const timer = setTimeout(() => patience.abort(), SEARCH_TIMEOUT_MS)
  let body: { results?: OpenMeteoResult[] }
  try {
    const response = await fetch(`${ENDPOINT}?${query}`, { signal: patience.signal })
    if (!response.ok) throw new Error(`Place search failed with status ${response.status}`)
    body = (await response.json()) as { results?: OpenMeteoResult[] }
  } finally {
    clearTimeout(timer)
  }
  return (body.results ?? []).map((result) => ({
    name: result.name,
    region: result.admin1 ?? null,
    country: result.country ?? null,
    latitude: result.latitude,
    longitude: result.longitude,
    timeZone: result.timezone ?? null,
  }))
}

export function describePlace(match: PlaceMatch): string {
  return [match.name, match.region, match.country].filter(Boolean).join(', ')
}
