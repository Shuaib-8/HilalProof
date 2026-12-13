import { useId } from 'react'
import type { ReactElement } from 'react'
import type { Facts } from '../api/client.ts'
import {
  PANEL,
  azimuthToX,
  describePosition,
  litMoonPath,
  litMoonRotation,
  projectToPanel,
} from '../lib/skyGeometry.ts'
import type { PanelPoint } from '../lib/skyGeometry.ts'

const MOON_RADIUS = 9
const SUN_RADIUS = 7
const COMPASS_MARKS = [
  { azimuth: 225, label: 'SW' },
  { azimuth: 270, label: 'W' },
  { azimuth: 315, label: 'NW' },
] as const

type BodyLabelProps = { name: string; point: PanelPoint; above: boolean }

function BodyLabel({ name, point, above }: BodyLabelProps): ReactElement {
  const text = point.offPanel ? `${name} (outside this view)` : name
  // Kept far enough from the sides for the whole label to show.
  const halfWidth = text.length * 3.9
  return (
    <text
      x={Math.min(Math.max(point.x, halfWidth), PANEL.width - halfWidth)}
      y={point.y + (above ? -13 : 24)}
      textAnchor="middle"
      className="fill-slate-100 text-[14px] font-medium"
    >
      {text}
    </text>
  )
}

/** The western sky at the checked time, drawn only from what the service returned. */
export function SkyDiagram({ facts }: { facts: Facts }): ReactElement {
  const { sky } = facts
  const gradientId = useId()
  const sun = projectToPanel(sky.sun, sky.moon)
  const moon = projectToPanel(sky.moon, sky.sun)
  const moonIsHigher = moon.y <= sun.y
  const description = `The moon was ${describePosition(sky.moon)}. The sun was ${describePosition(sky.sun)}.`

  return (
    <figure className="space-y-3">
      <svg
        viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
        role="img"
        aria-label={`The western sky at the checked time. ${description}`}
        className="night-sky w-full rounded-2xl border border-slate-800"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b1437" />
            <stop offset="0.65" stopColor="#33386b" />
            <stop offset="1" stopColor="#a8695f" />
          </linearGradient>
        </defs>
        <rect width={PANEL.width} height={PANEL.horizonY} fill={`url(#${gradientId})`} />
        <rect
          y={PANEL.horizonY}
          width={PANEL.width}
          height={PANEL.height - PANEL.horizonY}
          className="fill-slate-900"
        />
        <line
          x1={0}
          x2={PANEL.width}
          y1={PANEL.horizonY}
          y2={PANEL.horizonY}
          className="stroke-slate-300"
        />
        {COMPASS_MARKS.map(({ azimuth, label }) => (
          <g key={label}>
            <line
              x1={azimuthToX(azimuth)}
              x2={azimuthToX(azimuth)}
              y1={PANEL.horizonY}
              y2={PANEL.horizonY + 4}
              className="stroke-slate-300"
            />
            <text
              x={azimuthToX(azimuth)}
              y={PANEL.height - 4}
              textAnchor="middle"
              className="fill-slate-400 text-[13px]"
            >
              {label}
            </text>
          </g>
        ))}

        <circle
          cx={sun.x}
          cy={sun.y}
          r={SUN_RADIUS}
          className={sun.belowHorizon ? 'fill-amber-300/30 stroke-amber-300/60' : 'fill-amber-300'}
        />
        <g transform={`translate(${moon.x} ${moon.y})`} opacity={moon.belowHorizon ? 0.45 : 1}>
          <circle r={MOON_RADIUS} className="fill-slate-950/50 stroke-slate-400/50" />
          {facts.crescent_forms && (
            <path
              d={litMoonPath(sky.illuminated_fraction, MOON_RADIUS)}
              transform={`rotate(${litMoonRotation(sky.bright_limb_bearing_deg).toFixed(1)})`}
              className="fill-slate-50"
            />
          )}
        </g>
        <BodyLabel name="Sun" point={sun} above={!moonIsHigher} />
        <BodyLabel name="Moon" point={moon} above={moonIsHigher} />
      </svg>
      <figcaption className="text-sm text-slate-300">
        {description}{' '}
        <span className="text-slate-400">
          {sun.offPanel || moon.offPanel
            ? 'This view covers the western sky, so anything outside it is drawn at the edge.'
            : 'Positions are to scale.'}{' '}
          {facts.crescent_forms
            ? 'The sun and moon are drawn larger than they look, and a thin crescent thicker.'
            : 'The moon is drawn dark because no crescent forms this close to the sun.'}
        </span>
      </figcaption>
    </figure>
  )
}
