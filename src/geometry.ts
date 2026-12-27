import { fmt, metres, labelOf, numberOf, type Result, type Row, type Point } from './core.ts'
const rad = Math.PI / 180

export function azimuth(raw: string, field = 'Bearing') {
  const s = (raw ?? '').trim()
  const dms =
    s.match(/^(\d+)\s*:\s*(\d+)\s*:\s*(\d+(?:\.\d+)?)$/) ??
    s.match(/^(\d+)\s*°\s*(\d+)\s*['′]\s*(\d+(?:\.\d+)?)\s*["″]$/)
  let a: number
  if (dms) {
    const [, d, m, sec] = dms.map(Number)
    if (m >= 60 || sec >= 60) throw Error(field + ' minutes and seconds must be below 60.')
    a = d + m / 60 + sec / 3600
  } else {
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)\s*°?$/.test(s))
      throw Error(field + ' needs decimal degrees or D:M:S.')
    a = Number(s.replace('°', ''))
  }
  if (a < 0 || a >= 360) throw Error(field + ' must be in [0°, 360°).')
  return a
}
export function displayAngle(a: number) {
  const t = Math.round(a * 360000) % 129600000
  const d = Math.floor(t / 360000),
    m = Math.floor((t % 360000) / 6000),
    s = (t % 6000) / 100
  return (
    fmt(Number(a.toFixed(6)) % 360, 6) +
    '° / ' +
    d +
    '°' +
    String(m).padStart(2, '0') +
    '′' +
    s.toFixed(2).padStart(5, '0') +
    '″'
  )
}
export function forward(distance: number, a: number) {
  if (!Number.isFinite(distance) || distance <= 0) throw Error('Distance must be positive.')
  if (!Number.isFinite(a) || a < 0 || a >= 360) throw Error('Invalid bearing.')
  return {
    de: a % 180 === 0 ? 0 : distance * Math.sin(a * rad),
    dn: a % 180 === 90 ? 0 : distance * Math.cos(a * rad),
  }
}
export function inverse(de: number, dn: number) {
  const length = Math.hypot(de, dn)
  if (!Number.isFinite(length) || length === 0)
    throw Error('Bearing is undefined at coincident points. Check coordinates.')
  const a = (Math.atan2(de, dn) / rad + 360) % 360
  return { length, a }
}
function origin(meta: Row) {
  return { e: numberOf(meta.e0, 'Start easting'), n: numberOf(meta.n0, 'Start northing') }
}
function leg(r: Row, i: number) {
  const prefix = 'Row ' + (i + 1) + ' '
  const a = azimuth(r.bearing, prefix + 'bearing'),
    length = numberOf(r.distance, prefix + 'distance', 0)
  if (!length) throw Error(prefix + 'distance must be positive.')
  return { a, length, ...forward(length, a) }
}
export const coordinateColumns = [
  'Result E (m)',
  'Result N (m)',
  'Distance (m)',
  'Bearing (DD / DMS)',
]
export const traverseColumns = ['To', 'ΔE (m)', 'ΔN (m)', 'Raw E (m)', 'Raw N (m)']
export const areaColumns = ['To', 'Side (m)', 'Cross term (m²)']
export function coordinates(meta: Row, rows: Row[]): Result {
  const start = origin(meta)
  if (!rows.length) throw Error('Add a target point.')
  const steps: string[] = [],
    values: string[][] = []
  rows.forEach((r, i) => {
    const name = labelOf(r, i)
    let de, dn, a, length, e, n
    if (r.e?.trim() || r.n?.trim()) {
      if (r.bearing?.trim() || r.distance?.trim())
        throw Error(
          'Row ' + (i + 1) + ' needs either E and N or distance and bearing. Clear the other pair.',
        )
      e = numberOf(r.e, name + ' easting')
      n = numberOf(r.n, name + ' northing')
      de = e - start.e
      dn = n - start.n
      ;({ length, a } = inverse(de, dn))
      steps.push(
        name +
          ' · ΔE = ' +
          e +
          ' − (' +
          start.e +
          ') = ' +
          metres(de) +
          ', ΔN = ' +
          n +
          ' − (' +
          start.n +
          ') = ' +
          metres(dn) +
          '. D = √(ΔE² + ΔN²) = ' +
          metres(length) +
          '. atan2(ΔE, ΔN) normalized = ' +
          displayAngle(a),
      )
    } else {
      ;({ de, dn, a, length } = leg(r, i))
      e = start.e + de
      n = start.n + dn
      steps.push(
        name +
          ' · ' +
          displayAngle(a) +
          '. E = ' +
          start.e +
          ' + ' +
          length +
          ' sin θ = ' +
          metres(e) +
          '. N = ' +
          start.n +
          ' + ' +
          length +
          ' cos θ = ' +
          metres(n),
      )
    }
    values.push([fmt(e), fmt(n), fmt(length), displayAngle(a)])
  })
  const last = values.at(-1)!
  return {
    columns: coordinateColumns,
    values,
    steps,
    metrics: [
      ['Last E / N (m)', last[0] + ' / ' + last[1]],
      ['Last distance', last[2] + ' m'],
      ['Last bearing', last[3]],
    ],
  }
}
export function traverse(meta: Row, rows: Row[], adjust = false): Result {
  const start = origin(meta)
  const legs = rows.map((r, i) => ({ ...leg(r, i), label: labelOf(r, i) }))
  if (legs.length < 3) throw Error('A closed traverse needs at least three legs.')
  if (new Set(legs.map((l) => l.label)).size < legs.length)
    throw Error('Use unique departure stations. The last leg returns to the first.')
  if (legs.every((l) => (l.a - legs[0].a) % 180 === 0))
    throw Error('All legs are collinear. Check bearings before calculating a closed traverse.')
  const sum = (key: 'de' | 'dn' | 'length') => legs.reduce((s, l) => s + l[key], 0)
  const fe = sum('de'),
    fn = sum('dn'),
    total = sum('length'),
    f = Math.hypot(fe, fn)
  const ratio = f < total * 1e-14 ? '≈ 0 error' : '1 : ' + fmt(total / f, 1)
  const steps: string[] = [],
    values: string[][] = []
  const plot: Point[] = [{ ...start, label: legs[0].label }]
  let e = start.e,
    n = start.n,
    ae = e,
    an = n
  const corrections: string[] = []
  legs.forEach(({ label, a, length, de, dn }, i) => {
    const to = legs[(i + 1) % legs.length].label
    e += de
    n += dn
    const ce = (-fe * length) / total,
      cn = (-fn * length) / total
    ae += de + ce
    an += dn + cn
    values.push([
      to,
      fmt(de),
      fmt(dn),
      fmt(e),
      fmt(n),
      ...(adjust ? [fmt(ce, 5), fmt(cn, 5), fmt(ae), fmt(an)] : []),
    ])
    steps.push(
      label +
        ' → ' +
        to +
        ' · θ = ' +
        displayAngle(a) +
        '. ΔE = ' +
        length +
        ' sin θ = ' +
        metres(de) +
        ', ΔN = ' +
        length +
        ' cos θ = ' +
        metres(dn) +
        '.',
    )
    if (adjust)
      corrections.push(
        label +
          ' → ' +
          to +
          ' · (cE, cN) = −(' +
          fmt(fe, 5) +
          ', ' +
          fmt(fn, 5) +
          ') × ' +
          length +
          ' / ' +
          fmt(total) +
          ' = (' +
          fmt(ce, 5) +
          ', ' +
          fmt(cn, 5) +
          ') m. Adjusted end = (' +
          fmt(ae) +
          ', ' +
          fmt(an) +
          ') m.',
      )
    plot.push({
      label: i === legs.length - 1 ? to + '′' : to,
      e: adjust ? ae : e,
      n: adjust ? an : n,
    })
  })
  steps.push(
    'fE = ΣΔE = ' +
      fmt(fe, 6) +
      ' m, fN = ΣΔN = ' +
      fmt(fn, 6) +
      ' m. Linear misclosure = √(fE² + fN²) = ' +
      fmt(f, 6) +
      ' m. Relative precision = 1 : (ΣL / f) for f > 0.',
    ...corrections,
  )
  return {
    columns: [
      ...traverseColumns,
      ...(adjust ? ['cE (m)', 'cN (m)', 'Adj. E (m)', 'Adj. N (m)'] : []),
    ],
    values,
    steps,
    plot,
    metrics: [
      ['Length', metres(total)],
      ['Raw fE / fN (m)', fmt(fe, 5) + ' / ' + fmt(fn, 5)],
      ['Misclosure', fmt(f, 5) + ' m'],
      ['Relative precision', ratio],
    ],
    warning: true,
    message: adjust
      ? 'Bowditch preview. Check raw closure and suitability independently. Observations are unchanged.'
      : 'Check for blunders, angular errors and allowable closure before adjustment. No tolerance has been assumed.',
  }
}

function turn(a: Point, b: Point, c: Point) {
  return (b.e - a.e) * (c.n - a.n) - (b.n - a.n) * (c.e - a.e)
}
function intersects(a: Point, b: Point, c: Point, d: Point) {
  const overlaps = (k: 'e' | 'n') =>
    Math.max(Math.min(a[k], b[k]), Math.min(c[k], d[k])) <=
    Math.min(Math.max(a[k], b[k]), Math.max(c[k], d[k]))
  return (
    overlaps('e') &&
    overlaps('n') &&
    turn(a, b, c) * turn(a, b, d) <= 0 &&
    turn(c, d, a) * turn(c, d, b) <= 0
  )
}
export function area(_: Row, rows: Row[]): Result {
  const pts = rows.map((r, i) => ({
    e: numberOf(r.e, 'Row ' + (i + 1) + ' easting'),
    n: numberOf(r.n, 'Row ' + (i + 1) + ' northing'),
    label: labelOf(r, i),
  }))
  const count = pts.length
  if (count < 3) throw Error('Enter at least three boundary vertices.')
  if (new Set(pts.map((p) => p.e + ',' + p.n)).size !== count)
    throw Error('Duplicate vertex. Enter each point once, including the start.')
  if (new Set(pts.map((p) => p.label)).size !== count)
    throw Error('Use a unique name for each vertex.')
  const values: string[][] = [],
    steps = [
      'Subtract the first vertex from every point before applying the shoelace formula to reduce rounding error.',
    ]
  let twice = 0,
    perimeter = 0
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % count],
      c = pts[(i + 2) % count]
    if (turn(a, b, c) === 0 && (a.e - b.e) * (c.e - b.e) + (a.n - b.n) * (c.n - b.n) > 0)
      throw Error('Overlapping edges at ' + b.label + '.')
    for (let j = i + 2; j < count; j++) {
      if (!i && j === count - 1) continue
      if (intersects(a, b, pts[j], pts[(j + 1) % count]))
        throw Error(
          'Edges cross or touch. Check the boundary order at ' +
            a.label +
            ' and ' +
            pts[j].label +
            '.',
        )
    }
    const term = turn(pts[0], a, b),
      len = Math.hypot(a.e - b.e, a.n - b.n)
    twice += term
    perimeter += len
    steps.push(
      a.label +
        ' → ' +
        b.label +
        ' · ' +
        fmt(a.e - pts[0].e) +
        ' × ' +
        fmt(b.n - pts[0].n) +
        ' − (' +
        fmt(a.n - pts[0].n) +
        ' × ' +
        fmt(b.e - pts[0].e) +
        ') = ' +
        fmt(term) +
        ' m²',
    )
    values.push([b.label, fmt(len), fmt(term)])
  })
  if (!twice) throw Error('Zero area. Check for collinear points.')
  const value = Math.abs(twice) / 2
  steps.push('Area = |' + fmt(twice) + '| / 2 = ' + fmt(value) + ' m².')
  return {
    columns: areaColumns,
    values,
    steps,
    plot: [...pts, pts[0]],
    metrics: [
      ['Area', fmt(value) + ' m²'],
      ['Hectares', fmt(value / 10000, 6) + ' ha'],
      ['Perimeter', metres(perimeter)],
      ['Order', twice > 0 ? 'Counterclockwise' : 'Clockwise'],
    ],
  }
}
