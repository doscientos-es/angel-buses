import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, dirname, relative } from 'node:path'

const folder = resolve('dist-offline')
let html = await readFile(resolve(folder, 'offline.html'), 'utf8')
const script = html.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/u)
if (!script) throw new Error('No se encontró el script de la aplicación.')
const js = (await readFile(resolve(folder, script[1]), 'utf8')).replace(
  /<\/script/giu,
  '<\\/script',
)
// Respeta el orden del HTML; el build puede emitir otros CSS no enlazados.
const styleTags = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/gu)]
if (!styleTags.length) {
  // Vite también puede emitir una sola hoja referenciada mediante ?url.
  const styles = (await readdir(resolve(folder, 'assets'))).filter((name) => name.endsWith('.css'))
  if (styles.length !== 1) throw new Error('No se encontró una hoja de estilos autónoma.')
  const css = await readFile(resolve(folder, 'assets', styles[0]), 'utf8')
  html = html.replace('</head>', () => '<style>' + css + '</style></head>')
}
for (const [tag, href] of styleTags) {
  const css = await readFile(resolve(folder, href), 'utf8')
  html = html.replace(tag, () => '<style>' + css.replace(/<\/style/giu, '<\\/style') + '</style>')
}
html = html.replace(script[0], () => '<script type="module">' + js + '</script>')
html = html.replace(/<link\b[^>]*\brel="(?:stylesheet|modulepreload)"[^>]*>/gu, '')
const dest = process.argv.includes('--vercel')
  ? resolve('dist-vercel', 'index.html')
  : resolve('demo', 'Torres-Bus.html')
await mkdir(dirname(dest), { recursive: true })
await writeFile(dest, html, 'utf8')
process.stdout.write('Demo autónoma: ' + relative(process.cwd(), dest) + '\n')
