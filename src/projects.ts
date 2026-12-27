import type { Row, Field, Result } from './core.ts'
import {
  traverse,
  coordinates,
  area,
  coordinateColumns,
  traverseColumns,
  areaColumns,
} from './geometry.ts'
import { level, levelColumns } from './level.ts'

export const kinds = ['Levelling', 'Traverse', 'Coordinates', 'Area'] as const
export type Kind = (typeof kinds)[number]
export type Project = {
  id: string
  name: string
  location: string
  kind: Kind
  modified: number
  sample?: boolean
  meta: Row
  rows: Row[]
}
export type Spec = {
  columns: (meta: Row) => string[]
  description: string
  fields: Field[]
  settings: Field[]
  hint: string
  formula: string
  calculate: (meta: Row, rows: Row[], adjust?: boolean) => Result
}
export const station: Field = ['station', 'Station', 'text']
const start: Field[] = [
  ['e0', 'Start easting (m)'],
  ['n0', 'Start northing (m)'],
]
const polar: Field[] = [
  ['distance', 'Length (m)'],
  ['bearing', 'Bearing (°)', 'angle'],
]
const xy: Field[] = [
  ['e', 'Easting (m)'],
  ['n', 'Northing (m)'],
]
const angles =
  ' Use horizontal metres and clockwise bearings from grid north, 0° to <360°. Enter 42.5 or 42:30:00 (D:M:S).'
export const specs: Record<Kind, Spec> = {
  Levelling: {
    columns: (m) => levelColumns(m.method === 'rise'),
    description: 'Height of instrument and rise & fall methods',
    fields: [
      station,
      ['bs', 'BS (m)'],
      ['is', 'IS (m)'],
      ['fs', 'FS (m)'],
      ['remarks', 'Remarks', 'text'],
    ],
    settings: [
      ['start', 'Benchmark RL (m)'],
      ['end', 'Closing RL (m) · optional'],
    ],
    hint: 'Begin with a known benchmark (BM) reduced level (RL) and a back sight (BS). Enter intermediate sights (IS) alone. At a change point (CP), book the old fore sight (FS) and new BS on the same row. Finish with FS alone.',
    formula:
      'HI = RL + BS. Next RL = HI − IS or FS. Rise or fall = previous reading − current reading within a setup. Add the signed change to the previous RL. Check ΣBS − ΣFS = Σrise − Σfall = last RL − first RL.',
    calculate: level,
  },
  Traverse: {
    columns: () => traverseColumns,
    description: 'Closed traverse and Bowditch adjustment',
    fields: [['station', 'From', 'text'], ...polar],
    settings: start,
    calculate: traverse,
    hint:
      'Enter each leg from its departure station in order. The last leg must return to the first station.' +
      angles,
    formula:
      'ΔE = L sin θ, ΔN = L cos θ. Add each increment to the preceding point. Misclosure f = √((ΣΔE)² + (ΣΔN)²). Bowditch adds −(ΣΔE, ΣΔN) × L / ΣL to each increment. Assumes comparable angular and distance precision and bearings already checked for angular closure.',
  },
  Coordinates: {
    columns: () => coordinateColumns,
    description: 'Distance, bearing and point coordinates',
    fields: [station, ...xy, ...polar],
    settings: start,
    calculate: coordinates,
    hint:
      'From the same start for every row, enter either target E and N or length and bearing. Leave the other pair blank.' +
      angles,
    formula:
      'Forward E = E₀ + D sin θ, N = N₀ + D cos θ. Inverse D = √(ΔE² + ΔN²), θ = atan2(ΔE, ΔN) in degrees, wrapped to [0°, 360°).',
  },
  Area: {
    columns: () => areaColumns,
    description: 'Polygon area from surveyed coordinates',
    fields: [station, ...xy],
    settings: [],
    calculate: area,
    hint: 'Enter unique vertices in boundary order. The closing edge is included automatically. Use one simple polygon without holes.',
    formula:
      'Shoelace area = ½ |Σ(EᵢNᵢ₊₁ − NᵢEᵢ₊₁)|. The last vertex connects to the first. Perimeter is the sum of the horizontal edge lengths. 1 ha = 10,000 m².',
  },
}
export function blank(kind: Kind, index: number): Row {
  return {
    station:
      kind === 'Levelling' && index === 0
        ? 'BM1'
        : 'P' + (kind === 'Levelling' ? index : index + 1),
  }
}
export function projectId() {
  // A LAN development URL might not be a secure context.
  return (
    crypto.randomUUID?.() ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('')
  )
}
export function create(kind: Kind, name: string, location = ''): Project {
  return {
    id: projectId(),
    name,
    location,
    kind,
    modified: Date.now(),
    meta: kind === 'Levelling' ? { method: 'hi' } : {},
    rows: [blank(kind, 0)],
  }
}
export function examples(): Project[] {
  const demo = (kind: Kind, name: string, location: string, meta: Row, rows: Row[]): Project => ({
    ...create(kind, name, location),
    sample: true,
    meta,
    rows,
  })
  return [
    demo(
      'Levelling',
      'Campus Road Profile',
      'North Campus',
      { method: 'hi', start: '100', end: '99.48' },
      [
        { station: 'BM1', bs: '1.500', remarks: 'Benchmark' },
        { station: 'P1', is: '1.850' },
        { station: 'P2', is: '2.000' },
        { station: 'CP1', fs: '1.200', bs: '0.800' },
        { station: 'P3', is: '1.250' },
        { station: 'BM2', fs: '1.600' },
      ],
    ),
    demo('Traverse', 'Site Boundary Survey', 'West Block', { e0: '500', n0: '1000' }, [
      { station: 'A', distance: '60', bearing: '0' },
      { station: 'B', distance: '80', bearing: '90:00:00' },
      { station: 'C', distance: '60', bearing: '180' },
      { station: 'D', distance: '79.96', bearing: '270' },
    ]),
    demo('Area', 'Plot Area Calculation', 'Sector 12', {}, [
      { station: 'A', e: '0', n: '0' },
      { station: 'B', e: '40', n: '0' },
      { station: 'C', e: '40', n: '20' },
      { station: 'D', e: '25', n: '30' },
      { station: 'E', e: '0', n: '30' },
    ]),
  ]
}
