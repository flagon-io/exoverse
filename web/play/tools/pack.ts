/**
 * What is done to the built pages before they go out (`pnpm build`):
 * - Every page of the game names the whole program from the start. By itself it loads the next part only once the one before it has run, and the
 *   first asks who plays before it says what comes next.
 * - Every script and style is packed once, as small as it gets. The server sends that (`ready` in internal/server/client.go).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { brotliCompress, constants } from 'node:zlib'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../out')
const files = readdirSync(OUT, { recursive: true }).map((f) => String(f).replaceAll('\\', '/'))
const scripts = new Map(files.filter((f) => f.startsWith('_next/static/') && f.endsWith('.js')).map((f) => [f, readFileSync(join(OUT, f), 'utf8')]))

/** The files of a part that is loaded later, by the name it is used by: the number of its module stands there, and in the same place or another what belongs to that. */
function partsOf(text: string, used: RegExp): string[] {
  const id = used.exec(text)?.[1]
  const list = id && [...scripts.values()].map((t) => new RegExp(`\\b${id},\\w+=>\\{\\w+\\.v\\(\\w+=>Promise\\.all\\((\\[[^\\]]*\\])`).exec(t)?.[1]).find(Boolean)
  return list ? (JSON.parse(list) as string[]).map((f) => `_next/${f}`) : []
}
/** Who asks who plays, and has the street begun: needed before anything else. */
const BRING = /\.A\((\d+)\)\.then\(\w+=>\w+\.bring\(\)\)/
const APP = /\.A\((\d+)\)\.then\(\w+=>\w+\.App\)/
const STACK = /\.A\((\d+)\)\.then\(\w+=>\(\{default:\w+\.Stack\}\)\)/

let pages = 0
for (const page of files.filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(join(OUT, page), 'utf8')
  const own = [...html.matchAll(/<script[^>]*\bsrc="\/([^"]+\.js)"/g)].map(([, f]) => f)
  const app = own.map((f) => partsOf(scripts.get(f) ?? '', APP)).find((l) => l.length)
  if (!app) continue // no page of the game
  const stack = app.map((f) => partsOf(scripts.get(f) ?? '', STACK)).find((l) => l.length)
  const first = own.map((f) => partsOf(scripts.get(f) ?? '', BRING)).find((l) => l.length)
  if (!stack || !first) throw new Error('The stage isn’t where it was in the built pages: see tools/pack.ts')
  const more = [...new Set([...first, ...app, ...stack])].filter((f) => f.endsWith('.js') && !own.includes(f))
  writeFileSync(join(OUT, page), html.replace('</head>', `${more.map((f) => `<link rel="preload" as="script"${first.includes(f) ? '' : ' fetchPriority="low"'} href="/${f}"/>`).join('')}</head>`))
  pages++
}
if (!pages) throw new Error('No page of the game was found among the built ones: see tools/pack.ts')

const press = promisify(brotliCompress)
const all = files.filter((f) => f.startsWith('_next/static/') && /\.(js|css)$/.test(f))
const sizes = await Promise.all(all.map(async (f) => {
  const raw = readFileSync(join(OUT, f))
  const small = await press(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } })
  if (small.length < raw.length) writeFileSync(join(OUT, `${f}.br`), small)
  return [raw.length, small.length]
}))
const [raw, small] = [0, 1].map((k) => Math.round(sizes.reduce((n, s) => n + s[k], 0) / 1000))
console.log(`${pages} pages name the whole program, and ${all.length} files went from ${raw} to ${small} kB`)
