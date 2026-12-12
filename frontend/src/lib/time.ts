/** Conversions between a UTC instant and wall-clock time in a named zone. */

const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/

export function isKnownZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return zone.trim() !== ''
  } catch {
    return false
  }
}

/** Wall-clock time in the zone, as `YYYY-MM-DDTHH:MM:SS`, the form a date-time input uses. */
export function utcToLocalInput(instant: Date, zone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant)
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((candidate) => candidate.type === type)?.value ?? '00'
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}:${part('second')}`
}

/** A date-time input drops `:00` seconds; the service wants them written out. */
export function withSeconds(local: string): string {
  return LOCAL_INPUT.exec(local)?.[6] === undefined && LOCAL_INPUT.test(local)
    ? `${local}:00`
    : local
}

function asIfUtc(local: string): number | null {
  const match = LOCAL_INPUT.exec(local)
  if (match === null) return null
  const [, year, month, day, hour, minute, second] = match
  return Date.UTC(+year, +month - 1, +day, +hour, +minute, +(second ?? '0'))
}

/** The instant a wall-clock time in a zone refers to. Null when either is not valid. */
export function localInputToUtc(local: string, zone: string): Date | null {
  const target = asIfUtc(local)
  if (target === null || !isKnownZone(zone)) return null
  // Start by pretending the wall-clock time is UTC, then correct by the zone's offset
  // at that moment. A second pass settles times next to a daylight-saving change.
  let guess = target
  for (let pass = 0; pass < 2; pass += 1) {
    const shown = asIfUtc(utcToLocalInput(new Date(guess), zone))
    if (shown === null) return null
    guess -= shown - target
  }
  return new Date(guess)
}

export function formatInZone(instant: Date, zone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'short',
  }).format(instant)
}

export function browserZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}
