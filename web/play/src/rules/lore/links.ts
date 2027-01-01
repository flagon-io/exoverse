/** Turns the names in a text into links. Whoever writes doesn't have to think of it; [[who/pim|the cook]] is for where no name is said. */
import { type Entry, isRef, type Ref } from './format'

/** A piece of text, or a link with what it says. */
export type Bit = string | [to: Ref, say: string]
const safe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export function linker(all: Entry[]) {
  const names = new Map<string, Ref>()
  // places, people and sides come before what is only named after them
  const first = ['people', 'place', 'who', 'side', 'thing', 'event', 'age', 'question', 'tale', 'note']
  for (const e of all.filter((o) => o.kind !== 'note' && o.kind !== 'question').toSorted((a, b) => first.indexOf(a.kind) - first.indexOf(b.kind))) for (const n of [e.name, ...e.also]) if (!names.has(n)) names.set(n, e.ref)
  const corpus = all.map((e) => [e.line, e.text, ...Object.values(e.is), ...e.ties.map((t) => t.why)].join('\n')).join('\n')
  const small = new Set(corpus.match(/\b[a-z]+\b/g))
  /** A name that is also an ordinary word: at the head of a sentence nobody can tell which it is. */
  const plain = new Set([...names.keys()].filter((n) => !n.includes(' ') && small.has(n.toLowerCase())))
  const one = new RegExp(`(?<![\\p{L}\\d-])(${[...names.keys()].sort((a, b) => b.length - a.length).map(safe).join('|')})(?![\\p{L}\\d-])`, 'gu')
  const names_ = (t: string, self: Ref, had: Set<Ref>, before: string): Bit[] => {
    const out: Bit[] = []
    let at = 0
    for (const m of t.matchAll(one)) {
      const to = names.get(m[1])!
      const head = /(^|[.!?:“”\n]\s*)$/.test(before + t.slice(0, m.index))
      if (to === self || had.has(to) || (head && plain.has(m[1]))) continue
      had.add(to)
      if (m.index > at) out.push(t.slice(at, m.index))
      out.push([to, m[1]])
      at = m.index + m[1].length
    }
    if (at < t.length) out.push(t.slice(at))
    return out
  }
  /** A paragraph, with each name linked once. */
  return (t: string, self: Ref, had = new Set<Ref>()): Bit[] => {
    const out: Bit[] = []
    let at = 0
    for (const m of t.matchAll(/\[\[([^\]|]+)\|([^\]]+)\]\]/g)) {
      if (m.index > at) out.push(...names_(t.slice(at, m.index), self, had, t.slice(0, at)))
      out.push(isRef(m[1]) && m[1] !== self ? [m[1], m[2]] : m[2])
      at = m.index + m[0].length
    }
    if (at < t.length) out.push(...names_(t.slice(at), self, had, t.slice(0, at)))
    return out
  }
}
export const plainly = (bits: Bit[]) => bits.map((b) => (typeof b === 'string' ? b : b[1])).join('')
/** The links that somebody wrote by hand. */
export const byHand = (t: string) => [...t.matchAll(/\[\[([^\]]*)\]\]/g)].map((m) => m[1])
