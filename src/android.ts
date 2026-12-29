// Only the Android build receives a MessagePort from its native host.
// Never expose a general-purpose file or network interface to the page.
export const android = import.meta.env?.MODE === 'android'
let exporter: MessagePort | undefined
declare global {
  interface Window {
    surveyBack?: () => boolean
  }
}

if (android) {
  window.addEventListener('message', (event) => {
    if (event.data !== 'surveypro:csv' || event.ports.length !== 1) return
    exporter?.close()
    exporter = event.ports[0]
  })
}

export function saveAndroidCsv(filename: string, text: string) {
  if (!exporter) {
    window.alert('The file picker is not ready. Please try exporting again.')
    return
  }
  exporter.postMessage(JSON.stringify({ filename, text }))
}
