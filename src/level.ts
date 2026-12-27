import { fmt, metres, numberOf, labelOf, type Row, type Result } from './core.ts'

export const levelColumns = (rise: boolean) => [
  ...(rise ? ['Rise (m)', 'Fall (m)'] : ['HI (m)']),
  'RL (m)',
  'Point',
]
export function level(meta: Row, rows: Row[]): Result {
  const start = numberOf(meta.start, 'Benchmark RL')
  const end = meta.end?.trim() ? numberOf(meta.end, 'Closing RL') : null
  if (meta.method && !['hi', 'rise'].includes(meta.method)) throw Error('Unknown levelling method.')
  if (!rows.length) throw Error('Start with a benchmark and a back sight.')
  const riseMethod = meta.method === 'rise'
  let hi = start,
    rl = start,
    previous = 0,
    bsTotal = 0,
    fsTotal = 0,
    up = 0,
    down = 0,
    closed = false
  const values: string[][] = [],
    steps: string[] = []
  rows.forEach((row, i) => {
    const name = labelOf(row, i)
    const tag = 'Row ' + (i + 1) + ' (' + name + ')'
    const read = (key: string) =>
      row[key]?.trim() ? numberOf(row[key], tag + ' ' + key.toUpperCase(), 0) : null
    const bs = read('bs'),
      is = read('is'),
      fs = read('fs')
    if (i === 0 && (bs === null || is !== null || fs !== null))
      throw Error('Row 1 needs a BS only, on the starting benchmark.')
    if (i && !((is !== null && bs === null && fs === null) || (is === null && fs !== null)))
      throw Error(tag + ' needs IS alone, FS alone, or FS and BS together at a change point.')
    if (i < rows.length - 1 && fs !== null && bs === null)
      throw Error(tag + ' ends the run. Add a BS here to continue from this change point.')
    const sight = is ?? fs
    let rise = 0,
      fall = 0
    if (sight !== null) {
      const change = previous - sight
      rise = Math.max(0, change)
      fall = Math.max(0, -change)
      up += rise
      down += fall
      const before = rl
      rl = riseMethod ? before + change : hi - sight
      steps.push(
        name +
          ' · ' +
          (riseMethod
            ? 'Δh = ' +
              fmt(previous) +
              ' − ' +
              fmt(sight) +
              ' = ' +
              fmt(change) +
              ' m. RL = ' +
              fmt(before) +
              ' + (' +
              fmt(change) +
              ')'
            : 'RL = ' + fmt(hi) + ' − ' + fmt(sight)) +
          ' = ' +
          metres(rl),
      )
    }
    if (bs !== null) {
      hi = rl + bs
      steps.push(name + ' · HI = ' + fmt(rl) + ' + ' + fmt(bs) + ' = ' + metres(hi))
    }
    previous = bs ?? sight!
    bsTotal += bs ?? 0
    fsTotal += fs ?? 0
    closed = fs !== null && bs === null
    values.push([
      ...(riseMethod
        ? [rise ? fmt(rise) : '—', fall ? fmt(fall) : '—']
        : [bs !== null ? fmt(hi) : '—']),
      fmt(rl),
      !i ? 'BM' : is !== null ? 'IS' : bs !== null ? 'CP' : end === null ? 'End' : 'BM',
    ])
  })
  const diff = rl - start
  const ok = Math.abs(bsTotal - fsTotal - diff) < 1e-7 && Math.abs(up - down - diff) < 1e-7
  const metrics: Result['metrics'] = [
    ['Last RL', metres(rl)],
    ['Level change', metres(diff)],
    ['Arithmetic check', closed ? (ok ? 'Balanced' : 'Check failed') : 'Open run'],
  ]
  const error = end === null ? null : rl - end
  if (closed && error !== null) metrics.push(['Misclosure', fmt(error, 5) + ' m'])
  if (closed)
    steps.push(
      'ΣBS − ΣFS = ' + fmt(bsTotal) + ' − ' + fmt(fsTotal) + ' = ' + metres(bsTotal - fsTotal),
      'ΣRise − ΣFall = ' + fmt(up) + ' − ' + fmt(down) + ' = ' + metres(up - down),
      'Last RL − first RL = ' + fmt(rl) + ' − ' + fmt(start) + ' = ' + metres(diff),
    )
  if (closed && end !== null)
    steps.push(
      'Misclosure = calculated − known RL = ' +
        fmt(rl) +
        ' − ' +
        fmt(end) +
        ' = ' +
        fmt(rl - end, 5) +
        ' m',
    )
  return {
    columns: levelColumns(riseMethod),
    values,
    metrics,
    steps,
    warning: !closed || !ok || !!(error !== null && Math.abs(error) > 1e-7),
    message: !closed
      ? 'Run in progress. Finish with an FS alone to check the arithmetic.'
      : !ok
        ? 'Arithmetic check failed. Review readings and precision.'
        : 'Arithmetic balance checks the calculation only. ' +
          (end === null
            ? 'Enter a known closing RL to check field closure.'
            : 'Check the misclosure against your survey tolerance. No correction applied.'),
  }
}
