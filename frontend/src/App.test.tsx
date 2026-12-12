import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { InspectResponse, Sample, VerdictResponse } from './api/client.ts'
import App from './App.tsx'

const photo = new File(['pixels'], 'moon.jpg', { type: 'image/jpeg' })

const withMetadata: InspectResponse = {
  captured_at_utc: '2027-02-07T17:30:00Z',
  time_source: 'photo_utc_offset',
  camera_local_time: '2027-02-07T17:30:00',
  latitude: 51.5072,
  longitude: -0.1276,
  time_zone: 'Europe/London',
  preview_data_url: 'data:image/jpeg;base64,AAAA',
}

const withoutMetadata: InspectResponse = {
  ...withMetadata,
  captured_at_utc: null,
  time_source: null,
  camera_local_time: null,
  latitude: null,
  longitude: null,
  time_zone: null,
}

const consistent: VerdictResponse = {
  verdict: 'consistent',
  self_reported: false,
  reasons: [
    { code: 'visibility_plausible', text: 'That evening the crescent rated grade B.' },
    { code: 'moon_position', text: 'The moon was 4.4 degrees above the horizon.' },
  ],
  facts: null,
}

const inconclusive: VerdictResponse = {
  verdict: 'inconclusive',
  self_reported: false,
  reasons: [{ code: 'missing_place', text: 'No location was found in the photo.' }],
  facts: null,
}

const earlyClaim: Sample = {
  id: 'finland-2009',
  title: 'A crescent claimed too early',
  summary: 'A real photo, paired with a claim for the evening before the new moon.',
  expected_verdict: 'impossible',
  claim: {
    local_time: '2009-05-23T22:45:00',
    time_zone: 'Europe/Helsinki',
    place_name: 'Järvenpää, Finland',
    latitude: 60.4737,
    longitude: 25.0899,
  },
  claim_is_constructed: true,
  claim_note: 'We made this claim up.',
  provenance: {
    taken: '26 May 2009, Järvenpää, Finland',
    author: 'Mika-Pekka Markkanen',
    source_url: 'https://commons.wikimedia.org/wiki/File:34_Hours_After_New_Moon.jpg',
    licence: 'CC BY-SA 4.0',
    licence_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    changes: 'resized',
  },
  image_url: '/api/samples/finland-2009/photo',
}

const impossible: VerdictResponse = {
  verdict: 'impossible',
  self_reported: false,
  reasons: [{ code: 'before_new_moon', text: 'The new moon was not until 24 May.' }],
  facts: {
    checked_at_utc: '2009-05-23T19:45:00Z',
    latitude: 60.4737,
    longitude: 25.0899,
    time_zone: 'Europe/Helsinki',
    previous_new_moon_utc: '2009-04-25T03:23:00Z',
    next_new_moon_utc: '2009-05-24T12:11:00Z',
    moon_age_hours: 688.4,
    hours_until_next_new_moon: 16.4,
    sunset_utc: '2009-05-23T19:14:00Z',
    moonset_utc: null,
    moon_sets_after_sun: false,
    separation_deg: 8.6,
    yallop_q: null,
    yallop_grade: null,
    crescent_forms: true,
    sky: {
      sun: { altitude_deg: -2.9, azimuth_deg: 323, direction: 'northwest' },
      moon: { altitude_deg: -7.4, azimuth_deg: 316, direction: 'northwest' },
      bright_limb_bearing_deg: 57,
      illuminated_fraction: 0.006,
    },
  },
}

/** Answer each API call in turn and record what the app sent. */
function stubApi(...answers: [status: number, body: unknown][]): FormData[] {
  const sent: FormData[] = []
  const fetchStub = vi.fn(async (request: Request): Promise<Response> => {
    if (request.url.endsWith('/api/samples')) return Response.json([earlyClaim])
    sent.push(await request.formData())
    const [status, body] = answers.shift() ?? [500, { detail: 'No answer prepared.' }]
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    })
  })
  vi.stubGlobal('fetch', fetchStub)
  return sent
}

async function upload(): Promise<void> {
  await userEvent.upload(screen.getByLabelText('Choose a photo'), photo)
}

// jsdom has no layout, so it does not implement scrolling.
beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.localStorage.clear()
  delete document.documentElement.dataset.theme
})

test('the name at the top goes back to a fresh landing screen', async () => {
  stubApi([200, withMetadata])
  render(<App />)
  await upload()
  await screen.findByRole('heading', { name: 'Confirm the time and place' })

  await userEvent.click(screen.getByRole('button', { name: /back to the start/ }))

  expect(screen.getByRole('heading', { name: 'Was that crescent really there?' })).toBeDefined()
  expect(screen.getByLabelText('Choose a photo')).toHaveProperty('disabled', false)
})

test('an answer that arrives after going back to the start is ignored', async () => {
  let answer: (response: Response) => void = () => {}
  vi.stubGlobal(
    'fetch',
    vi.fn((request: Request): Promise<Response> =>
      request.url.endsWith('/api/samples')
        ? Promise.resolve(Response.json([earlyClaim]))
        : new Promise((resolve) => {
            answer = resolve
          }),
    ),
  )
  render(<App />)
  await upload()

  await userEvent.click(screen.getByRole('button', { name: /back to the start/ }))
  answer(Response.json(withMetadata))
  await new Promise((resolve) => setTimeout(resolve, 0))

  expect(screen.getByRole('heading', { name: 'Was that crescent really there?' })).toBeDefined()
  expect(screen.getByLabelText('Choose a photo')).toHaveProperty('disabled', false)
})

test('light mode can be chosen and is remembered, and dark is the default', async () => {
  const first = render(<App />)
  expect(screen.getByRole('button', { name: 'Light mode' })).toBeDefined()

  await userEvent.click(screen.getByRole('button', { name: 'Light mode' }))
  expect(document.documentElement.dataset.theme).toBe('light')

  first.unmount()
  render(<App />)
  expect(screen.getByRole('button', { name: 'Dark mode' })).toBeDefined()
})

test('a sample goes straight to its verdict and states where its photo came from', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request): Promise<Response> =>
      Response.json(request.url.endsWith('/verdict') ? impossible : [earlyClaim]),
    ),
  )
  render(<App />)

  await userEvent.click(await screen.findByRole('button', { name: /claimed too early/ }))

  const heading = await screen.findByRole('heading', { name: 'Impossible' })
  expect(document.activeElement).toBe(heading)
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  expect(screen.getByText('Made-up claim')).toBeDefined()
  expect(screen.getByText(/23 May 2009 at 22:45.*Järvenpää, Finland/)).toBeDefined()
  expect(screen.getByRole('link', { name: 'CC BY-SA 4.0' })).toBeDefined()
  expect(
    screen.getByRole('img', { name: /moon was 7.4° below the horizon in the northwest/ }),
  ).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Edit time or place' })).toBeNull()

  await userEvent.click(screen.getByRole('button', { name: 'Check your own photo' }))

  expect(screen.getByText('Choose a photo')).toBeDefined()
})

test('a sample that cannot be checked says so beside the samples', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request): Promise<Response> => {
      if (request.url.endsWith('/verdict')) throw new TypeError('offline')
      return Response.json([earlyClaim])
    }),
  )
  render(<App />)

  await userEvent.click(await screen.findByRole('button', { name: /claimed too early/ }))

  const samples = screen.getByRole('heading', { name: 'Or try a sample' }).closest('section')
  expect(samples?.contains(await screen.findByRole('alert'))).toBe(true)
})

test('the landing screen still takes a photo when the samples cannot be loaded', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
  render(<App />)

  expect(await screen.findByText('Choose a photo')).toBeDefined()
  expect(screen.queryByText('Or try a sample')).toBeNull()
})

test('the landing screen invites a photo and says what happens to it', () => {
  stubApi()
  render(<App />)

  expect(screen.getByRole('heading', { name: 'Was that crescent really there?' })).toBeDefined()
  expect(screen.getByText(/Nothing about your sighting is stored/)).toBeDefined()
  expect(screen.getByText(/cannot tell whether a photo has been edited/)).toBeDefined()
})

test('a photo with metadata is confirmed unchanged and reaches a verdict', async () => {
  const sent = stubApi([200, withMetadata], [200, consistent])
  render(<App />)

  await upload()
  expect(await screen.findByRole('heading', { name: 'Confirm the time and place' })).toBeDefined()
  expect(screen.getAllByText('Read from the photo')).toHaveLength(2)
  // Shown once in the place's own zone and once in UTC, which here are the same clock time.
  expect(screen.getAllByText(/7 February 2027 at 17:30/)).toHaveLength(2)

  await userEvent.click(screen.getByRole('button', { name: 'Check this sighting' }))

  expect(await screen.findByRole('heading', { name: 'Consistent' })).toBeDefined()
  expect(screen.getByText('That evening the crescent rated grade B.')).toBeDefined()
  expect(screen.queryByText(/Self-reported/)).toBeNull()
  // The confirmed values are exactly what the photo said, so the service can tell.
  expect(sent[1].get('local_time')).toBe('2027-02-07T17:30:00')
  expect(sent[1].get('time_zone')).toBe('Europe/London')
  expect(sent[1].get('latitude')).toBe('51.5072')
  expect(sent[1].has('photo')).toBe(true)
})

test('a photo without metadata can be checked with nothing entered', async () => {
  const sent = stubApi([200, withoutMetadata], [200, inconclusive])
  render(<App />)

  await upload()
  expect(await screen.findAllByText('Not in the photo')).toHaveLength(2)
  expect(screen.getByText(/can only be “inconclusive”/)).toBeDefined()

  await userEvent.click(screen.getByRole('button', { name: 'Check this sighting' }))

  expect(await screen.findByRole('heading', { name: 'Inconclusive' })).toBeDefined()
  expect(sent[1].has('local_time')).toBe(false)
  expect(sent[1].has('latitude')).toBe(false)
})

test('typed coordinates are sent, and editing from the verdict keeps them', async () => {
  const sent = stubApi([200, withoutMetadata], [200, { ...consistent, self_reported: true }])
  render(<App />)

  await upload()
  await userEvent.type(await screen.findByLabelText('Latitude'), '51.5')
  await userEvent.type(screen.getByLabelText('Longitude'), '-0.12')
  await userEvent.click(screen.getByRole('button', { name: 'Check this sighting' }))

  expect(await screen.findByText(/Self-reported/)).toBeDefined()
  expect(sent[1].get('latitude')).toBe('51.5')

  await userEvent.click(screen.getByRole('button', { name: 'Edit time or place' }))

  expect((screen.getByLabelText('Latitude') as HTMLInputElement).value).toBe('51.5')
})

test('a latitude out of range blocks the check and says why', async () => {
  stubApi([200, withoutMetadata])
  render(<App />)

  await upload()
  await userEvent.type(await screen.findByLabelText('Latitude'), '95')
  await userEvent.type(screen.getByLabelText('Longitude'), '10')

  expect(screen.getByText('Latitude must be a number between −90 and 90.')).toBeDefined()
  expect(
    (screen.getByRole('button', { name: 'Check this sighting' }) as HTMLButtonElement).disabled,
  ).toBe(true)
})

test('a file the service cannot read shows its message and stays on landing', async () => {
  stubApi([422, { detail: 'This file could not be read as an image.' }])
  render(<App />)

  await upload()

  expect((await screen.findByRole('alert')).textContent).toBe(
    'This file could not be read as an image.',
  )
  expect(screen.getByText('Choose a photo')).toBeDefined()
})

test.each(['the Search button', 'the Enter key'])(
  'searching for a place with %s does not submit the sighting',
  async (how) => {
    const requested: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: Request | string): Promise<Response> => {
        const url = typeof input === 'string' ? input : input.url
        if (url.endsWith('/api/samples')) return Response.json([])
        requested.push(new URL(url).pathname)
        const body = url.includes('geocoding')
          ? { results: [{ name: 'London', country: 'United Kingdom', latitude: 51.5, longitude: -0.1 }] }
          : withoutMetadata
        return new Response(JSON.stringify(body), {
          headers: { 'content-type': 'application/json' },
        })
      }),
    )
    render(<App />)

    await upload()
    const query = await screen.findByLabelText('Town or city')
    await userEvent.type(query, how === 'the Enter key' ? 'London{Enter}' : 'London')
    if (how === 'the Search button') {
      await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    }
    await userEvent.click(await screen.findByRole('button', { name: 'London, United Kingdom' }))

    expect(requested).toEqual(['/api/inspect', '/v1/search'])
    expect((screen.getByLabelText('Latitude') as HTMLInputElement).value).toBe('51.5')
  },
)
