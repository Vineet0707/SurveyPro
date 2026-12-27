import test from 'node:test'
import assert from 'node:assert/strict'
import { level } from '../src/level.ts'
import type { Row } from '../src/core.ts'
const rows: Row[] = [
  { station: 'BM', bs: '1.5' },
  { station: 'A', is: '2' },
  { station: 'CP', fs: '1.2', bs: '0.8' },
  { station: 'B', fs: '1.6' },
]
for (const method of ['hi', 'rise'])
  test(method + ' · multiple setups, independent closure', () => {
    const r = level({ method, start: '100', end: '99.48' }, rows)
    assert.deepEqual(
      r.values.map((x) => x.at(-2)),
      ['100.000', '99.500', '100.300', '99.500'],
    )
    assert.deepEqual(
      r.metrics.map((x) => x[1]),
      ['99.500 m', '-0.500 m', 'Balanced', '0.02000 m'],
    )
    assert.equal(r.values[2][0], method === 'hi' ? '101.100' : '0.800')
  })
test('incomplete run, valid zeros and negative datum', () => {
  assert.equal(
    level({ start: '-1' }, [{ station: 'M', bs: '0' }] as Row[]).metrics[2][1],
    'Open run',
  )
  assert.equal(
    level({ start: '-1' }, [
      { station: 'M', bs: '0' },
      { station: 'N', fs: '0' },
    ] as Row[]).values[1][1],
    '-1.000',
  )
})
test('reject ambiguous, malformed or disconnected observations', () => {
  for (const change of [
    { bs: '-1' },
    { bs: 'x' },
    { fs: '1', bs: '' },
    { is: '2' },
    { bs: '' },
    { station: '' },
  ] as Row[])
    assert.throws(() => level({ start: '0' }, [{ ...rows[0], ...change }] as Row[]))
  for (const change of [
    { is: '1', bs: '2' },
    { fs: '3' },
    { bs: '3' },
    { is: '0', fs: '1' },
  ] as Row[])
    assert.throws(() => level({ start: '0' }, [rows[0], { station: 'X', ...change }, rows[3]]))
})
