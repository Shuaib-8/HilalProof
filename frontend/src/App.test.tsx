import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { InspectResponse, VerdictResponse } from './api/client.ts'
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

/** Answer each API call in turn and record what the app sent. */
function stubApi(...answers: [status: number, body: unknown][]): FormData[] {
  const sent: FormData[] = []
  const fetchStub = vi.fn(async (request: Request): Promise<Response> => {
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

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('the landing screen invites a photo and says what happens to it', () => {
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
