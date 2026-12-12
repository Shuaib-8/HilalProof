import type { ReactElement } from 'react'
import type { Facts } from '../api/client.ts'
import { formatInZone } from '../lib/time.ts'

function degrees(value: number): string {
  return `${value.toFixed(1)}°`
}

function height(altitude: number): string {
  return `${degrees(Math.abs(altitude))} ${altitude < 0 ? 'below' : 'above'} the horizon`
}

function moment(value: string | null, zone: string): string {
  return value === null ? 'None that day' : formatInZone(new Date(value), zone)
}

function rows(facts: Facts): [string, string][] {
  const zone = facts.time_zone
  return [
    ['Time checked', moment(facts.checked_at_utc, zone)],
    ['Place', `${facts.latitude}, ${facts.longitude} (${zone})`],
    ['Moon height', height(facts.sky.moon.altitude_deg)],
    ['Moon direction', `${degrees(facts.sky.moon.azimuth_deg)} clockwise from north`],
    ['Sun height', height(facts.sky.sun.altitude_deg)],
    ['Sun to moon', degrees(facts.separation_deg)],
    ['Moon age', `${facts.moon_age_hours.toFixed(1)} hours`],
    ['Lit fraction', `${(facts.sky.illuminated_fraction * 100).toFixed(1)}%`],
    ['Last new moon', moment(facts.previous_new_moon_utc, zone)],
    ['Next new moon', moment(facts.next_new_moon_utc, zone)],
    ['Sunset', moment(facts.sunset_utc, zone)],
    ['Moonset', moment(facts.moonset_utc, zone)],
    [
      'Yallop grade',
      facts.yallop_grade === null || facts.yallop_q === null
        ? 'Not applicable'
        : `${facts.yallop_grade} (q = ${facts.yallop_q.toFixed(3)})`,
    ],
  ]
}

export function FactsTable({ facts }: { facts: Facts }): ReactElement {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
      {rows(facts).map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-slate-400">{label}</dt>
          <dd className="text-slate-100 tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
