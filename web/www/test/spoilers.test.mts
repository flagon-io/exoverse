/**
 * Nothing on this site gives the game away until somebody asks. Every page is read here as the server sends it, which is what search engines, link previews and
 * whoever has no script get to see: its text, its title and descriptions, and what is said about its pictures. With a Chrome on this computer the buttons are
 * pressed as well.
 */
import assert from 'node:assert/strict'
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'

const ROOT = join(import.meta.dirname, '..')
const NEXT = join(ROOT, 'node_modules/next/dist/bin/next')
/** Names, and what gives something away in passing. A new secret goes in here with the page that tells it. */
const SECRET = [
  // who is out there
  'aliens?', 'Ollum', 'Pells?', 'Sessaly', 'Brisks?', 'Skulks?', 'Vespertines?', 'Glubbards?', 'Karstoks?', 'Clatterbox', 'Dolores', 'Wick', 'Captain Quorl', 'Hark', 'moth people', 'peoples', 'Registry of Everybody',
  // where one gets to
  'Layover', 'Umbra', 'Vesper', 'Twin Dunes', 'Next Thursday', 'Last Stop', 'Zorbo', 'First Draft', 'Sugarfall', 'Lost and Found', 'Downstairs', 'hell', 'Valhalla', 'Allhours', 'Exo', 'Offkey', 'Late Checkout', 'universes', 'candy', 'diner',
  // what the colors do, and what one gets
  'true green', 'your own green', 'true purple', 'six colors', 'all six', 'harmony', 'rainbow', 'blue stones?', 'skid mark', 'moon metal', 'frostfire', 'oddium', 'Phillip',
  // what happened, and how it ends
  'Muster', 'summit', 'first portal', 'open portals?', 'the bridge', '1951', 'watching us', 'dug up',
]
const SECRETS = new RegExp(`(?<![\\w’-])(?:${SECRET.join('|')})(?![\\w-])`, 'gi')
/** Comics are opened on purpose, and tell what they tell. What stands around them doesn't. */
const COMICS = ['/lore/hello-next-door', '/lore/a-quick-way-home', '/lore/half-a-scarf']

/** Without the element that begins there, and all that is in it. */
function without(html: string, begins: RegExp): string {
  for (;;) {
    const at = begins.exec(html)
    if (!at) return html
    const tags = new RegExp(`<(/?)${at[1]}(?=[\\s>])`, 'g')
    tags.lastIndex = at.index
    let [deep, end] = [0, html.length]
    for (let t = tags.exec(html); t; t = tags.exec(html)) if (!(deep += t[1] ? -1 : 1)) { end = html.indexOf('>', t.index) + 1; break }
    html = html.slice(0, at.index) + html.slice(end)
  }
}
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'", nbsp: ' ' }
/** What somebody can read or hear of a page: its text, and whatever is said about it. */
function said(html: string): string {
  const told = [...html.matchAll(/\s(?:alt|title|aria-label|placeholder|content)="([^"]*)"/g)].map((m) => m[1]).filter((t) => !/^https?:/.test(t))
  const text = html.replace(/<(script|style)\b[^]*?<\/\1>/g, ' ').replace(/<!--[^]*?-->/g, '').replace(/<[^>]*>/g, ' ')
  return [...told, text].join(' \n ').replace(/&(#x27|\w+);/g, (all, e: string) => ENTITIES[e] ?? all).replace(/\s+/g, ' ')
}

let site: ChildProcess
let base = ''
const page = async (path: string) => { const r = await fetch(base + path); return { status: r.status, html: await r.text() } }
before(async () => {
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', SITE_URL: 'https://example.com', PLAY_URL: 'https://play.example.com', OPEN: 'true' }
  const built = spawnSync(process.execPath, [NEXT, 'build'], { cwd: ROOT, env, encoding: 'utf8' })
  assert.equal(built.status, 0, built.stdout + built.stderr)
  const port = await new Promise<number>((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => ok(port)) }) })
  base = `http://127.0.0.1:${port}`
  site = spawn(process.execPath, [NEXT, 'start', '--port', String(port), '--hostname', '127.0.0.1'], { cwd: ROOT, env, stdio: 'ignore' })
  for (let i = 0; i < 100; i++) { if (await fetch(`${base}/livez`).then((r) => r.ok, () => false)) return; await new Promise((r) => setTimeout(r, 200)) }
  throw new Error('The site does not start')
})
after(() => { site?.kill() })

test('no page gives anything away by itself', async () => {
  const paths = [...(await page('/sitemap.xml')).html.matchAll(/<loc>https:\/\/example\.com([^<]*)<\/loc>/g)].map((m) => m[1] || '/')
  assert.ok(paths.length > 35, 'the sitemap is too short')
  const found: string[] = []
  for (const path of [...paths, '/nowhere', '/llms.txt', ...paths.filter((p) => p.startsWith('/docs/')).map((p) => `${p}.md`)]) {
    const { status, html } = await page(path)
    assert.equal(status, path === '/nowhere' ? 404 : 200, path)
    const read = said(COMICS.includes(path) ? without(html, /<(div|details)\b[^>]*class="comic(?:-text)?[" ][^>]*>/) : html)
    for (const m of read.matchAll(SECRETS)) found.push(`${path}: ${read.slice(Math.max(0, m.index - 50), m.index + m[0].length + 30)}`)
  }
  assert.deepEqual(found, [])
})
test('every button that spoils something is on a page, shut, and says how far one would have to be', async () => {
  for (const path of ['/', '/story', '/places', '/places/umbra', '/places/vesper', '/cast', '/lore', '/lore/characters/dolores', '/guide/doors', '/guide/fuels']) {
    const all = [...(await page(path)).html.matchAll(/<button\b[^>]*data-spoil="[^"]*"[^>]*>/g)].map((m) => m[0])
    assert.ok(all.length, path)
    for (const b of all) assert.match(b, /aria-label="Spoil it, [^":]+: [^"]+"/, path)
  }
})
test('the words for one’s AI are those of the game', () => {
  const { paste } = JSON.parse(readFileSync(join(ROOT, '../../content/connect.json'), 'utf8')) as { paste: string }
  const here = /const PASTE = `([^`]*)`/.exec(readFileSync(join(ROOT, 'app/make/page.tsx'), 'utf8'))![1]!
  assert.equal(here.replace('${CONNECT}/llms.txt', '{read}'), paste)
})

const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p))
describe('in a browser', { skip: !CHROME && 'there is no Chrome here' }, () => {
  const kept = mkdtempSync(join(tmpdir(), 'www-test-'))
  let chrome: ChildProcess
  let ws: WebSocket
  let send: (method: string, params?: object) => Promise<any>
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const js = async (code: string) => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true }); assert.ok(!r.exceptionDetails, r.exceptionDetails?.exception?.description); return r.result.value }
  const size = (width: number, height: number) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
  /** Opens a page, with a clean slate or with everything told, and waits until it listens. */
  const open = async (path: string, all = false) => {
    await send('Page.navigate', { url: `${base}/livez` }); await sleep(150)
    await js(all ? `localStorage.spoilers = '{"all":true,"but":[]}'` : 'localStorage.clear()')
    await send('Page.navigate', { url: base + path })
    for (let i = 0; i < 60; i++) { await sleep(100); if (await js(`return document.readyState === 'complete' && Object.keys(document.querySelector('header button') ?? {}).some((k) => k.startsWith('__react'))`)) return }
    throw new Error(`${path} never listens`)
  }
  /** Waits until something is so. A page listens a moment before it shows what this browser was told already, and a slow computer takes its time. */
  const till = async (what: string, is: string) => {
    for (let i = 0; i < 100; i++) { if (await js(`return !!(${is})`).catch(() => false)) return; await sleep(100) }
    throw new Error(`It never comes to it that ${what}`)
  }
  before(async () => {
    const file = join(kept, 'DevToolsActivePort')
    // now and then one never gets going, on a computer that has its hands full: then another gets a try
    for (let tries = 0; tries < 3 && !existsSync(file); tries++) {
      chrome?.kill('SIGKILL')
      chrome = spawn(CHROME!, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${kept}`, '--no-first-run', '--mute-audio', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' })
      for (let i = 0; i < 300 && !existsSync(file); i++) await sleep(100) // a busy computer takes its time
    }
    await sleep(200)
    const port = readFileSync(file, 'utf8').split('\n')[0]
    const tabs = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]
    ws = new WebSocket(tabs.find((t) => t.type === 'page')!.webSocketDebuggerUrl)
    await new Promise((r) => { ws.onopen = r })
    const waits = new Map<number, [(v: any) => void, (e: Error) => void]>()
    let n = 0
    ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); const w = waits.get(d.id); if (!w) return; waits.delete(d.id); if (d.error) w[1](new Error(d.error.message)); else w[0](d.result) }
    send = (method, params = {}) => new Promise((ok, no) => { waits.set(++n, [ok, no]); ws.send(JSON.stringify({ id: n, method, params })) })
    await send('Page.enable')
  })
  after(async () => { ws?.close(); if (chrome) { const gone = new Promise((r) => chrome.once('exit', r)); chrome.kill(); await gone } rmSync(kept, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }) })

  test('a button tells, stays where it is, is remembered, and takes it back', async () => {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      await size(w!, h!)
      for (const path of ['/', '/story', '/places', '/places/sugarfall', '/cast', '/lore', '/guide/doors', '/guide/fuels']) {
        await open(path)
        const moved = await js(`
          const out = []
          for (const id of [...document.querySelectorAll('[data-spoil]')].map((b) => b.dataset.spoil)) {
            const b = document.querySelector('[data-spoil="' + id + '"]')
            if (!b) { out.push(id + ' is gone'); continue }
            const at = () => { const r = b.getBoundingClientRect(); return [r.x + scrollX, r.y + scrollY, r.width].map(Math.round).join() }
            await document.fonts.ready
            const was = at(); b.click(); await new Promise((r) => setTimeout(r, 60))
            if (!b.isConnected || !b.ariaLabel.startsWith('Put it back')) out.push(id + ' does not open')
            if (at() !== was) out.push(id + ' moves from ' + was + ' to ' + at())
            b.click(); await new Promise((r) => setTimeout(r, 60))
            if (!b.ariaLabel.startsWith('Spoil it')) out.push(id + ' does not close')
          }
          return out`)
        assert.deepEqual(moved, [], `${path} at ${w}`)
        assert.ok(await js('return document.documentElement.scrollWidth <= innerWidth'), `${path} is wider than ${w}`)
      }
    }
    await open('/story')
    await js(`document.querySelector('[data-spoil="act-4"]').click()`)
    await js(`window.before = true`)
    await send('Page.reload')
    await till('it is told again', `!window.before && /Downstairs/i.test(document.body.innerText)`)
    await js(`document.querySelector('header button').click()`)
    await till('it is taken back', `!/Downstairs/i.test(document.body.innerText)`)
  })
  test('every spot of a file’s tab opens that file, whichever is in front', async () => {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      await size(w!, h!)
      await open('/cast', true)
      await till('the files are in the drawer', `document.querySelectorAll('.drawer .tab').length === 4`)
      const missed = await js(`
        const tabs = [...document.querySelectorAll('.drawer .tab')], out = []
        for (const front of tabs) {
          front.click(); await new Promise((r) => setTimeout(r, 1100)); front.scrollIntoView({ block: 'center', behavior: 'instant' })
          const floor = front.getBoundingClientRect().bottom - 5
          for (const tab of tabs) {
            const r = tab.getBoundingClientRect()
            if (r.height < 44) out.push(tab.innerText + ' is only ' + r.height + ' high')
            for (let y = r.top + 2; y < Math.max(floor, r.bottom - 2); y += 4) for (let x = r.left + 3; x < r.right - 3; x += 6) if (document.elementFromPoint(x, y)?.closest('.tab') !== tab) out.push(tab.innerText + ' behind ' + front.innerText + ' at ' + Math.round(x - r.left) + ',' + Math.round(y - r.top))
          }
        }
        return [tabs.length, out.slice(0, 12)]`)
      assert.deepEqual(missed, [4, []])
    }
  })
})
