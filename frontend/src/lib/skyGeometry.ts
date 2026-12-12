/**
 * Places the sun and moon the service reports on a flat panel of the western sky.
 *
 * The panel runs from due south on the left to due north on the right, with west in the
 * middle. A degree is the same length in both directions, so the lit side of the crescent
 * points at the sun as it does in the sky.
 */

import type { Sky } from '../api/client.ts'

type SkyPoint = Sky['moon']
type Position = Pick<SkyPoint, 'altitude_deg' | 'azimuth_deg'>

const UNITS_PER_DEGREE = 2
const LEFT_AZIMUTH = 180
const RIGHT_AZIMUTH = 360
const TOP_ALTITUDE = 62
const BOTTOM_ALTITUDE = -18
/** Room around the plotted sky for a body at its edge, with a label above or below it. */
const MARGIN = 24
const COMPASS_STRIP = 14

const plotWidth = (RIGHT_AZIMUTH - LEFT_AZIMUTH) * UNITS_PER_DEGREE
const plotHeight = (TOP_ALTITUDE - BOTTOM_ALTITUDE) * UNITS_PER_DEGREE

export const PANEL = {
  width: plotWidth + 2 * MARGIN,
  height: plotHeight + 2 * MARGIN + COMPASS_STRIP,
  horizonY: MARGIN + TOP_ALTITUDE * UNITS_PER_DEGREE,
} as const

export type PanelPoint = {
  x: number
  y: number
  belowHorizon: boolean
  /** The body is outside the plotted sky and has been moved to its edge. */
  offPanel: boolean
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high)
}

export function azimuthToX(azimuth: number): number {
  return MARGIN + (azimuth - LEFT_AZIMUTH) * UNITS_PER_DEGREE
}

function isInWesternHalf({ azimuth_deg }: Position): boolean {
  return azimuth_deg >= LEFT_AZIMUTH && azimuth_deg <= RIGHT_AZIMUTH
}

/** Which edge a body in the eastern half goes to, given the other body in the sky. */
function belongsAtRightEdge(body: Position, other: Position): boolean {
  if (isInWesternHalf(other)) {
    // Keep it on its true side of the body that is in view, so the crescent still faces the sun.
    const clockwiseFromOther = (body.azimuth_deg - other.azimuth_deg + 360) % 360
    return clockwiseFromOther < 180
  }
  return body.azimuth_deg < 90
}

/** Where to draw a body. `other` is the sun when placing the moon, and the moon for the sun. */
export function projectToPanel(body: Position, other: Position): PanelPoint {
  const inWesternHalf = isInWesternHalf(body)
  const edge = belongsAtRightEdge(body, other) ? RIGHT_AZIMUTH : LEFT_AZIMUTH
  const altitude = clamp(body.altitude_deg, BOTTOM_ALTITUDE, TOP_ALTITUDE)
  return {
    x: azimuthToX(inWesternHalf ? body.azimuth_deg : edge),
    y: PANEL.horizonY - altitude * UNITS_PER_DEGREE,
    belowHorizon: body.altitude_deg < 0,
    offPanel: !inWesternHalf || altitude !== body.altitude_deg,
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

export function describePosition({ altitude_deg, direction }: SkyPoint): string {
  const side = altitude_deg < 0 ? 'below' : 'above'
  return `${Math.abs(altitude_deg).toFixed(1)}° ${side} the horizon in the ${direction}`
}
