/** What the game and the site get of the lore. Nothing that is a draft leaves here, and the site gets nothing that is not open. */
import { PEOPLES } from '../people/peoples'
import type { Entry, Kind, Ref } from './format'
import { HOMES, REGIONS } from './homes'
import { kinOf } from './kin'
import { type Bit, linker } from './links'
import { tiesFor } from './whole'

export type Page = {
  kind: Kind; name: string; line: string; rumor?: true; from?: number; to?: number
  /** Paragraphs. One that begins with ## is a heading, and one with > stands apart. */ text: Bit[][]
  is: Record<string, Bit[]>
  ties: { to: Ref; how?: string; why: Bit[] }[]
  claims?: { to: Ref; why: Bit[] }[]
  /** Any of these finds it in the game. */ found?: Ref[]
  /** How many notes hang there that one can only read in the game. */ notes?: number
  /** On the site: the ground of a world, and the sky over it. A people has those of its home. */ look?: [ground: string, sky: string]
  /** On the site: where a people is from, in their words. */ whence?: string
}
export type Pages = Record<Ref, Page>
/** What is a name for the page to work with, and no text. */
const BARE = ['since', 'year', 'born', 'died', 'of', 'home', 'age', 'at', 'as', 'question', 'picture', 'sort', 'region', 'star', 'light', 'spot', 'kinds']
function pages(all: Entry[], seen: (r: Ref) => boolean): Pages {
  const link = linker(all)
  const only = (bits: Bit[]) => bits.reduce<Bit[]>((o, b) => { const t = typeof b === 'string' || seen(b[0]) ? b : b[1]; const last = o.at(-1); if (typeof t === 'string' && typeof last === 'string') o[o.length - 1] = last + t; else o.push(t); return o }, [])
  return Object.fromEntries(all.filter((e) => seen(e.ref)).map((e) => [e.ref, {
    kind: e.kind, name: e.name, line: e.line, ...(e.state === 'rumor' && { rumor: true as const }), ...(e.from !== undefined && { from: e.from }), ...(e.to !== undefined && { to: e.to }),
    text: e.text ? e.text.split(/\n{2,}/).map((p) => only(link(p.trim(), e.ref))) : [],
    is: Object.fromEntries(Object.entries(e.is).filter(([k]) => k !== 'site').map(([k, v]) => [k, BARE.includes(k) ? [v] : only(link(v, e.ref))])),
    ties: tiesFor(e.ref, all).filter((t) => seen(t.to)).map((t) => ({ to: t.to, ...(t.how && { how: t.how }), why: only(link(t.why, e.ref, new Set([t.to]))) })),
    ...(e.claims.length && { claims: e.claims.filter((t) => seen(t.to)).map((t) => ({ to: t.to, why: only(link(t.why, e.ref, new Set([t.to]))) })) }),
    ...(e.found.length && { found: e.found }),
  }]))
}
/** For the world itself: what somebody needs who walks about in it. */
export function forWorld(all: Entry[]) {
  const real = all.filter((e) => e.state !== 'draft')
  return {
    ages: real.filter((e) => e.kind === 'age').sort((a, b) => a.from! - b.from!).map((e) => ({ id: e.id, name: e.name, from: e.from!, to: e.to!, line: e.line, story: e.text.split(/\n{2,}/), left: e.is.left })),
    sides: real.filter((e) => e.kind === 'side').map((e) => ({ id: e.id, name: e.name, wants: e.is.wants, does: e.is.does, best: e.is.best, worst: e.is.worst, against: e.ties.filter((t) => t.how === 'grudge').map((t) => t.to.slice(5)) })),
    notes: real.filter((e) => e.kind === 'note').map((e) => ({ id: e.id, at: e.is.at, as: e.is.as, by: e.is.by, text: e.text, ...(e.is.question && { clue: e.is.question }) })),
    questions: real.filter((e) => e.kind === 'question').map((e) => ({ id: e.id, name: e.name, line: e.line })),
  }
}
/** The Field Guide: all of it, since the game knows who has found what. */
export function forGuide(all: Entry[]) {
  const real = all.filter((e) => e.state !== 'draft')
  return pages(real, () => true)
}
/** The site: what is open, and not even the names of the rest. */
export function forSite(all: Entry[]) {
  const real = all.filter((e) => e.state !== 'draft')
  const open = new Set(real.filter((e) => e.shown === 'open' && e.kind !== 'note').map((e) => e.ref))
  const out = pages(real, (r) => open.has(r))
  for (const p of Object.values(out)) if (p.found) { p.found = p.found.filter((r) => open.has(r)); if (!p.found.length) delete p.found }
  for (const e of real) if (e.kind === 'note') { const p = out[`place/${e.is.at}`]; if (p) p.notes = (p.notes ?? 0) + 1 }
  const look = (id?: string): Pick<Page, 'look'> => { const h = HOMES.find((o) => o.id === id); return h ? { look: [h.ground, h.sky ?? '#1a1730'] } : {} }
  for (const h of HOMES) Object.assign(out[`place/${h.id}`] ?? {}, look(h.id))
  for (const p of PEOPLES) Object.assign(out[`people/${p.id}`] ?? {}, look(kinOf(p.id)?.home), { whence: p.from })
  return { pages: out, regions: REGIONS.map(({ name, line, say }) => ({ name, line, say })) }
}
