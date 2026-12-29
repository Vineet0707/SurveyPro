import { useEffect, useState } from 'react'
import { Download, CheckCircle2, Share, EllipsisVertical } from 'lucide-react'

interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}
const standalone = window.matchMedia('(display-mode: standalone)')
function isInstalled() {
  return (
    standalone.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function useInstall() {
  const [installed, setInstalled] = useState(isInstalled)
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  useEffect(() => {
    const capture = (e: Event) => {
      e.preventDefault()
      setPrompt(e as InstallPrompt)
    }
    const done = () => {
      setInstalled(true)
      setPrompt(null)
    }
    const change = () => setInstalled(isInstalled())
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', done)
    standalone.addEventListener('change', change)
    return () => {
      window.removeEventListener('beforeinstallprompt', capture)
      window.removeEventListener('appinstalled', done)
      standalone.removeEventListener('change', change)
    }
  }, [])
  return { installed, prompt, clear: () => setPrompt(null) }
}

function Instructions() {
  if (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
    return (
      <>
        <h3>On iPhone or iPad</h3>
        <ol>
          <li>
            Open this page in Safari. Tap <Share aria-hidden /> <strong>Share</strong>, under More
            if needed.
          </li>
          <li>
            Choose <strong>Add to Home Screen</strong>.
          </li>
          <li>
            Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.
          </li>
        </ol>
      </>
    )
  if (/Android/.test(navigator.userAgent))
    return (
      <>
        <h3>On Android</h3>
        <ol>
          <li>
            Open this page in Chrome and tap <EllipsisVertical aria-hidden /> <strong>More</strong>.
          </li>
          <li>
            Choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.
          </li>
          <li>
            Tap <strong>Install</strong> if offered.
          </li>
        </ol>
      </>
    )
  return (
    <>
      <h3>On your computer</h3>
      <p>
        In Chrome or Edge, select the install icon in the address bar or find{' '}
        <strong>Install</strong> in the browser menu. Confirm to add SurveyPro.
      </p>
      <p>
        In Safari on Mac, choose <strong>File → Add to Dock</strong>.
      </p>
      <small>
        If installation is unavailable, open this site in a regular browser window or check your
        installed apps.
      </small>
    </>
  )
}

export function InstallGuide({
  install,
  ready,
  close,
}: {
  install: ReturnType<typeof useInstall>
  ready: boolean
  close: () => void
}) {
  const [message, report] = useState('')
  const [pending, wait] = useState(false)
  async function request() {
    if (!install.prompt || pending) return
    wait(true)
    try {
      const result = await install.prompt.prompt()
      if (result?.outcome === 'accepted') close()
      else report('Installation dismissed. You can still use SurveyPro in your browser.')
    } catch {
      report('The browser could not open the installer. Try the steps below.')
    } finally {
      install.clear()
      wait(false)
    }
  }
  return (
    <div className="install-guide">
      <div className="line install-card">
        <img src="./survey.svg" width="58" height="58" alt="" />
        <div>
          <strong>SurveyPro Basic</strong>
          <small role="status">
            {ready ? (
              <>
                <CheckCircle2 aria-hidden /> Offline ready in this browser
              </>
            ) : (
              'Offline files are not ready yet.'
            )}
          </small>
        </div>
      </div>
      {message && <p role="status">{message}</p>}
      {install.installed ? (
        <p>SurveyPro is installed.</p>
      ) : install.prompt ? (
        <button className="primary" disabled={pending} onClick={request}>
          <Download aria-hidden />
          Install on this device
        </button>
      ) : (
        <Instructions />
      )}
      <p className="install-tip">
        Open the app once online and wait for <strong>Offline ready</strong> before going into the
        field. Installed apps can have separate storage. Export existing projects as CSV before
        switching.
      </p>
    </div>
  )
}
