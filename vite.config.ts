import { defineConfig } from 'vite'
import { Resvg } from '@resvg/resvg-js'
import { contours } from './src/contours.ts'

// Rasterize the decorative contours once to avoid triangulating thousands
// of tiny line segments on the first WebView frame. Survey plots stay vector.
function androidContours() {
  const paths = contours().map(
    (d, i) =>
      `<path d="${d}" stroke-width="${i ? 1.14 : 0.77}" stroke-opacity="${i ? 0.52 : 0.34}"/>`,
  )
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 244" stroke="#74edb0" fill="none" stroke-linecap="round">${paths.join('')}</svg>`
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 760 } }).render().asPng()
  return 'data:image/png;base64,' + png.toString('base64')
}

export default defineConfig(({ mode }) => ({
  define: { __ANDROID_CONTOURS__: JSON.stringify(mode === 'android' ? androidContours() : '') },
  base: './',
  server: { strictPort: true },
  preview: { strictPort: true },
}))
