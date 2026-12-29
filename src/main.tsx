import { useState, useEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Ellipsis,
  FolderClosed,
  LayoutDashboard,
  PanelLeft,
  Plus,
  Search,
  Settings2,
  Upload,
  X,
  HardDrive,
  WifiOff,
  Menu,
  MapPin,
  Pencil,
  Trash2,
  Copy,
  Download,
  TriangleAlert,
} from 'lucide-react'
import '@fontsource-variable/inter'
import './style.css'
import { Icon, MapArt } from './Artwork'
import { projectId, create, examples, kinds, specs, type Project, type Kind } from './projects'
import { download, parseCSV } from './csv'
import { Book } from './Book'
import { android } from './android'
import { InstallGuide, useInstall } from './Install'

type DialogState =
  | { type: 'new' | 'import'; kind?: Kind }
  | { type: 'edit' | 'delete' | 'actions'; project: Project }
  | { type: 'guide' | 'settings' | 'install' }
const key = 'surveypro-v1'
function validRecord(r: unknown) {
  return (
    r !== null &&
    typeof r === 'object' &&
    !Array.isArray(r) &&
    Object.values(r).every((v) => typeof v === 'string')
  )
}
function validProject(p: Project) {
  return (
    p &&
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.location === 'string' &&
    kinds.includes(p.kind) &&
    Number.isFinite(p.modified) &&
    !isNaN(new Date(p.modified).getTime()) &&
    validRecord(p.meta) &&
    Array.isArray(p.rows) &&
    p.rows.every(validRecord)
  )
}
function read(): { projects: Project[]; error: string } {
  try {
    const data = localStorage.getItem(key)
    if (data === null) return { projects: examples(), error: '' }
    const projects: Project[] = JSON.parse(data)
    if (
      !Array.isArray(projects) ||
      !projects.every(validProject) ||
      new Set(projects.map((p) => p.id)).size !== projects.length
    )
      throw Error()
    return { projects, error: '' }
  } catch {
    return {
      projects: [],
      error:
        'Could not read saved projects. Storage is disabled to protect existing data. Export your work before closing.',
    }
  }
}
function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode
  close: () => void
  title: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog aria-label={title} ref={ref} onCancel={close}>
      <div className="between">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
function App() {
  const [initial] = useState(read)
  const install = useInstall()
  const [projects, setProjects] = useState(initial.projects)
  const [error, setError] = useState(initial.error)
  const [page, setPage] = useState<'Dashboard' | 'Projects' | string>('Dashboard')
  const [modal, show] = useState<DialogState | null>(null)
  const [drawer, toggle] = useState(false)
  const [search, find] = useState('')
  const [ready, cache] = useState(android),
    [online, connect] = useState(navigator.onLine)
  const [large, enlarge] = useState(() => {
    try {
      return localStorage.getItem('large') === 'yes'
    } catch {
      return false
    }
  })
  const [conflict, lock] = useState(false)
  useEffect(() => {
    const status = () => connect(navigator.onLine)
    window.addEventListener('online', status)
    window.addEventListener('offline', status)
    if (!android && import.meta.env.PROD && 'serviceWorker' in navigator)
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then(() => navigator.serviceWorker.ready)
        .then(() => cache(true))
        .catch(() => cache(false))
    const sync = (e: StorageEvent) => {
      if (e.key === key || e.key === null) {
        lock(true)
        setError(
          'Storage changed in another tab. Saving paused. Export any unsaved work and reload this page.',
        )
      }
    }
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('online', status)
      window.removeEventListener('offline', status)
      window.removeEventListener('storage', sync)
    }
  }, [])
  useEffect(() => {
    if (initial.error || conflict) return
    try {
      localStorage.setItem(key, JSON.stringify(projects))
      setError('')
    } catch {
      setError('Unable to save locally. Storage may be full. Export your work before leaving.')
    }
  }, [projects, initial.error, conflict])
  const project = projects.find((p) => p.id === page)
  const home = page === 'Dashboard'
  const dismiss = () => show(null)
  function go(next: string) {
    setPage(next)
    toggle(false)
    dismiss()
    find('')
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    if (!android) return
    window.surveyBack = () => {
      if (modal) dismiss()
      else if (drawer) toggle(false)
      else if (project) go('Projects')
      else if (!home) go('Dashboard')
      else return false
      return true
    }
    return () => {
      delete window.surveyBack
    }
  }, [modal, drawer, project, home])
  function save(p: Project) {
    setProjects((old) => [{ ...p, modified: Date.now() }, ...old.filter((a) => a.id !== p.id)])
  }
  function open(p: Project) {
    save(p)
    go(p.id)
  }
  function update(p: Project) {
    save({ ...p, sample: false })
  }
  const list = home
    ? projects.slice(0, 4)
    : projects.filter((p) =>
        (p.name + ' ' + p.location + ' ' + p.kind).toLowerCase().includes(search.toLowerCase()),
      )
  const add = (kind?: Kind) => {
    toggle(false)
    show({ type: 'new', kind })
  }
  const actions = (project: Project) => show({ type: 'actions', project })
  const settings = () => {
    toggle(false)
    show({ type: 'settings' })
  }
  const guide = () => {
    toggle(false)
    show({ type: 'guide' })
  }
  const addButton = (
    <button className="primary" onClick={() => add()}>
      <Plus />
      New project
    </button>
  )
  const importButton = (
    <button className="secondary" onClick={() => show({ type: 'import' })}>
      <Upload />
      Import CSV
    </button>
  )
  return (
    <div className={'shell ' + (drawer ? 'toggled ' : '') + (large ? 'large' : '')}>
      {drawer && (
        <button className="shade" aria-label="Close navigation" onClick={() => toggle(false)} />
      )}
      <aside>
        <button className="brand" onClick={() => go('Dashboard')}>
          <img src="./survey.svg" alt="" />
          SurveyPro
        </button>
        <nav>
          <button className={home ? 'active' : ''} onClick={() => go('Dashboard')}>
            <LayoutDashboard />
            Dashboard
          </button>
          <button className={page === 'Projects' ? 'active' : ''} onClick={() => go('Projects')}>
            <FolderClosed />
            Projects<span className="count">{projects.length}</span>
          </button>
          <h4>Survey tools</h4>
          {kinds.map((k) => (
            <button key={k} className={project?.kind === k ? 'active' : ''} onClick={() => add(k)}>
              <Icon kind={k} size={21} />
              {k}
            </button>
          ))}
        </nav>
        <div className="bottom">
          <button onClick={guide}>
            <BookOpen />
            Field guide
          </button>
          <button onClick={settings}>
            <Settings2 />
            Settings
          </button>
          <div className="device">
            <HardDrive />
            <div>
              <strong>Local storage</strong>
              <small>On this device</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="body">
        <header className="between">
          <div className="line">
            <button
              aria-label="Toggle navigation"
              className="icon menu"
              onClick={() => toggle(!drawer)}
            >
              <PanelLeft />
              <Menu />
            </button>
            <b className="sep" />
            {project ? (
              <>
                <button className="link" onClick={() => go('Projects')}>
                  Projects
                </button>
                <ChevronRight />
                {project.kind}
              </>
            ) : (
              <>
                <span className="pageName">{page}</span>
                <span className="mobileBrand">
                  <img src="./survey.svg" alt="" />
                  SurveyPro
                </span>
              </>
            )}
          </div>
          <div className="line status">
            {!android && !online ? (
              <>
                <WifiOff />
                Offline
              </>
            ) : ready ? (
              <>
                <i />
                Offline ready
              </>
            ) : (
              <>
                <i />
                Online
              </>
            )}
            <b className="sep" />
            <span>
              <CheckCircle2 />
              {error ? 'Save paused' : 'Saved locally'}
            </span>
          </div>
        </header>
        <main>
          {error && (
            <p className="warn" role="alert">
              {error}
            </p>
          )}
          {project ? (
            <Book key={page} project={project} update={update} actions={() => actions(project)} />
          ) : (
            <>
              {home ? (
                <>
                  <section className="hero">
                    <MapArt />
                    <div>
                      <h1>Survey workspace</h1>
                      <p>Manage your projects and run survey calculations.</p>
                      <div className="line">
                        {addButton}
                        {importButton}
                      </div>
                    </div>
                  </section>
                  <section>
                    <div className="between tool-heading">
                      <h2>Survey tools</h2>
                      {!android && !install.installed && (
                        <button
                          className="install-app"
                          aria-haspopup="dialog"
                          onClick={() => show({ type: 'install' })}
                        >
                          <Download aria-hidden /> Install app
                        </button>
                      )}
                    </div>
                    <div className="tools">
                      {kinds.map((k) => (
                        <button key={k} className={'tool panel ' + k} onClick={() => add(k)}>
                          <span className="between">
                            <span className="tile">
                              <Icon kind={k} size={30} />
                            </span>
                            <ArrowUpRight />
                          </span>
                          <strong>{k}</strong>
                          <span>{specs[k]?.description}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              ) : (
                <div className="between wrap">
                  <h1>Projects</h1>
                  <div className="line">
                    {importButton}
                    {addButton}
                  </div>
                </div>
              )}
              <section>
                <div className="between sectionHead">
                  {home ? (
                    <>
                      <h2>Recent projects</h2>
                      <button className="link" onClick={() => go('Projects')}>
                        View all <ArrowRight />
                      </button>
                    </>
                  ) : (
                    <label className="search">
                      <Search />
                      <input
                        aria-label="Search projects"
                        placeholder="Search projects"
                        value={search}
                        onChange={(e) => find(e.target.value)}
                      />
                    </label>
                  )}
                </div>
                <div className="panel projectList">
                  <div className="item headings">
                    <span>Project name</span>
                    <span>Survey type</span>
                    <span>Observations</span>
                    <span>Last modified</span>
                  </div>
                  {list.map((p) => (
                    <div className={'item ' + p.kind} key={p.id}>
                      <button className="projectName" onClick={() => go(p.id)}>
                        <span className="tile">
                          <Icon kind={p.kind} size={22} />
                        </span>
                        <span>
                          <strong>{p.name}</strong>
                          {p.sample && <small className="sample">Sample</small>}
                          {p.location && (
                            <small className="location">
                              <MapPin />
                              {p.location}
                            </small>
                          )}
                        </span>
                      </button>
                      <span className="type">{p.kind}</span>
                      <span>
                        {p.rows.length} {p.kind === 'Traverse' ? 'legs' : 'points'}
                      </span>
                      <time dateTime={new Date(p.modified).toISOString()}>
                        {new Date(p.modified).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </time>
                      <button
                        className="icon"
                        aria-label={'Actions for ' + p.name}
                        onClick={() => actions(p)}
                      >
                        <Ellipsis />
                      </button>
                    </div>
                  ))}
                  {!list.length && (
                    <div className="empty">
                      {search
                        ? 'No matching projects.'
                        : 'Create your first project or import a CSV to start.'}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
      {modal?.type === 'import' && <ImportForm close={dismiss} submit={open} />}
      {modal?.type === 'new' && <ProjectForm initial={modal.kind} close={dismiss} submit={open} />}
      {modal?.type === 'edit' && (
        <ProjectForm
          p={modal.project}
          close={dismiss}
          submit={(p) => {
            update(p)
            dismiss()
          }}
        />
      )}
      {modal?.type === 'actions' && (
        <Modal title={modal.project.name} close={dismiss}>
          <div className="options">
            <button onClick={() => show({ type: 'edit', project: modal.project })}>
              <Pencil />
              Edit project
            </button>
            <button
              onClick={() =>
                open({
                  ...modal.project,
                  id: projectId(),
                  name: modal.project.name + ' copy',
                  sample: false,
                })
              }
            >
              <Copy />
              Duplicate project
            </button>
            <button
              disabled={!modal.project.rows.length}
              onClick={() => {
                download(modal.project)
                dismiss()
              }}
            >
              <Download />
              Export CSV
            </button>
            <button
              className="danger"
              onClick={() => show({ type: 'delete', project: modal.project })}
            >
              <Trash2 />
              Delete project
            </button>
          </div>
        </Modal>
      )}
      {modal?.type === 'delete' && (
        <Modal title="Delete project?" close={dismiss}>
          <p>
            Remove “{modal.project.name}” and all its observations from this device? This cannot be
            undone.
          </p>
          <div className="buttons">
            <button className="secondary" onClick={dismiss}>
              Cancel
            </button>
            <button
              className="primary red"
              onClick={() => {
                setProjects((old) => old.filter((p) => p.id !== modal.project.id))
                if (project?.id === modal.project.id) go('Projects')
                dismiss()
              }}
            >
              Delete project
            </button>
          </div>
        </Modal>
      )}
      {modal?.type === 'guide' && (
        <Modal title="Field guide" close={dismiss}>
          <p>
            Use one local horizontal grid, metres and a consistent datum. Bearings are clockwise
            from grid north. Use decimal degrees or D:M:S.
          </p>
          {kinds.map((k) => (
            <details key={k}>
              <summary>{k}</summary>
              <p>{specs[k].hint}</p>
              <p>{specs[k].formula}</p>
            </details>
          ))}
          <p className="warn">
            <TriangleAlert /> Verify formulas, observations, datum and tolerances independently
            before field use. Results are rounded for display. No geodetic, slope or instrument
            corrections are made.
          </p>
        </Modal>
      )}
      {modal?.type === 'install' && (
        <Modal title="Install SurveyPro" close={dismiss}>
          <InstallGuide install={install} ready={ready} close={dismiss} />
        </Modal>
      )}
      {modal?.type === 'settings' && (
        <Modal title="Settings" close={dismiss}>
          <label className="line">
            <input
              type="checkbox"
              checked={large}
              onChange={(e) => {
                enlarge(e.target.checked)
                try {
                  localStorage.setItem('large', e.target.checked ? 'yes' : 'no')
                } catch {}
              }}
            />
            Larger field-book text
          </label>
          <h3>Storage and offline use</h3>
          {android ? (
            <p>
              All tools work offline. Projects are saved on this device inside SurveyPro Basic.
              Browser projects use separate storage. Use Export CSV and Import CSV to transfer them.
              Back up your field books before clearing app data or uninstalling.
            </p>
          ) : (
            <p>
              {ready
                ? 'The app is cached for offline use.'
                : 'Offline cache unavailable. Open the production build on localhost or HTTPS and wait for Offline ready.'}{' '}
              Projects are stored only in this browser on this site. Clearing site data or using
              private browsing can erase them. Export CSV backups regularly.
            </p>
          )}
          <p>
            SurveyPro Basic {android ? '1.1.0 · Android' : '1.1'} ·{' '}
            <a href="./LICENSE.txt" target={android ? '_self' : '_blank'} rel="noreferrer">
              MIT License
            </a>{' '}
            ·{' '}
            <a
              href="./THIRD-PARTY-NOTICES.txt"
              target={android ? '_self' : '_blank'}
              rel="noreferrer"
            >
              Third-party notices
            </a>
          </p>
        </Modal>
      )}
    </div>
  )
}
function ImportForm({ close, submit }: { close: () => void; submit: (p: Project) => void }) {
  const [selected, select] = useState<Project>(),
    [error, set] = useState('')
  async function load(file?: File) {
    select(undefined)
    set('')
    if (!file) return
    try {
      if (file.size > 2_000_000) throw Error('Choose a file under 2 MB.')
      const p = parseCSV(await file.text(), file.name.replace(/\.csv$/i, ''))
      select(p)
      specs[p.kind].calculate(p.meta, p.rows)
    } catch (e) {
      set((e as Error).message)
    }
  }
  return (
    <Modal title="Import CSV" close={close}>
      <label>
        Observation file
        <input type="file" accept=".csv,text/csv" onChange={(e) => load(e.target.files?.[0])} />
      </label>
      {selected && (
        <p>
          <strong>{selected.name}</strong> · {selected.kind} · {selected.rows.length} rows
        </p>
      )}
      {error && (
        <p role="alert" className="warn">
          {error} {selected && 'Import as a draft to correct this in the field book.'}
        </p>
      )}
      <p>
        Import creates a separate project. Use comma-separated UTF-8 text with these headers. Leave
        unused cells blank.
      </p>
      {kinds.map((k) => (
        <details key={k}>
          <summary>{k}</summary>
          <code>
            {[...specs[k].fields, ...specs[k].settings].map((f) => f[0]).join(',')}
            {k === 'Levelling' ? ',method' : ''}
          </code>
          <p>
            {specs[k].hint}{' '}
            {k === 'Levelling' &&
              'Use start for benchmark RL, end for known closing RL and hi or rise for method.'}{' '}
            {['Coordinates', 'Traverse'].includes(k) && 'Use e0 and n0 for start coordinates.'}
          </p>
          <button className="link" onClick={() => download(create(k, k + ' template'))}>
            <Download />
            Download template
          </button>
        </details>
      ))}
      <div className="buttons">
        <button className="secondary" onClick={close}>
          Cancel
        </button>
        <button
          disabled={!selected}
          className="primary"
          onClick={() => selected && submit(selected)}
        >
          {error && selected ? 'Import draft' : 'Import project'}
        </button>
      </div>
    </Modal>
  )
}
function ProjectForm({
  p,
  initial,
  close,
  submit,
}: {
  p?: Project
  initial?: Kind
  close: () => void
  submit: (p: Project) => void
}) {
  const [kind, choose] = useState(p?.kind ?? initial ?? 'Levelling')
  return (
    <Modal title={p ? 'Edit project' : 'New project'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const name = String(data.get('name')).trim(),
            location = String(data.get('location')).trim()
          if (name) submit(p ? { ...p, name, location } : create(kind, name, location))
        }}
      >
        <label>
          Project name
          <input
            autoFocus
            required
            name="name"
            maxLength={80}
            pattern=".*\S.*"
            defaultValue={p?.name}
            placeholder="e.g. Site boundary"
          />
        </label>
        <label>
          Location (optional)
          <input
            name="location"
            maxLength={100}
            defaultValue={p?.location}
            placeholder="Site or locality"
          />
        </label>
        {!p && (
          <label>
            Survey type
            <select value={kind} onChange={(e) => choose(e.target.value as Kind)}>
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        )}
        <div className="buttons">
          <button className="secondary" type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">{p ? 'Save changes' : 'Create project'}</button>
        </div>
      </form>
    </Modal>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
