import { createHash } from 'node:crypto'
import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(process.argv[2])
const dir = resolve(root, 'res/drawable-nodpi')
cpSync('android/res', resolve(root, 'res'), { recursive: true })
mkdirSync(dir, { recursive: true })
function png(file, svg, width) {
  const result = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false },
  }).render()
  writeFileSync(resolve(dir, file + '.png'), result.asPng())
}
const icon = readFileSync('public/survey.svg', 'utf8')
png('survey', icon, 512)
png('wordmark', readFileSync('public/wordmark.svg', 'utf8'), 632)
// A 108 dp adaptive canvas surrounds the visible 72 dp icon. Keep all stations
// inside the launcher's safe circle even when the system changes the mask.
const split = icon.indexOf('<g id="stations">')
if (split < 0) throw Error('Missing survey stations')
png('land', icon.slice(0, split).replace('rx="116"', 'rx="0"') + '</g></svg>', 432)
const stations = icon.slice(split, icon.lastIndexOf('</g>'))
png(
  'stations',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none"><g transform="translate(133.12 133.12) scale(.48)">' +
    stations +
    '</g></svg>',
  432,
)

// A single HTML document lets WebView start without a server or network permissions.
const assets = resolve(root, 'assets')
const web = resolve(root, 'web')
mkdirSync(assets, { recursive: true })
for (const f of ['LICENSE.txt', 'THIRD-PARTY-NOTICES.txt'])
  cpSync(resolve(web, f), resolve(assets, f))
const data = (file, mime) =>
  'data:' + mime + ';base64,' + readFileSync(resolve(web, file)).toString('base64')
const images = (s) =>
  s
    .replaceAll('./survey.svg', data('survey.svg', 'image/svg+xml'))
    .replaceAll('./wordmark.svg', data('wordmark.svg', 'image/svg+xml'))
let html = readFileSync(resolve(web, 'index.html'), 'utf8').replace(
  /<link rel="manifest"[^>]*>/,
  '',
)
const js = html.match(/<script type="module"[^>]* src="([^"]+)"><\/script>/)
const css = html.match(/<link rel="stylesheet"[^>]* href="([^"]+)">/)
if (!js || !css) throw Error('Expected one Vite JS and CSS entry')
const script = images(readFileSync(resolve(web, js[1]), 'utf8')).replaceAll('\r\n', '\n')
if (/<\/script|\.\/sw\.js/i.test(script)) throw Error('Unexpected web script in Android app')
const style = readFileSync(resolve(web, css[1]), 'utf8').replace(
  /url\(\.\/([-\w]+\.woff2)\)/g,
  (_, font) => 'url(' + data('assets/' + font, 'font/woff2') + ')',
)
const digest = createHash('sha256').update(script).digest('base64')
const policy =
  "default-src 'none'; img-src data:; font-src data:; script-src 'sha256-" +
  digest +
  "'; style-src 'unsafe-inline'; frame-src 'none'; base-uri 'none'; form-action 'none'"
html = images(
  html
    .replace(js[0], () => '<script type="module">' + script + '</script>')
    .replace(css[0], () => '<style>' + style + '</style>')
    .replace(
      '<head>',
      () => '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">',
    ),
)
if (/(?:src|href)="\.\/(?:assets\/|survey\.svg|wordmark\.svg)|url\(\.\//.test(html))
  throw Error('Unbundled asset')
writeFileSync(resolve(assets, 'index.html'), html)
