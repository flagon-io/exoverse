/**
 * How an entry of the lore is written: a file in content/lore/<kind>/<id>.md, with a few lines between two rules on top and plain text
 * below. This reads one, and knows nothing about what is in the others: that is check.ts. How to write them is in content/lore/README.md.
 */
export const WRITTEN = ['age', 'event', 'place', 'people', 'who', 'side', 'thing', 'question', 'tale', 'note'] as const
export type Kind = (typeof WRITTEN)[number]
export type Ref = `${Kind}/${string}`
export const STATES = ['canon', 'rumor', 'draft'] as const
export const SHOWN = ['open', 'layover', 'game'] as const
/** What there can be between two of them. A tie without a word in front is just that. */
export const HOWS = ['friend', 'grudge', 'debt', 'kin'] as const
export type How = (typeof HOWS)[number]
export type Tied = { to: Ref; how?: How; why: string }
export type Entry = {
  ref: Ref; kind: Kind; id: string; name: string; /** In one sentence: it is what a preview shows. */ line: string
  /** Other names for it, which become links as well. */ also: string[]
  state: (typeof STATES)[number]; shown: (typeof SHOWN)[number]
  from?: number; to?: number
  ties: Tied[]
  /** What this says that others may say as well, and then the same way. */ facts: Record<string, string>
  /** Who claims what, of a question. */ claims: Tied[]
  /** Any of these is enough to find it in the game. */ found: Ref[]
  /** What only entries of its kind have. */ is: Record<string, string>
  text: string
}

/** What each kind may say besides what all of them do, and what it can't do without. */
export const FIELDS: Record<Kind, { may: string[]; must: string[] }> = {
  age: { may: ['left'], must: ['from', 'to', 'left'] },
  event: { may: ['age'], must: ['year', 'age'] },
  place: { may: ['region', 'over', 'spot', 'site', 'picture'], must: [] },
  people: { may: ['gone', 'unmet', 'since', 'life', 'says', 'varies', 'kinds', 'looks', 'custom', 'food', 'greeting', 'curse', 'proverb'], must: [] },
  who: { may: ['of', 'home', 'born', 'died', 'does', 'says', 'picture'], must: ['does'] },
  side: { may: ['wants', 'does', 'best', 'worst'], must: ['wants', 'does', 'best', 'worst'] },
  thing: { may: ['picture'], must: [] },
  question: { may: [], must: ['claims'] },
  tale: { may: ['age', 'form', 'by'], must: ['year', 'age', 'form', 'by'] },
  note: { may: ['at', 'as', 'by', 'question'], must: ['at', 'as', 'by'] },
}
const ALL = ['name', 'line', 'also', 'state', 'shown', 'year', 'from', 'to', 'ties', 'facts', 'found', 'claims']
const LISTS = ['ties', 'facts', 'claims']

/** One file, or what is wrong with it, each in a sentence that somebody understands who has never seen this code. */
export function read(path: string, raw: string): { entry: Entry | null; wrong: string[] } {
  const wrong: string[] = []
  const say = (t: string) => void wrong.push(`${path}: ${t}`)
  const m = /^([a-z]+)\/([a-z0-9-]+)\.md$/.exec(path)
  if (!m || !WRITTEN.includes(m[1] as Kind)) return { entry: null, wrong: [`${path}: a file lies in a folder that is called like its kind (${WRITTEN.join(', ')}), and its own name has small letters, digits and hyphens only`] }
  const [kind, id] = [m[1] as Kind, m[2]]
  const parts = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw.replace(/\r\n/g, '\n').replace(/^\uFEFF/, ''))
  if (!parts) return { entry: null, wrong: [`${path}: it has to begin with a line of three hyphens, then what it is, then three hyphens again`] }
  const flat: Record<string, string> = {}
  const lists: Record<string, [string, string][]> = {}
  let list: string | null = null
  for (const [i, l] of parts[1].split('\n').entries()) {
    if (!l.trim()) continue
    const inner = /^ {2}(\S[^:]*): (.+)$/.exec(l)
    if (inner && list) { lists[list].push([inner[1].trim(), inner[2].trim()]); continue }
    const top = /^([a-z]+):(?: (.*))?$/.exec(l)
    if (!top) { say(`line ${i + 2} is neither “name: something” nor, below a list, two spaces and “what: why”`); continue }
    const [, key, value = ''] = top
    if (!ALL.includes(key) && !FIELDS[kind].may.includes(key)) { say(`“${key}” means nothing in ${kind === 'age' || kind === 'event' ? 'an' : 'a'} ${kind}. It can have: ${[...ALL, ...FIELDS[kind].may].join(', ')}`); continue }
    if (key in flat || key in lists) say(`“${key}” is in there twice`)
    list = null
    if (LISTS.includes(key)) { list = key; lists[key] = []; if (value) say(`“${key}” is a list: what belongs to it comes in the lines below, with two spaces in front`) } else if (!value.trim()) say(`“${key}” is empty. Leave the line out, or say something`)
    else flat[key] = value.trim()
  }
  const has = (k: string) => k in flat || k in lists || (k === 'from' && 'year' in flat)
  if (!['place', 'people', 'note'].includes(kind)) for (const k of ['name', 'line']) if (!has(k)) say(`it needs a “${k}”`)
  for (const k of FIELDS[kind].must) if (!has(k)) say(`it needs a “${k}”`)
  const one = <T extends string>(key: string, of: readonly T[], or: T): T => { const v = flat[key]; if (v === undefined) return or; if (!of.includes(v as T)) { say(`“${key}” is one of ${of.join(', ')}, and not “${v}”`); return or } return v as T }
  const year = (key: string) => { const v = flat[key]; if (v === undefined) return undefined; if (!/^-?\d{1,9}$/.test(v)) { say(`“${key}” is a year, counted from the night the war ended, as a number: -204 is 204 before it. “${v}” is not`); return undefined } return +v }
  const refs = (all: [string, string][]): Tied[] => all.flatMap(([to, why]) => {
    if (!isRef(to)) { say(`“${to}” is no link. One looks like who/pim or place/vesper`); return [] }
    const h = /^\((\w+)\) (.+)$/.exec(why)
    if (h && !HOWS.includes(h[1] as How)) say(`“(${h[1]})” is nothing two of them can be to each other. There is ${HOWS.join(', ')}`)
    return [{ to, ...(h && HOWS.includes(h[1] as How) && { how: h[1] as How }), why: h ? h[2] : why }]
  })
  const words = (key: string) => (flat[key] ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const found = words('found').filter((r): r is Ref => { if (isRef(r)) return true; say(`“found” names links, with commas in between, and “${r}” is none`); return false })
  const from = year('year') ?? year('from')
  const to = year('to')
  return {
    entry: {
      ref: `${kind}/${id}`, kind, id, name: flat.name ?? (kind === 'note' ? up(flat.by) : ''), line: flat.line ?? (kind === 'note' ? 'Something to read.' : ''), also: words('also'), state: one('state', STATES, 'canon'), shown: one('shown', SHOWN, 'open'),
      ...(from !== undefined && { from }), ...(to !== undefined && { to }),
      ties: refs(lists.ties ?? []), claims: refs(lists.claims ?? []), facts: Object.fromEntries(lists.facts ?? []), found,
      is: Object.fromEntries(Object.entries(flat).filter(([k]) => FIELDS[kind].may.includes(k))), text: parts[2].trim(),
    },
    wrong,
  }
}
const up = (s = '') => s.charAt(0).toUpperCase() + s.slice(1)
export const isRef = (s: string): s is Ref => { const [k, id, ...more] = s.split('/'); return !more.length && WRITTEN.includes(k as Kind) && /^[a-z0-9-]+$/.test(id ?? '') }
