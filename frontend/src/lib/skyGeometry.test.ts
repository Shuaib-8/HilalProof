import { expect, test } from 'vitest'
import {
  PANEL,
  azimuthToX,
  describePosition,
  litMoonPath,
  litMoonRotation,
  projectToPanel,
} from './skyGeometry.ts'

const dueWest = azimuthToX(270)
const setSun = { altitude_deg: -4, azimuth_deg: 260 }

test('a moon 10 degrees up at azimuth 250 is above the horizon line and left of due west', () => {
  const point = projectToPanel({ altitude_deg: 10, azimuth_deg: 250 }, setSun)

  expect(point.y).toBeLessThan(PANEL.horizonY)
  expect(point.x).toBeLessThan(dueWest)
  expect(point).toMatchObject({ belowHorizon: false, offPanel: false })
})

test('a moon at minus 5 degrees is below the horizon line', () => {
  const point = projectToPanel({ altitude_deg: -5, azimuth_deg: 250 }, setSun)

  expect(point.y).toBeGreaterThan(PANEL.horizonY)
  expect(point.belowHorizon).toBe(true)
})

test('a daytime sun at 20 degrees is above the horizon line', () => {
  expect(projectToPanel({ altitude_deg: 20, azimuth_deg: 230 }, setSun).y).toBeLessThan(PANEL.horizonY)
})

test('with neither body in view, each goes to the edge it is nearer to', () => {
  const southEast = projectToPanel(
    { altitude_deg: 10, azimuth_deg: 120 },
    { altitude_deg: 10, azimuth_deg: 45 },
  )
  const northEast = projectToPanel(
    { altitude_deg: 10, azimuth_deg: 45 },
    { altitude_deg: 10, azimuth_deg: 120 },
  )

  expect(southEast).toMatchObject({ offPanel: true, x: azimuthToX(180) })
  expect(northEast).toMatchObject({ offPanel: true, x: azimuthToX(360) })
})

test('an eastern sun is drawn on the side the moon in view is lit from', () => {
  // A waning morning moon: the sun is 102 degrees to its left, so the left edge is right.
  const sun = projectToPanel(
    { altitude_deg: 6, azimuth_deg: 85 },
    { altitude_deg: 11, azimuth_deg: 187 },
  )

  expect(sun).toMatchObject({ offPanel: true, x: azimuthToX(180) })
})

test('a body within the plotted sky is never moved, even at its edge', () => {
  expect(projectToPanel({ altitude_deg: -17.5, azimuth_deg: 180.5 }, setSun)).toMatchObject({
    x: azimuthToX(180.5),
    offPanel: false,
  })
})

test('a body deep below the horizon or near overhead stays on the panel and is marked', () => {
  for (const altitude of [-60, 85]) {
    const point = projectToPanel({ altitude_deg: altitude, azimuth_deg: 270 }, setSun)

    expect(point.offPanel).toBe(true)
    expect(point.y).toBeGreaterThan(0)
    expect(point.y).toBeLessThan(PANEL.height)
  }
})

test('the lit side of an evening crescent turns towards a sun that is lower and to the right', () => {
  // Up is 0 and right is 90, so a sun down and to the right is at a bearing of 135.
  const degrees = litMoonRotation(135)
  const radians = (degrees * Math.PI) / 180
  // The outline's lit side starts at (1, 0); y grows downwards on the panel.
  const litSide = { x: Math.cos(radians), y: Math.sin(radians) }

  expect(litSide.x).toBeGreaterThan(0)
  expect(litSide.y).toBeGreaterThan(0)
})

test('the inner edge curves with the limb for a crescent and against it past half', () => {
  expect(litMoonPath(0.2, 10)).toBe('M 0 -10 A 10 10 0 0 1 0 10 A 6.00 10 0 0 0 0 -10 Z')
  expect(litMoonPath(0.8, 10)).toBe('M 0 -10 A 10 10 0 0 1 0 10 A 6.00 10 0 0 1 0 -10 Z')
})

test('a position reads as a height and the direction the service named', () => {
  expect(
    describePosition({ altitude_deg: -12, azimuth_deg: 246, direction: 'west-southwest' }),
  ).toBe('12.0° below the horizon in the west-southwest')
})
