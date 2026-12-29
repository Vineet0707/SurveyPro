import { android, saveAndroidCsv } from './android.ts'
import Papa from 'papaparse'
import { create, kinds, specs, type Project } from './projects.ts'
import type { Result, Row } from './core.ts'

const rawKeys = (p: Project) => specs[p.kind].fields.map((f) => f[0])
const configKeys = (p: Project) => [
  ...specs[p.kind].settings.map((f) => f[0]),
  ...(p.kind === 'Levelling' ? ['method'] : []),
]
// Prefix spreadsheet formulas and literal leading apostrophes reversibly in our own files.
function safe(value: string) {
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return value
  return /^\s*[=+@\-'＝＋＠－]|^[\t\r\n]/.test(value) ? "'" + value : value
}
const encode = (table: string[][]) =>
  Papa.unparse(
    table.map((row) => row.map(safe)),
    { newline: '\r\n' },
  )
export function observations(p: Project) {
  const fields = rawKeys(p),
    settings = configKeys(p)
  const info = ['surveypro', 'project', 'location', ...settings]
  return encode([
    [...fields, ...info],
    ...p.rows.map((r) => [
      ...fields.map((k) => r[k] ?? ''),
      '1',
      p.name,
      p.location,
      ...settings.map((k) => p.meta[k] ?? ''),
    ]),
  ])
}
export function report(p: Project, result: Result) {
  const fields = rawKeys(p)
  return encode([
    [...fields, ...result.columns],
    ...p.rows.map((r, i) => [...fields.map((k) => r[k] ?? ''), ...result.values[i]]),
    [],
    ['Project', p.name],
    ['Location', p.location],
    ['Type', p.kind],
    ...configKeys(p).map((k) => [k, p.meta[k] ?? '']),
    [],
    ...result.metrics,
    [],
    [specs[p.kind].formula],
    ...result.steps.map((s) => [s]),
    [result.message ?? ''],
    ['Rounded values. Verify independently before field use.'],
  ])
}
// Papa Parse chooses a single record separator. Convert CR and CRLF outside
// quoted fields only, preserving multiline observations exactly.
function normalizeRecords(text: string) {
  if (!text.includes('\r')) return text
  let quoted = false
  let start = 0
  const parts: string[] = []
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') {
      if (quoted && text[i + 1] === '"') i++
      else if (quoted || i === 0 || ',\r\n'.includes(text[i - 1])) quoted = !quoted
    } else if (!quoted && text[i] === '\r') {
      parts.push(text.slice(start, i), '\n')
      if (text[i + 1] === '\n') i++
      start = i + 1
    }
  }
  return parts.join('') + text.slice(start)
}
export function parseCSV(text: string, name: string) {
  const parsed = Papa.parse<string[]>(normalizeRecords(text.replace(/^\uFEFF/, '')), {
    newline: '\n',
    delimiter: ',',
    skipEmptyLines: true,
  })
  if (parsed.errors.length) throw Error('CSV syntax error. ' + parsed.errors[0].message)
  const [head, ...data] = parsed.data
  if (!head || !data.length || data.length > 1000)
    throw Error('Include a header and 1–1000 observations.')
  const keys = head.map((s) => s.trim().toLowerCase())
  if (new Set(keys).size !== keys.length || keys.includes(''))
    throw Error('Headers must be unique and non-empty.')
  const kind = [...kinds]
    .sort((a, b) => specs[b].fields.length - specs[a].fields.length)
    .find((k) => specs[k].fields.every(([field]) => field === 'remarks' || keys.includes(field)))
  if (!kind) throw Error('Unknown headers. Use one of the field-book templates below.')
  const p = create(kind, name.trim() || 'Imported project')
  const fields = rawKeys(p),
    config = configKeys(p),
    meta = ['project', 'location', 'surveypro', ...config]
  const unknown = keys.filter((k) => ![...fields, ...meta].includes(k))
  if (unknown.length)
    throw Error('Unexpected columns. Check ' + unknown.join(', ') + '. Import observations only.')
  const records = data.map((row, i) => {
    if (row.length !== keys.length)
      throw Error('CSV row ' + (i + 2) + ' has the wrong number of cells.')
    if (keys.includes('surveypro') && row[keys.indexOf('surveypro')] !== '1')
      throw Error('Unsupported SurveyPro CSV version.')
    return Object.fromEntries(
      row.map((v, j) => [
        keys[j],
        keys.includes('surveypro') && v.startsWith("'") ? v.slice(1) : v,
      ]),
    ) as Row
  })
  for (const k of meta) {
    const values = new Set(records.map((r) => r[k]).filter((v) => v?.trim()))
    if (values.size > 1) throw Error('Inconsistent ' + k + ' values. Import one project at a time.')
    if (!values.size) continue
    const [v] = values
    if (k === 'project') p.name = v
    else if (k === 'location') p.location = v
    else if (config.includes(k)) p.meta[k] = v
  }
  if (kind === 'Levelling' && !['hi', 'rise'].includes(p.meta.method))
    throw Error('Method must be hi or rise.')
  p.rows = records.map((row) => Object.fromEntries(fields.map((k) => [k, row[k] ?? ''])))
  return p
}
export function download(p: Project, result?: Result) {
  const text = '\uFEFF' + (result ? report(p, result) : observations(p))
  const filename =
    p.name.replace(/[^\p{L}\p{N} _-]/gu, '_').slice(0, 80) +
    (result ? ' results' : ' observations') +
    '.csv'
  if (android) return saveAndroidCsv(filename, text)
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.download = filename
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
