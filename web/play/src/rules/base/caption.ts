/** What is told while one plays: a short word stands there in capitals, and whatever takes reading is a caption, one page after the other. */
import { pieces } from './veiled'

/** In letters. short: up to here it is a note. page: what fits into three lines on a phone. */
export const TOLD = { short: 60, page: 120 }
export const isLong = (text: string) => text.length > TOLD.short
/** How long somebody gets to read that, in milliseconds. */
export const reads = (text: string) => Math.max(3200, 1200 + text.length * 52)

const split = (text: string, by: RegExp) => text.split(by).filter(Boolean)
/** As many of the parts on a page as fit, and of about the same length, so that no word is left alone on the last one. */
function fill(parts: string[], most: number): string[] {
  const all = parts.join(' ').length
  const even = Math.min(most, Math.ceil(all / Math.ceil(all / most)) + 24)
  const out: string[] = []
  for (const p of parts) {
    const last = out[out.length - 1]
    if (last !== undefined && last.length < even && `${last} ${p}`.length <= most) out[out.length - 1] = `${last} ${p}`
    else out.push(p)
  }
  return out
}
/** A line in pages: between sentences, where the dot of an initial is not the end of one, or at a comma where one of them is too long, or between words. Never after a colon: what it announces belongs to it. */
export function pagesOf(text: string, most = TOLD.page): string[] {
  // what is in script stays in one piece
  if (text.length <= most || pieces(text).some((p) => p.odd)) return [text]
  const ways = [/(?<=[.?!][”"]?)(?<!\b(?:\p{Lu}|Mr|Mrs|Ms|Dr|No)\.)\s+/u, /(?<=[,;][”"]?)\s+/, /(?<!:)\s+/]
  const cut = (s: string, way: number): string[] => (s.length <= most || way === ways.length ? [s] : fill(split(s, ways[way]).flatMap((p) => cut(p, way + 1)), most))
  return cut(text, 0)
}

export type Told = { id: number; text: string; key?: string }
/** What is still to be told. The first one is on. */
export type Line = { all: Told[]; /** How long the first one stays, in milliseconds. */ left: number }
export const QUIET: Line = { all: [], left: 0 }
/** No more than this waits: whoever is that far behind doesn't want to hear it any more. */
const WAITING = 6
const from = (all: Told[]): Line => (all.length ? { all, left: reads(all[0].text) } : QUIET)

/** What is on stays at least this long before an answer takes over. */
const GLANCE = 2200
/** Something more to tell, after all the rest. What has a key is an answer to what somebody just did: it comes next, and takes the place of the last one under that key. The story has one as well, and waits, and tells everything it has. */
export function told(line: Line, ...more: Told[]): Line {
  const key = more[0]?.key
  if (!key || key === 'story') {
    const all = [...line.all, ...more]
    const kept = all.length > WAITING ? [all[0], ...all.slice(-WAITING + 1)] : all
    return line.all.length ? { all: kept, left: line.left } : from(kept)
  }
  const { all, left } = without(line, [key])
  // nothing else is on, or the last answer was: this one takes its place
  if (!all.length || line.all[0].key === key) return from([...more, ...all].slice(0, WAITING))
  const [on, ...rest] = all
  const wait = GLANCE - (reads(on.text) - left)
  return wait > 0 ? { all: [on, ...more, ...rest].slice(0, WAITING), left: Math.min(left, wait) } : from([...more, ...rest].slice(0, WAITING))
}
/** Time goes by. */
export const heard = (line: Line, ms: number): Line => (line.left > ms ? { ...line, left: line.left - ms } : from(line.all.slice(1)))
/** Without what was said under those keys. */
export function without(line: Line, keys: string[]): Line {
  const all = line.all.filter((t) => !t.key || !keys.includes(t.key))
  return all.length === line.all.length ? line : all[0] === line.all[0] ? { ...line, all } : from(all)
}
