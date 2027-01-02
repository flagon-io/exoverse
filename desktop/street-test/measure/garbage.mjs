// Who asked for memory during a run with GARBAGE=1: node garbage.mjs <file> <folder of the client> [how many]
import { existsSync, readFileSync } from 'node:fs'
import { SourceMap } from 'node:module'
import { dirname, join } from 'node:path'
const [file, client, many = 30] = process.argv.slice(2)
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
const own = {}, under = {}; let all = 0
const walk = (n, above) => {
  const s = say(n), next = above.has(s) ? above : new Set([...above, s]); all += n.selfSize; own[s] = (own[s] ?? 0) + n.selfSize
  for (const k of next) under[k] = (under[k] ?? 0) + n.selfSize
  for (const c of n.children) walk(c, next)
}
walk(JSON.parse(readFileSync(file)).head, new Set())
const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, +many).map(([k, v]) => `${(v / 2 ** 20).toFixed(1).padStart(8)}  ${k}`).join('\n')
console.log(`${(all / 2 ** 20).toFixed(0)} MB\n\nitself:\n${top(own)}\n\nwith what it calls:\n${top(under)}`)
