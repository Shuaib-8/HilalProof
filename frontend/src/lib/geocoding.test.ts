import { afterEach, expect, test, vi } from 'vitest'
import { SEARCH_TIMEOUT_MS, searchPlaces } from './geocoding.ts'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('a search the service never answers is given up on', async () => {
  vi.useFakeTimers()
  vi.stubGlobal(
    'fetch',
    vi.fn(
      (_url: string, options: RequestInit): Promise<Response> =>
        new Promise((_resolve, reject) => {
          options.signal?.addEventListener('abort', () => reject(new Error('aborted')))
        }),
    ),
  )

  const search = searchPlaces('Jakarta')
  const outcome = expect(search).rejects.toThrow('aborted')
  await vi.advanceTimersByTimeAsync(SEARCH_TIMEOUT_MS)

  await outcome
})

test('an answer in time is turned into matches', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (): Promise<Response> =>
      Response.json({
        results: [{ name: 'Jakarta', country: 'Indonesia', latitude: -6.2, longitude: 106.8, timezone: 'Asia/Jakarta' }],
      }),
    ),
  )

  expect(await searchPlaces('Jakarta')).toEqual([
    { name: 'Jakarta', region: null, country: 'Indonesia', latitude: -6.2, longitude: 106.8, timeZone: 'Asia/Jakarta' },
  ])
})
