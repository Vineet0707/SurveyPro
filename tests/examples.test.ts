import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCSV } from '../src/csv.ts'
import { kinds, specs } from '../src/projects.ts'
const expected = {
  Levelling: '99.500 m',
  Traverse: '279.960 m',
  Coordinates: '510.000 / 1000.000',
  Area: '6.000 m²',
}
for (const kind of kinds)
  test(kind + ' worked CSV example', () => {
    const p = parseCSV(readFileSync('examples/' + kind.toLowerCase() + '.csv', 'utf8'), 'example')
    assert.equal(p.kind, kind)
    assert.equal(specs[kind].calculate(p.meta, p.rows).metrics[0][1], expected[kind])
  })
