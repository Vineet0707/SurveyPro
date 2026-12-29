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

test('mixed record endings keep the last setting consistent and preserve quoted notes', () => {
  const header = 'station,bs,is,fs,remarks,method'
  const bm = 'BM,1.500,,,"Start ""A""' + '\r\n' + 'second line",hi'
  const cp = 'CP,0.800,,1.200,,hi'
  const end = 'END,,,1.600,,hi'
  for (const csv of [`${header}\n${bm}\n${cp}\n${end}\r\n`, `${header}\r\n${bm}\n${cp}\r${end}`]) {
    const project = parseCSV(csv, 'PhoneLevels')
    assert.equal(project.meta.method, 'hi')
    assert.equal(project.rows.length, 3)
    assert.equal(project.rows[0].remarks, 'Start "A"\r\nsecond line')
    assert.equal(project.rows[2].fs, '1.600')
    assert.throws(() => parseCSV(csv.replace(',,hi', ',,rise'), 'bad'), /Inconsistent method/)
  }
})
