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

/** Up to five matches for a place name. Rejects when the service cannot be reached. */
export async function searchPlaces(name: string): Promise<PlaceMatch[]> {
  const query = new URLSearchParams({ name, count: '5', language: 'en', format: 'json' })
  const response = await fetch(`${ENDPOINT}?${query}`)
  if (!response.ok) throw new Error(`Place search failed with status ${response.status}`)
  const body = (await response.json()) as { results?: OpenMeteoResult[] }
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
