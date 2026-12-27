import type { Point } from './core'
import { metres } from './core'
export function Plot({ points, title }: { points: Point[]; title: string }) {
  const east = points.map((p) => p.e),
    north = points.map((p) => p.n)
  const left = Math.min(...east),
    top = Math.max(...north)
  const w = Math.max(...east) - left,
    h = top - Math.min(...north)
  const scale = Math.min(424 / (w || 1e-9), 225 / (h || 1e-9))
  const dots = points.map((p) => ({
    ...p,
    x: 310 + (p.e - left - w / 2) * scale,
    y: 160 - (p.n - top + h / 2) * scale,
  }))
  const last = dots.at(-1)!,
    start = dots[0]
  const near = Math.hypot(last.x - start.x, last.y - start.y) < 34
  return (
    <section className="panel setup">
      <h2>{title}</h2>
      <div className="plot">
        <svg viewBox="0 0 620 320" role="img" aria-label={title + ' with north up'}>
          <path d="M561 60l8-24 8 24-8-6Z" fill="#1e4345" />
          <text x="569" y="28" textAnchor="middle">
            N
          </text>
          <polyline
            points={dots.map((p) => p.x + ',' + p.y).join(' ')}
            fill={title.startsWith('Raw') ? 'none' : '#13ad8b1c'}
            stroke="#087560"
            strokeWidth="2.5"
          />
          <line
            x1={last.x}
            y1={last.y}
            x2={start.x}
            y2={start.y}
            stroke="#b64e1e"
            strokeDasharray="4 4"
            strokeWidth="2"
          />
          {dots.map(({ x, y, label, e, n }, i) => (
            <g key={i}>
              <title>{label + ' · E ' + metres(e) + ', N ' + metres(n)}</title>
              <circle cx={x} cy={y} r="5" fill="#087560" stroke="white" strokeWidth="2" />
              <text
                textAnchor="middle"
                x={x}
                y={y + (i === dots.length - 1 && near ? 23 : -12)}
                stroke="white"
                paintOrder="stroke"
                strokeWidth="4"
                strokeLinejoin="round"
              >
                {label === start.label && i > 0
                  ? ''
                  : label.length > 13
                    ? label.slice(0, 12) + '…'
                    : label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <small>
        Equal scale · North up · Metres
        {title.startsWith('Raw')
          ? ' · ′ marks the computed return. A small gap may be hidden by the marker.'
          : ''}
      </small>
    </section>
  )
}
