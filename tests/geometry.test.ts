import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  azimuth,
  displayAngle,
  forward,
  inverse,
  traverse,
  coordinates,
  area,
} from '../src/geometry.ts'
import { examples } from '../src/projects.ts'
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9)
test('decimal and DMS bearings including carry', () => {
  for (const a of ['42.5', '42.5°', '42:30:00', '42°30′00″']) assert.equal(azimuth(a), 42.5)
  close(azimuth('0:0:0.5'), 1 / 7200)
  assert.equal(displayAngle(359.999999999), '0.000000° / 0°00′00.00″')
  for (const a of [
    '',
    '360',
    '-1',
    '-0:1:1',
    '0:60:00',
    '1:22:60',
    '2:3',
    '12.5:0:0',
    '1e2',
    'Infinity',
    'x',
    '0:0:',
    '30°60′00″',
  ])
    assert.throws(() => azimuth(a))
})
test('forward cardinal directions and inverse in all quadrants', () => {
  for (const [a, de, dn] of [
    [0, 0, 5],
    [90, 5, 0],
    [180, 0, -5],
    [270, -5, 0],
    [36.86989764584402, 3, 4],
    [135, Math.sqrt(12.5), -Math.sqrt(12.5)],
    [225, -Math.sqrt(12.5), -Math.sqrt(12.5)],
    [315, -Math.sqrt(12.5), Math.sqrt(12.5)],
  ]) {
    const f = forward(5, a)
    close(f.de, de)
    close(f.dn, dn)
    close(inverse(de, dn).a, a)
    close(inverse(de, dn).length, 5)
  }
  assert.throws(() => inverse(0, 0))
  assert.throws(() => forward(-2, 100))
  assert.throws(() => forward(1, 360))
})
const meta = { e0: '-1', n0: '100' }
test('common start, inverse 3-4-5 triangle and forward DMS', () => {
  const r = coordinates(meta, [
    { station: 'Q', e: '2', n: '104' },
    { station: 'X', distance: '2', bearing: '90:0:0' },
  ])
  assert.deepEqual(r.values[0], ['2.000', '104.000', '5.000', '36.869898° / 36°52′11.63″'])
  assert.deepEqual(r.values[1].slice(0, 2), ['1.000', '100.000'])
  assert.throws(() => coordinates(meta, [{ station: 'X', e: '0', distance: '3' }]))
})
test('Bowditch proportions, raw closure and non-destructive adjustment', () => {
  const p = examples()[1],
    orig = structuredClone(p)
  const raw = traverse(p.meta, p.rows)
  assert.equal(raw.plot?.at(-1)?.e, 500.04)
  assert.equal(raw.metrics[3][1], '1 : 6999.0')
  const adjusted = traverse(p.meta, p.rows, true)
  assert.equal(adjusted.values[0][5], '-0.00857')
  close(adjusted.plot!.at(-1)!.e, 500)
  close(adjusted.plot!.at(-1)!.n, 1000)
  assert.deepEqual(p, orig)
  p.rows[3].distance = '80'
  assert.equal(traverse(meta, p.rows).metrics[3][1], '≈ 0 error')
  assert.throws(() => traverse(meta, p.rows.slice(0, 2)))
  p.rows[0].distance = '0'
  assert.throws(() => traverse(meta, p.rows))
})
function polygon(pts: number[][]) {
  return area(
    {},
    pts.map(([e, n], i) => ({ station: String(i), e: String(e), n: String(n) })),
  )
}
test('translated 3-4-5 triangle, both orders, concave parcel', () => {
  const t = [
    [9000000, 8000000],
    [9000003, 8000000],
    [9000000, 8000004],
  ]
  assert.equal(polygon(t).metrics[0][1], '6.000 m²')
  assert.equal(polygon(t.reverse()).metrics[2][1], '12.000 m')
  assert.equal(
    polygon([
      [0, 0],
      [5, 0],
      [5, 5],
      [2, 2],
      [0, 5],
    ]).metrics[0][1],
    '17.500 m²',
  )
})
test('reject degenerate, crossing, touching and duplicate boundaries', () => {
  for (const pts of [
    [],
    [
      [0, 0],
      [1, 1],
      [2, 2],
    ],
    [
      [0, 0],
      [4, 4],
      [0, 4],
      [4, 0],
    ],
    [
      [0, 0],
      [4, 0],
      [2, 0],
      [3, 2],
    ],
    [
      [0, 0],
      [3, 0],
      [3, 3],
      [1, 0],
      [0, 3],
    ],
    [
      [0, 0],
      [1, 1],
      [1, 0],
      [0, 0],
    ],
  ])
    assert.throws(() => polygon(pts))
})
test('two-axis closure, proportional corrections, collinear and repeated station rejection', () => {
  const legs = [
    { station: 'A', bearing: '0', distance: '4' },
    { station: 'B', bearing: '90', distance: '3' },
    { station: 'C', bearing: '180', distance: '3' },
    { station: 'D', bearing: '270', distance: '4' },
  ]
  const r = traverse(meta, legs, true)
  assert.equal(r.metrics[1][1], '-1.00000 / 1.00000')
  assert.equal(r.metrics[2][1], '1.41421 m')
  assert.deepEqual(r.values[0].slice(5, 7), ['0.28571', '-0.28571'])
  close(r.plot!.at(-1)!.n, 100)
  close(r.plot!.at(-1)!.e, -1)
  assert.throws(() =>
    traverse(
      meta,
      legs.map((r) => ({ ...r, bearing: '15' })),
    ),
  )
  assert.throws(() => traverse(meta, [...legs, legs[0]]))
})
