import { Resvg } from '@resvg/resvg-js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// The same source supplies the in-app logo, launcher icons and iPhone startup art.
const logo = readFileSync('public/survey.svg', 'utf8')
const square = logo.replace('rx="116"', 'rx="0"')
// Leave every survey station inside the maskable icon's central 80% safe circle.
const maskable = square.replace(
  'id="stations"',
  'id="stations" transform="translate(71.68 71.68) scale(.72)"',
)
function png(file, svg, width) {
  const renderer = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false },
  })
  writeFileSync('dist/' + file, renderer.render().asPng())
}
mkdirSync('dist/icons', { recursive: true })
png('icons/app-192.png', logo, 192)
png('icons/app-512.png', logo, 512)
png('icons/apple-180.png', square, 180)
png('icons/maskable-512.png', maskable, 512)

const links = ['<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-180.png">']
// CSS device width, height and pixel ratio in the natural portrait orientation.
const phones = [
  [320, 568, 2],
  [375, 667, 2],
  [414, 736, 3],
  [375, 812, 3],
  [414, 896, 2],
  [414, 896, 3],
  [360, 780, 3],
  [390, 844, 3],
  [428, 926, 3],
  [393, 852, 3],
  [430, 932, 3],
  [402, 874, 3],
  [440, 956, 3],
  [420, 912, 3],
]
mkdirSync('dist/startup', { recursive: true })
const wordmark = readFileSync('public/wordmark.svg', 'utf8')
for (const [w, h, dpr] of phones) {
  for (const orientation of ['portrait', 'landscape']) {
    const [width, height] = orientation === 'portrait' ? [w, h] : [h, w]
    const file = `startup/${width * dpr}x${height * dpr}.png`
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
      <rect width="100%" height="100%" fill="#064e46"/>
      <g transform="translate(${width / 2} ${height / 2})">
        ${logo.replace('<svg ', '<svg width="100" height="100" x="-50" y="-78" ')}
        ${wordmark.replace('<svg ', '<svg width="158" height="34" x="-79" y="42" ')}
      </g>
    </svg>`
    png(file, svg, width * dpr)
    const media = `screen and (device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: ${orientation})`
    links.push(`<link rel="apple-touch-startup-image" href="./${file}" media="${media}">`)
  }
}
const index = readFileSync('dist/index.html', 'utf8')
writeFileSync(
  'dist/index.html',
  index.replace('</head>', '  ' + links.join('\n    ') + '\n  </head>'),
)
