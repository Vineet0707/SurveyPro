import { test } from 'node:test'
import assert from 'node:assert/strict'
import { examples, create } from '../src/projects.ts'
import { parseCSV, observations } from '../src/csv.ts'

test('CSV round trip names, numbers, escaped text and all tools', () => {
  const coord = create('Coordinates', 'Test')
  coord.rows = [{ station: 'X', distance: '20', bearing: '90°00′00″' }]
  for (const p of [...examples(), coord]) {
    p.name = '=formula'
    p.location = "'Plot, 3"
    p.rows[0].station = 'Point, "B"'
    const csv = observations(p)
    assert.ok(csv.includes("'=formula"))
    assert.equal(observations(parseCSV(csv, 'unused')), csv)
  }
})
test('minimal external input and bad CSV', () => {
  assert.equal(parseCSV('station,bs,is,fs\na,1,,\nb,,,0', 'file').kind, 'Levelling')
  for (const invalid of [
    '',
    'a,b\n1,2',
    'station,bs,is,fs,bs\na,0,,,1',
    'station,e,n\na,2',
    'station,e,n,f\na,2,3,4',
    'station,e,n\n"oops,1,2',
    'station,e,n,project\na,2,3,u\nb,3,4,v',
  ])
    assert.throws(() => parseCSV(invalid, 'test'))
})
