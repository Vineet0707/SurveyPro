export type Row = Record<string, string>
export type Field = [key: string, label: string, format?: 'text' | 'angle']
export type Point = { e: number; n: number; label: string }
export interface Result {
  columns: string[]
  values: string[][]
  metrics: [string, string][]
  steps: string[]
  message?: string
  warning?: boolean
  plot?: Point[]
}
export function numberOf(value: string, name: string, min = -1e8) {
  const s = value?.trim()
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s || '') || !s)
    throw Error(name + ' needs a decimal number.')
  const n = Number(s)
  if (n < min || n > 1e8) throw Error(name + ' must be between ' + min + ' and 100000000.')
  return n
}
export function labelOf(row: Row, i: number) {
  const name = row.station?.trim()
  if (!name || name.length > 32 || /[\r\n]/.test(name))
    throw Error('Row ' + (i + 1) + ' needs a station name of 1–32 characters.')
  return name
}
export const fmt = (n: number, d = 3) =>
  Number(n.toFixed(d)) === 0 ? (0).toFixed(d) : n.toFixed(d)
export const metres = (n: number) => fmt(n) + ' m'
