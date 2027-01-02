// What the slowest pictures of a run were busy with: node hitches.mjs <file of HITCHES> <folder of the client> [how many]
import { existsSync, readFileSync } from 'node:fs'
import { SourceMap } from 'node:module'
import { dirname, join } from 'node:path'
const [file, client, many = 12] = process.argv.slice(2)
const { at, pictures, profile: p } = JSON.parse(readFileSync(file)), of = new Map(p.nodes.map((n) => [n.id, n]))
for (const n of p.nodes) for (const c of n.children ?? []) of.get(c).up = n
const maps = new Map()
function say(n) {
  if (n.say) return n.say
  const { url, lineNumber, columnNumber, functionName } = n.callFrame
  if (!/^http/.test(url)) return (n.say = functionName)
  const f = join(client, new URL(url).pathname)
  if (!maps.has(f)) { const to = existsSync(f) && /sourceMappingURL=(\S+)/.exec(readFileSync(f, 'utf8').slice(-400))?.[1], m = to && join(dirname(f), decodeURIComponent(to)); maps.set(f, m && existsSync(m) ? new SourceMap(JSON.parse(readFileSync(m, 'utf8'))) : null) }
  const e = maps.get(f)?.findEntry(lineNumber, columnNumber)
  return (n.say = `${e?.originalSource?.replace(/^.*?\/(src|build)\//, '') ?? '?'}:${(e?.originalLine ?? 0) + 1} ${functionName}`)
}
let t = p.startTime; const when = p.timeDeltas.map((d) => (t += d) / 1000)
const mark = p.samples.findIndex((s) => of.get(s).callFrame.functionName === 'marker_'), shift = when[mark] - at
const sorted = (i) => pictures.map((x) => x[i]).sort((a, b) => a - b), q = (s, k) => s[Math.floor(s.length * k)].toFixed(1)
const whole = sorted(1); console.log(`${pictures.length} pictures, median ${q(whole, 0.5)}, slowest 1% ${q(whole, 0.99)}, slowest 0.1% ${q(whole, 0.999)}, over 16 ms: ${whole.filter((v) => v > 16).length}, over 25 ms: ${whole.filter((v) => v > 25).length}, over 33 ms: ${whole.filter((v) => v > 33).length}`)
// whole time of a picture: from its beginning until the next begins
const all = pictures.slice(0, -1).map((x, i) => ({ from: x[0], until: pictures[i + 1][0], page: x[2], pen: x[3] })).sort((a, b) => b.until - b.from - (a.until - a.from)).slice(0, +many)
for (const x of all) {
  const under = {}; let n = 0
  for (let i = 0; i < when.length; i++) {
    const w = when[i] - shift; if (w < x.from || w > x.until) continue
    n++; const seen = new Set(); for (let m = of.get(p.samples[i]); m; m = m.up) seen.add(say(m)); for (const s of seen) under[s] = (under[s] ?? 0) + (p.timeDeltas[i] / 1000)
  }
  console.log(`\n${(x.until - x.from).toFixed(1)} ms at ${(x.from - at).toFixed(0)}, in the step ${x.page.toFixed(1)}, pen ${x.pen.toFixed(1)}`)
  for (const [k, v] of Object.entries(under).filter(([k]) => k !== '(root)').sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(v.toFixed(1).padStart(7), k)
}
