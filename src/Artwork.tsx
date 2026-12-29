import type { Kind } from './projects.ts'
import { contours } from './contours.ts'

declare const __ANDROID_CONTOURS__: string

export function Icon({ kind, size = 24 }: { kind: Kind; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={size < 24 ? 2.3 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {kind === 'Levelling' ? (
        <>
          <path d="M6 5h21v8H6z" fill="currentColor" fillOpacity=".13" />
          <path d="M6 6H3v6h3m16-7v8m-11 0v3h10v-3M16 16v12m-2-12L7 29m11-13 7 13" />
          <circle cx="14" cy="9" r="1.6" />
        </>
      ) : kind === 'Coordinates' ? (
        <>
          <circle cx="16" cy="16" r="10.5" />
          <circle cx="16" cy="16" r="3" fill="currentColor" fillOpacity=".18" />
          <path d="M16 2v7m0 14v7M2 16h7m14 0h7" />
        </>
      ) : kind === 'Traverse' ? (
        <>
          <path d="m7 9 16-4 4 17-15 5L7 9Z" strokeDasharray="3 3" />
          {[
            [7, 9],
            [23, 5],
            [27, 22],
            [12, 27],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3" fill="var(--tint,white)" />
          ))}
        </>
      ) : (
        <>
          <path d="M5 12 19 5l8 9-3 12H6Z" fill="currentColor" fillOpacity=".13" />
          <path d="m6 20 13-15M8 26l16-18M16 26l11-12" opacity=".6" />
          {[
            [5, 12],
            [19, 5],
            [27, 14],
            [24, 26],
            [6, 26],
          ].map(([x, y]) => (
            <rect
              key={x}
              x={x - 1.7}
              y={y - 1.7}
              width="3.4"
              height="3.4"
              fill="var(--tint,white)"
            />
          ))}
        </>
      )}
    </svg>
  )
}

const lines = __ANDROID_CONTOURS__ ? [] : contours()
const marks = [
  [304, 146, -18, -10],
  [404, 69, -18, -10],
  [537, 101, 10, -8],
  [578, 179, 10, 12],
  [433, 201, -12, 20],
]
export function MapArt() {
  return (
    <svg className="art" viewBox="0 0 760 244" preserveAspectRatio="none" aria-hidden>
      <defs>
        <pattern id="mesh" width="58" height="58" patternUnits="userSpaceOnUse">
          <path d="M0 0H58V58" stroke="#a6f9cf" strokeOpacity=".17" fill="none" />
          <path d="M26 29h6m-3-3v6" stroke="#bbffe7" opacity=".4" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#mesh)" />
      {__ANDROID_CONTOURS__ && <image href={__ANDROID_CONTOURS__} width="760" height="244" />}
      {lines.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke="#74edb0"
          fill="none"
          strokeLinecap="round"
          strokeWidth={i ? 1.14 : 0.77}
          strokeOpacity={i ? 0.52 : 0.34}
        />
      ))}
      <path
        d="M304 146 404 69 537 101 578 179 433 201Z"
        fill="#93ffd8"
        fillOpacity=".12"
        stroke="#ecfff5"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M304 146 537 101 433 201 404 69"
        stroke="#fff"
        strokeDasharray="5 5"
        opacity=".7"
        fill="none"
      />
      {marks.map(([x, y, dx, dy], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r="11" fill="#fff" opacity=".18" />
          <circle r="6" fill="#ffce69" stroke="#144f43" strokeWidth="2" />
          <circle r="7" fill="none" stroke="#fff" strokeWidth="1.5" />
          <text
            x={dx}
            y={dy}
            fill="#fff"
            fontSize="13"
            fontWeight="600"
            stroke="#085c4c"
            strokeWidth="3"
            paintOrder="stroke"
          >
            P{i + 1}
          </text>
        </g>
      ))}
      <g transform="translate(692 64)" fill="#fff">
        <text textAnchor="middle" y="-23" fontSize="14" fontWeight="650">
          N
        </text>
        <circle r="17" stroke="white" fill="none" opacity=".55" />
        <path d="M0-18 9 15 0 8-9 15Z" />
        <path d="M0-12 6 10 0 5Z" fill="#186655" />
      </g>
    </svg>
  )
}
