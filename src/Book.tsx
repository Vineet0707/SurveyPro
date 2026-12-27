import { useState } from 'react'
import { Ellipsis, Plus, Trash2, Undo2, Download } from 'lucide-react'
import { download } from './csv'
import { Plot } from './Plot'
import { Icon } from './Artwork'
import { blank, specs, type Project } from './projects'
import type { Result } from './core'

export function Book({
  project: p,
  update,
  actions,
}: {
  project: Project
  update: (p: Project) => void
  actions: () => void
}) {
  const spec = specs[p.kind]
  const [undo, history] = useState<Project[]>([])
  const [adjust, setAdjust] = useState(false)
  function change(patch: Partial<Project>) {
    history((old) => [p, ...old.slice(0, 29)])
    setAdjust(false)
    update({ ...p, ...patch })
  }
  const setting = (key: string, value: string) => change({ meta: { ...p.meta, [key]: value } })
  let result: Result | undefined,
    error = ''
  try {
    result = spec.calculate(p.meta, p.rows, adjust)
  } catch (e) {
    error = (e as Error).message
  }
  const columns = result?.columns ?? spec.columns(p.meta)
  function append() {
    let next = p.rows.length,
      row = blank(p.kind, next)
    const names = new Set(p.rows.map((r) => r.station?.trim()))
    while (names.has(row.station)) row = blank(p.kind, ++next)
    change({ rows: [...p.rows, row] })
    requestAnimationFrame(() =>
      document.querySelector<HTMLInputElement>('tbody tr:last-child input')?.focus(),
    )
  }
  return (
    <article className={p.kind}>
      <div className="between wrap">
        <div className="line">
          <span className="tile">
            <Icon kind={p.kind} />
          </span>
          <div>
            <h1>{p.name}</h1>
            <small>
              {p.kind}
              {p.location ? ' · ' + p.location : ''}
            </small>
          </div>
        </div>
        <div className="line">
          <button className="secondary" disabled={!p.rows.length} onClick={() => download(p)}>
            <Download />
            Export CSV
          </button>
          <button className="icon" onClick={actions} aria-label="Project actions">
            <Ellipsis />
          </button>
        </div>
      </div>
      <section className="panel setup">
        {spec.settings.length > 0 && (
          <div className="fields">
            {p.kind === 'Levelling' && (
              <label>
                Method
                <select value={p.meta.method} onChange={(e) => setting('method', e.target.value)}>
                  <option value="hi">Height of instrument</option>
                  <option value="rise">Rise and fall</option>
                </select>
              </label>
            )}
            {spec.settings.map(([k, title]) => (
              <label key={k}>
                {title}
                <input
                  value={p.meta[k] ?? ''}
                  onChange={(e) => setting(k, e.target.value)}
                  inputMode="text"
                />
              </label>
            ))}
          </div>
        )}
        <p style={p.kind === 'Area' ? { margin: 0 } : undefined}>{spec.hint}</p>
      </section>
      <section className="panel field">
        <div className="between">
          <h2>Field book</h2>
          <button
            className="link"
            disabled={!undo.length}
            onClick={() => {
              update({ ...p, meta: undo[0].meta, rows: undo[0].rows })
              history(undo.slice(1))
              setAdjust(false)
            }}
          >
            <Undo2 /> Undo
          </button>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>#</th>
                {spec.fields.map(([k, t]) => (
                  <th key={k}>{t}</th>
                ))}
                {columns.map((t) => (
                  <th key={t}>{t}</th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {p.rows.map((row, i) => (
                <tr key={i}>
                  <td className="index">
                    <span>Observation </span>
                    {i + 1}
                  </td>
                  {spec.fields.map(([key, label, format]) => (
                    <td data-label={label} key={key}>
                      <input
                        aria-label={label + ' row ' + (i + 1)}
                        inputMode={format || key === 'n' || key === 'e' ? 'text' : 'decimal'}
                        value={row[key] ?? ''}
                        onChange={(e) =>
                          change({
                            rows: p.rows.map((r, j) =>
                              i === j ? { ...r, [key]: e.target.value } : r,
                            ),
                          })
                        }
                      />
                    </td>
                  ))}
                  {columns.map((header, j) => (
                    <td className="value" data-label={header} key={j}>
                      {result?.values[i][j] ?? '—'}
                    </td>
                  ))}
                  <td className="remove">
                    <button
                      className="icon danger"
                      aria-label={'Delete row ' + (i + 1)}
                      onClick={() => change({ rows: p.rows.filter((_, j) => i !== j) })}
                    >
                      <Trash2 />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="line">
          <button className="secondary" disabled={p.rows.length >= 1000} onClick={append}>
            <Plus />
            Add row
          </button>
          <small>{p.rows.length} / 1000</small>
        </div>
      </section>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
      {result && (
        <>
          <section className="panel setup">
            <div className="between wrap">
              <h2>Results</h2>
              <button className="link" onClick={() => download(p, result)}>
                <Download />
                Results CSV
              </button>
            </div>
            <div className="metrics">
              {result.metrics.map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            {result.message && <p className={result.warning ? 'warn' : ''}>{result.message}</p>}
            {p.kind === 'Traverse' && (
              <button
                className="primary"
                style={{ marginTop: 15 }}
                onClick={() => setAdjust(!adjust)}
              >
                {adjust ? 'Show raw traverse' : 'Preview Bowditch adjustment'}
              </button>
            )}
          </section>
          {result.plot && (
            <Plot
              points={result.plot}
              title={
                p.kind === 'Area'
                  ? 'Boundary plot'
                  : adjust
                    ? 'Bowditch adjusted traverse'
                    : 'Raw traverse'
              }
            />
          )}
        </>
      )}
      <details className="panel setup">
        <summary>Formulas and calculations</summary>
        <p>{spec.formula}</p>
        <ol>
          {result?.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
        <small>
          Intermediate values are rounded for display. Independently verify formulas, inputs and
          applicable tolerances before using results in the field.
        </small>
      </details>
    </article>
  )
}
