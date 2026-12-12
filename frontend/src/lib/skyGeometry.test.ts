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

test('a moon 10 degrees up at azimuth 250 is above the horizon line and left of due west', () => {
  const point = projectToPanel({ altitude_deg: 10, azimuth_deg: 250 })

  expect(point.y).toBeLessThan(PANEL.horizonY)
  expect(point.x).toBeLessThan(dueWest)
  expect(point).toMatchObject({ belowHorizon: false, offPanel: false })
})

test('a moon at minus 5 degrees is below the horizon line', () => {
  const point = projectToPanel({ altitude_deg: -5, azimuth_deg: 250 })

  expect(point.y).toBeGreaterThan(PANEL.horizonY)
  expect(point.belowHorizon).toBe(true)
})

test('a daytime sun at 20 degrees is above the horizon line', () => {
  expect(projectToPanel({ altitude_deg: 20, azimuth_deg: 230 }).y).toBeLessThan(PANEL.horizonY)
})

test('a body in the eastern sky is moved to the nearest edge and marked', () => {
  const southEast = projectToPanel({ altitude_deg: 10, azimuth_deg: 90 })
  const northEast = projectToPanel({ altitude_deg: 10, azimuth_deg: 45 })

  expect(southEast.offPanel).toBe(true)
  expect(southEast.x).toBeLessThan(dueWest)
  expect(northEast.offPanel).toBe(true)
  expect(northEast.x).toBeGreaterThan(dueWest)
})

test('a body deep below the horizon or near overhead stays on the panel and is marked', () => {
  for (const altitude of [-60, 85]) {
    const point = projectToPanel({ altitude_deg: altitude, azimuth_deg: 270 })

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

test('a position reads as a height and a compass direction', () => {
  expect(describePosition({ altitude_deg: 4.42, azimuth_deg: 246 })).toBe(
    '4.4° above the horizon in the south-west',
  )
  expect(describePosition({ altitude_deg: -12, azimuth_deg: 355 })).toBe(
    '12.0° below the horizon in the north',
  )
})
