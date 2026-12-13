import { useState } from 'react'
import type { KeyboardEvent, ReactElement } from 'react'
import { describePlace, searchPlaces } from '../lib/geocoding.ts'
import type { PlaceMatch } from '../lib/geocoding.ts'

type SearchStatus =
  | { kind: 'idle' }
  | { kind: 'searching' }
  | { kind: 'matches'; matches: PlaceMatch[] }
  | { kind: 'message'; text: string }

type PlaceSearchProps = {
  onPick: (match: PlaceMatch) => void
  onLocate: (latitude: number, longitude: number) => void
}

const SEARCH_FAILED =
  'Place search is not available right now. Enter the latitude and longitude below instead.'
const LOCATION_REFUSED =
  'Your browser did not share a location. Search for a place or enter coordinates below.'

export function PlaceSearch({ onPick, onLocate }: PlaceSearchProps): ReactElement {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<SearchStatus>({ kind: 'idle' })

  async function search(): Promise<void> {
    const name = query.trim()
    if (name === '') return
    setStatus({ kind: 'searching' })
    try {
      const matches = await searchPlaces(name)
      setStatus(
        matches.length === 0
          ? { kind: 'message', text: `No place found for “${name}”. Try a nearby town or city.` }
          : { kind: 'matches', matches },
      )
    } catch {
      setStatus({ kind: 'message', text: SEARCH_FAILED })
    }
  }

  // Enter in this box looks up the place. Left alone it would submit the form around it.
  function searchOnEnter(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== 'Enter') return
    event.preventDefault()
    void search()
  }

  function locate(): void {
    if (!('geolocation' in navigator)) {
      setStatus({ kind: 'message', text: LOCATION_REFUSED })
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStatus({ kind: 'idle' })
        onLocate(position.coords.latitude, position.coords.longitude)
      },
      () => setStatus({ kind: 'message', text: LOCATION_REFUSED }),
    )
  }

  return (
    <div className="space-y-3">
      <div role="search" className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="place-query">
          Town or city
        </label>
        <input
          id="place-query"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={searchOnEnter}
          placeholder="Town or city"
          className="field min-w-0 basis-full sm:flex-1 sm:basis-0"
        />
        <button
          type="button"
          className="button-quiet"
          onClick={() => void search()}
          disabled={status.kind === 'searching'}
        >
          {status.kind === 'searching' ? 'Searching…' : 'Search'}
        </button>
        <button type="button" className="button-quiet" onClick={locate}>
          Use my location
        </button>
      </div>

      <p className="text-xs text-slate-400">
        Your browser sends the name you search for to Open-Meteo, a public map lookup.
      </p>

      {status.kind === 'message' && (
        <p role="status" className="text-sm text-amber-200">
          {status.text}
        </p>
      )}

      {status.kind === 'matches' && (
        <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800">
          {status.matches.map((match) => (
            <li key={`${match.latitude},${match.longitude}`}>
              <button
                type="button"
                className="min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-slate-800 focus-visible:bg-slate-800"
                onClick={() => {
                  setStatus({ kind: 'idle' })
                  onPick(match)
                }}
              >
                {describePlace(match)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
