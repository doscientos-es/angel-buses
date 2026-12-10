import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, dirname, relative } from 'node:path'

const folder = resolve('dist-offline')
let html = await readFile(resolve(folder, 'offline.html'), 'utf8')
const script = html.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/u)
if (!script) throw new Error('No se encontró el script de la aplicación.')
const files = await readdir(resolve(folder, 'assets'))
const cssFiles = files.filter((name) => name.endsWith('.css'))
if (cssFiles.length !== 1) throw new Error('Se esperaba una hoja de estilos autónoma.')
const js = (await readFile(resolve(folder, script[1]), 'utf8')).replace(
  /<\/script/giu,
  '<\\/script',
)
const css = await readFile(resolve(folder, 'assets', cssFiles[0]), 'utf8')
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
