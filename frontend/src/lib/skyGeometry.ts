/**
 * Places the sun and moon the service reports on a flat panel of the western sky.
 *
 * The panel runs from due south on the left to due north on the right, with west in the
 * middle. A degree is the same length in both directions, so the lit side of the crescent
 * points at the sun as it does in the sky.
 */

import type { Sky } from '../api/client.ts'

type SkyPoint = Sky['moon']

const UNITS_PER_DEGREE = 2
const LEFT_AZIMUTH = 180
const RIGHT_AZIMUTH = 360
const TOP_ALTITUDE = 70
const BOTTOM_ALTITUDE = -20
/** Keeps a body drawn at the edge from being cut in half by it. */
const EDGE_INSET = 14

export const PANEL = {
  width: (RIGHT_AZIMUTH - LEFT_AZIMUTH) * UNITS_PER_DEGREE,
  height: (TOP_ALTITUDE - BOTTOM_ALTITUDE) * UNITS_PER_DEGREE,
  horizonY: TOP_ALTITUDE * UNITS_PER_DEGREE,
} as const

export type PanelPoint = {
  x: number
  y: number
  belowHorizon: boolean
  /** The body is outside the panel and has been moved to the nearest edge. */
  offPanel: boolean
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high)
}

export function azimuthToX(azimuth: number): number {
  return (azimuth - LEFT_AZIMUTH) * UNITS_PER_DEGREE
}

export function projectToPanel({ altitude_deg, azimuth_deg }: SkyPoint): PanelPoint {
  // The eastern half of the sky is off the panel. Each quarter goes to the edge it is
  // nearer to: east to south belongs at the left, north to east at the right.
  const azimuth = azimuth_deg < 90 ? azimuth_deg + 360 : azimuth_deg
  const trueX = azimuthToX(azimuth)
  const trueY = (TOP_ALTITUDE - altitude_deg) * UNITS_PER_DEGREE
  return {
    x: clamp(trueX, EDGE_INSET, PANEL.width - EDGE_INSET),
    y: clamp(trueY, EDGE_INSET, PANEL.height - EDGE_INSET),
    belowHorizon: altitude_deg < 0,
    offPanel: trueX < 0 || trueX > PANEL.width || trueY < 0 || trueY > PANEL.height,
  }
}

/** A young crescent is thinner than a line on screen, so it is never drawn thinner than this. */
const THINNEST_DRAWN_FRACTION = 0.1

/** Outline of the lit part of a moon centred on 0,0, with its lit side to the right. */
export function litMoonPath(illuminatedFraction: number, radius: number): string {
  const fraction = clamp(illuminatedFraction, THINNEST_DRAWN_FRACTION, 1)
  const inner = (radius * Math.abs(1 - 2 * fraction)).toFixed(2)
  // The inner edge curves the same way as the limb for a crescent, the other way past half.
  const innerSweep = fraction < 0.5 ? 0 : 1
  return `M 0 ${-radius} A ${radius} ${radius} 0 0 1 0 ${radius} A ${inner} ${radius} 0 0 ${innerSweep} 0 ${-radius} Z`
}

/** Turns the right-facing outline so its lit side faces the bearing, measured clockwise from up. */
export function litMoonRotation(brightLimbBearing: number): number {
  return brightLimbBearing - 90
}

const COMPASS_POINTS = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
] as const

export function describePosition({ altitude_deg, azimuth_deg }: SkyPoint): string {
  const direction = COMPASS_POINTS[Math.round(azimuth_deg / 45) % 8]
  const height = `${Math.abs(altitude_deg).toFixed(1)}°`
  return altitude_deg < 0
    ? `${height} below the horizon in the ${direction}`
    : `${height} above the horizon in the ${direction}`
}
