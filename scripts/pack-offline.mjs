import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname, relative } from 'node:path'

const folder = resolve('dist-offline')
let html = await readFile(resolve(folder, 'offline.html'), 'utf8')
const script = html.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/u)
if (!script) throw new Error('No se encontró el script de la aplicación.')
// Solo las hojas que enlaza el HTML: en una compilación limpia pueden quedar otras sin usar.
const linked = [
  ...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="\.\/assets\/([^"]+\.css)"/gu),
]
const cssFiles = linked.map((match) => match[1])
const js = (await readFile(resolve(folder, script[1]), 'utf8')).replace(
  /<\/script/giu,
  '<\\/script',
)
// Varias hojas (p. ej. la del mapa) se unen en una sola, para que el HTML siga siendo autónomo.
if (!cssFiles.length) throw new Error('No se encontró ninguna hoja de estilos.')
const css = (
  await Promise.all(
    cssFiles.sort().map((name) => readFile(resolve(folder, 'assets', name), 'utf8')),
  )
).join('\n')
html = html.replace(
  script[0],
  () => '<style>' + css + '</style><script type="module">' + js + '</script>',
)
html = html.replace(/<link\b[^>]*\brel="(?:stylesheet|modulepreload)"[^>]*>/gu, '')
const dest = process.argv.includes('--vercel')
  ? resolve('dist-vercel', 'index.html')
  : resolve('demo', 'Torres-Bus.html')
await mkdir(dirname(dest), { recursive: true })
await writeFile(dest, html, 'utf8')
process.stdout.write('Demo autónoma: ' + relative(process.cwd(), dest) + '\n')
