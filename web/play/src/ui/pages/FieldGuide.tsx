'use client'
/**
 * The Field Guide: everybody and everything out there, as far as one has found it out oneself. What is in it is written in content/lore.
 * A people fills up as one gets to know them: met once, talked to three times, been to where they live, read what it says there.
 */
import { type ReactNode, useEffect, useState } from 'react'
import { AGES, span, yearly } from '@/rules/lore/ages'
import type { Kind, Ref } from '@/rules/lore/format'
import type { Bit } from '@/rules/lore/links'
import type { Page, Pages } from '@/rules/lore/compile'
import { knows } from '@/rules/story/story'
import { useStory } from '@/state/story'
import { Nothing } from '@/ui/Nothing'

const KINDS: [Kind, string][] = [['people', 'Peoples'], ['place', 'Places'], ['who', 'Characters'], ['side', 'Sides'], ['event', 'What happened'], ['thing', 'Things'], ['question', 'Open questions'], ['tale', 'Stories'], ['note', 'Read out there'], ['age', 'Ages']]
const HOW: Record<string, string> = { friend: 'Gets on with', grudge: 'Can’t stand', debt: 'Owes', kin: 'Family' }
type Known = Record<string, number>
/** Whether one has come across it. Ages and sides are known to everybody who is in there for longer than a coffee. */
export const hasPage = (ref: string, p: Page, lore: Known) => (p.kind === 'age' ? Object.keys(lore).length > 4 : p.kind === 'side' ? p.ties.some((t) => t.to.startsWith('people/') && lore[t.to]) : p.kind === 'note' ? !!lore[ref] : (p.found ?? []).some((f) => lore[f]))

export function FieldGuide() {
  const s = useStory()
  const [pages, setPages] = useState<Pages | null>(null)
  const [kind, setKind] = useState<Kind>('people')
  const [at, setAt] = useState<Ref | null>(null)
  const [asked, setAsked] = useState('')
  useEffect(() => { let on = true; void import('@/rules/lore/guide.json').then((m) => { if (on) setPages(m.pages as unknown as Pages) }); return () => { on = false } }, [])
  if (!knows(s)) return <p className="empty">It is empty. It says on the cover that this is going to change.</p>
  if (!pages) return null
  const all = Object.entries(pages) as [Ref, Page][]
  const known = new Set(all.filter(([r, p]) => hasPage(r, p, s.lore)).map(([r]) => r))
  const words = asked.trim().toLowerCase()
  const listed = all.filter(([r, p]) => (words ? known.has(r) && `${p.name} ${p.line}`.toLowerCase().includes(words) : p.kind === kind))
  const mine = listed.filter(([r]) => known.has(r)).sort((a, b) => (a[1].from ?? 0) - (b[1].from ?? 0) || a[1].name.localeCompare(b[1].name))
  const open = at && known.has(at) ? at : mine[0]?.[0]
  const go = (r: Ref) => { setAt(r); setAsked(''); setKind(pages[r].kind) }
  return (
    <div className="guide">
      <nav aria-label="What there is in it">
        <input type="search" value={asked} onChange={(e) => setAsked(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder="Look something up" aria-label="Look something up" />
        <div className="kinds" role="tablist">
          {KINDS.map(([k, name]) => { const of = all.filter(([, p]) => p.kind === k); return <button key={k} role="tab" aria-selected={!words && kind === k} onClick={() => { setKind(k); setAsked(''); setAt(null) }}>{name}<small>{of.filter(([r]) => known.has(r)).length}/{of.length}</small></button> })}
        </div>
        <ul>
          {mine.map(([r, p]) => <li key={r}><button aria-current={open === r} onClick={() => setAt(r)}>{p.name}{p.kind === 'people' && <i aria-label={`${steps(r, p, s.lore)} of 4`}>{'●'.repeat(steps(r, p, s.lore))}{'○'.repeat(4 - steps(r, p, s.lore))}</i>}</button></li>)}
          {!words && listed.length > mine.length && <li className="more">{listed.length - mine.length} more, somewhere out there</li>}
          {words && !mine.length && <li className="more">Nothing that you have come across</li>}
        </ul>
      </nav>
      {open ? <Entry key={open} of={open} page={pages[open]} pages={pages} known={known} lore={s.lore} go={go} /> : <Nothing of="eye" color="#9fe8ff" name="Nothing yet" say="Go somewhere, talk to somebody, and read what is on the walls." />}
    </div>
  )
}
const homeOf = (p: Page) => p.ties.find((t) => t.to.startsWith('place/'))?.to
/** How much of a people one knows: met them, talked to three, been to where they live, read what it says there. */
const steps = (ref: Ref, p: Page, lore: Known) => { const home = homeOf(p); return +!!lore[ref] + +((lore[ref] ?? 0) > 2) + +!!(home && lore[home]) + +!!(home && lore[`note/${home.slice(6)}`]) }

function Entry({ of, page: p, pages, known, lore, go }: { of: Ref; page: Page; pages: Pages; known: Set<Ref>; lore: Known; go: (r: Ref) => void }) {
  const say = (bits: Bit[] | undefined): ReactNode => bits?.map((b, i) => (typeof b === 'string' ? b : known.has(b[0]) ? <button key={i} className="link" onClick={() => go(b[0])}>{b[1]}</button> : b[1]))
  const name = (r: Ref) => (known.has(r) ? <button className="link" onClick={() => go(r)}>{pages[r].name}</button> : pages[r].name)
  const years = p.from !== undefined && p.kind !== 'age' ? (p.to !== undefined ? span(p.from, p.to) : yearly(p.from)) : p.is.year ? '' : null
  const home = homeOf(p)
  const folk = p.kind === 'people'
  const [well, been, read] = [(lore[of] ?? 0) > 2, !!(home && lore[home]), !!(home && lore[`note/${home.slice(6)}`])]
  const ties = p.ties.filter((t) => t.why.length && (!folk || well))
  return (
    <article>
      <header><h2>{p.name}</h2>{years && <p className="when">{years}</p>}{p.rumor && <p className="when">So they say</p>}</header>
      {p.kind !== 'note' && !folk && <p className="line">{p.line}</p>}
      {p.is.form && <p className="when">{say(p.is.form)}, by {say(p.is.by)}</p>}
      {folk && p.is.life && <><p className="line">{say(p.is.life)}</p>{p.is.says && <blockquote>“{say(p.is.says)}”</blockquote>}</>}
      {p.text.map((t, i) => <Paragraph key={i} bits={t} say={say} />)}
      {folk && p.is.custom && (well ? <dl>
        <dt>Hello</dt><dd>“{say(p.is.greeting)}”</dd><dt>And when they are angry</dt><dd>“{say(p.is.curse)}”</dd><dt>They say</dt><dd>“{say(p.is.proverb)}”</dd><dt>They eat</dt><dd>{say(p.is.food)}</dd><dt>One does this</dt><dd>{say(p.is.custom)}</dd>
      </dl> : <p className="still">Talk to three of them, and you will know what they eat and whom they can’t stand.</p>)}
      {folk && p.is.looks && (been ? <><h3>Why they look like that</h3><p>{say(p.is.looks)}</p></> : home && <p className="still">Somebody at home would know why they look like that. Home is {name(home)}.</p>)}
      {folk && p.is.deed && been && (read ? <><h3>What others still talk about</h3><p>{say(p.is.deed)}</p></> : <p className="still">There is something to read in {name(home!)}. After that you will understand a few things.</p>)}
      {['does', 'says', 'wants', 'best', 'worst', 'over', 'left'].filter((k) => p.is[k]).length > 0 && <dl>{([['does', 'Does'], ['says', 'Says'], ['wants', 'Wants'], ['best', 'At its best'], ['worst', 'At its worst'], ['over', 'Overhead'], ['there', 'Worth the trip'], ['left', 'What is left']] as const).map(([k, t]) => p.is[k] && !folk && <div key={k}><dt>{t}</dt><dd>{say(p.is[k])}</dd></div>)}</dl>}
      {p.claims && <><h3>Who says what</h3><ul className="ties">{p.claims.map((c) => <li key={c.to}><b>{name(c.to)}</b> {say(c.why)}</li>)}</ul></>}
      {ties.length > 0 && <><h3>Tied to</h3><ul className="ties">{ties.map((t) => <li key={t.to} data-how={t.how}><b>{t.how && <small>{HOW[t.how]}</small>}{name(t.to)}</b> {say(t.why)}</li>)}</ul></>}
      {p.kind === 'people' && p.is.since && <p className="when">They have been like this since {AGES.find((a) => a.id === String(p.is.since[0]))?.name.replace(/^The/, 'the')}</p>}
    </article>
  )
}
/** The little there is to set in it: a heading, something set apart, bold and slanted words, and what was crossed out. */
function Paragraph({ bits, say }: { bits: Bit[]; say: (b: Bit[]) => ReactNode }) {
  const first = typeof bits[0] === 'string' ? bits[0] : ''
  const quote = first.startsWith('> ')
  const body = quote ? [first.slice(2), ...bits.slice(1)] : bits
  const out = styled(body).map((r, i) => r.br ? <br key={i} /> : r.b ? <b key={i}>{say(r.bits)}</b> : r.i ? <em key={i}>{say(r.bits)}</em> : r.s ? <s key={i}>{say(r.bits)}</s> : <span key={i}>{say(r.bits)}</span>)
  return quote ? <blockquote>{out}</blockquote> : <p>{out}</p>
}
type Run = { bits: Bit[]; b?: boolean; i?: boolean; s?: boolean; br?: boolean }
export function styled(bits: Bit[]): Run[] {
  const [out, on] = [[] as Run[], { b: false, i: false, s: false }]
  const put = (b: Bit) => { const l = out.at(-1); if (l && !l.br && l.b === on.b && l.i === on.i && l.s === on.s) l.bits.push(b); else out.push({ bits: [b], ...on }) }
  for (const b of bits) {
    if (typeof b !== 'string') { put(b); continue }
    for (const t of b.split(/(\*\*|\*|~~|\n)/)) { if (t === '**') on.b = !on.b; else if (t === '*') on.i = !on.i; else if (t === '~~') on.s = !on.s; else if (t === '\n') out.push({ bits: [], br: true }); else if (t) put(t) }
  }
  return out
}
