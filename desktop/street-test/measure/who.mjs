// Whose work a picture is, out of a CPU profile of a build with source maps: node who.mjs <profile> <folder of the client> [rows]
import { existsSync, readFileSync } from 'node:fs'
import { SourceMap } from 'node:module'
import { dirname, join } from 'node:path'
const [file, client, rows = 25] = process.argv.slice(2)
const p = JSON.parse(readFileSync(file)), of = new Map(p.nodes.map((n) => [n.id, n]))
for (const n of p.nodes) for (const c of n.children ?? []) of.get(c).up = n
const maps = new Map()
function source(n) {
  if (n.src) return n.src
  const { url, lineNumber, columnNumber, functionName } = n.callFrame
  if (!url) return (n.src = { file: '', say: functionName })
  const f = join(client, new URL(url, 'http://x').pathname)
  if (!maps.has(f)) {
    const said = existsSync(f) && /sourceMappingURL=(\S+)/.exec(readFileSync(f, 'utf8').slice(-400))?.[1], m = said && join(dirname(f), decodeURIComponent(said))
    maps.set(f, m && existsSync(m) ? new SourceMap(JSON.parse(readFileSync(m, 'utf8'))) : null)
  }
  const e = maps.get(f)?.findEntry(lineNumber, columnNumber)
  const s = e?.originalSource?.replace(/^.*?\/(web\/play\/src|node_modules)\//, '$1/').replace(/.*node_modules\//, 'node_modules/') ?? url.split('/').pop()
  return (n.src = { file: s, say: `${s.replace('web/play/src/', '')}:${(e?.originalLine ?? 0) + 1} ${functionName}` })
}
const own = new Map(); p.samples.forEach((s, i) => own.set(s, (own.get(s) ?? 0) + (p.timeDeltas[i] ?? 0)))
const kind = (f) => (/node_modules\/three/.test(f) ? 'three.js' : /react|next/.test(f) ? 'React' : /web\/play/.test(f) ? 'ours' : f ? 'other ' + f : 'browser')
const [layers, calls, selfs] = [{}, {}, {}]; let all = 0
const add = (o, k, t) => (o[k] = (o[k] ?? 0) + t)
for (const [id, t] of own) {
  const n = of.get(id); const stack = []; for (let m = n; m; m = m.up) stack.push(source(m))
  const me = stack[0]
  if (me.say === '(idle)') continue
  all += t
  const drawn = stack.some((s) => /render\/pen\.ts/.test(s.file) && /draw/.test(s.say)), gl = !me.file && stack.length > 2
  add(layers, `${drawn ? 'picture' : stack.some((s) => /game\/play\.ts/.test(s.file)) ? 'game' : 'rest'}: ${gl && drawn ? 'calls of WebGL and garbage' : kind(me.file)}`, t)
  add(selfs, me.say, t)
  // what the step of the game called
  const i = stack.findIndex((s) => /play\.ts:114[5-8] /.test(s.say))
  if (i >= 0) add(calls, i ? stack[i - 1].say : 'itself', t)
}
const show = (name, o, n) => { console.log('\n' + name + ', % of the work'); for (const [k, t] of Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n)) console.log((t / all * 100).toFixed(1).padStart(5), k) }
console.log('work', (all / 1000).toFixed(0), 'ms'); show('layers', layers, 14); show('what a step calls', calls, +rows); show('own time', selfs, +rows)
// a fourth word: what lies under a function, all it takes and what it takes itself. node who.mjs <profile> <client> 30 "traffic.ts:100"
if (process.argv[5]) {
  const under = {}, self = {}
  for (const [id, t] of own) {
    const stack = []; for (let m = of.get(id); m; m = m.up) stack.push(source(m).say)
    const i = stack.findIndex((s) => s.includes(process.argv[5])); if (i < 0) continue
    add(self, stack[0], t); for (const s of new Set(stack.slice(0, i + 1))) add(under, s, t)
  }
  show('under it, with all it calls', under, +rows); show('under it, by itself', self, +rows)
}
