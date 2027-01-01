'use client'

import Link from 'next/link'
import { Fragment, useState } from 'react'
import { CHAPTERS, ch, EPISODES as MILD } from '@/lib/safe'
import { HELP, type Stuck as One } from '@/lib/stuck'
import { Says, Spoil } from './spoil'

/** A hint, with the links in it. */
const Said = ({ children }: { children: string }) => <>{children.split(/(\[[^\]]+\]\([^)]+\))/).map((p, i) => { const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(p); return m ? <Link key={i} href={m[2]!} className="underline underline-offset-4 hover:text-goo">{m[1]}</Link> : <Fragment key={i}>{p}</Fragment> })}</>
/** One spot where somebody is stuck. Every press tells a little more, and the last one tells it. */
function Spot({ one }: { one: One }) {
  const [told, setTold] = useState(0)
  const [all, next] = [one.hints.length, one.hints.length - told]
  return (
    <li className="grid content-start gap-3 border-t-2 border-pale/15 py-5">
      <h4 className="text-[1.12em] leading-snug font-bold">{one.ask}</h4>
      <ol aria-live="polite" className="grid gap-2 empty:hidden">{one.hints.slice(0, told).map((h, i) => <li key={h} className={`enter max-w-[42em] border-l-4 pl-4 ${i === all - 1 ? 'border-gold' : 'border-goo/60 text-dim'}`}><Said>{h}</Said></li>)}</ol>
      {next > 0 && <button type="button" onClick={() => setTold(told + 1)} className={`loud w-fit border-3 px-4 py-1.5 text-[19px] ${next === 1 ? 'border-gold/70 text-gold hover:bg-gold hover:text-night' : 'border-goo/60 text-goo hover:bg-goo hover:text-night'}`}>{next === 1 ? 'Just tell me' : told ? 'A bit more' : 'Give me a nudge'}</button>}
    </li>
  )
}
const plain = (s: string) => s.toLowerCase().replaceAll('’', '\'')
/** A chapter by its number: its name may say too much. */
const named = (i: number) => (HELP[i]!.act === 'On the side' ? 'On the side' : `Chapter ${CHAPTERS[i]}`)
const inAct = new Map(HELP.flatMap((a, i) => a.episodes.map((e) => [e.name, i] as const)))
/** Every episode with what people get stuck on in it. Nothing is open to begin with, and nothing is told that nobody asked for. */
export default function Stuck() {
  const [act, setAct] = useState(0)
  const [find, setFind] = useState('')
  const words = plain(find).split(/\s+/).filter((w) => w.length > 1)
  const shown = words.length
    ? HELP.flatMap((a) => a.episodes).map((e) => ({ ...e, all: words.every((w) => plain(e.name).includes(w)) ? e.all : e.all.filter((o) => { const t = plain(`${e.name} ${o.ask}`); return words.every((w) => t.includes(w)) }) })).filter((e) => e.all.length)
    : HELP[act]!.episodes
  return (
    <>
      <label className="block max-w-[34em]"><span className="font-bold">What is in your way?</span><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="router, guard, breakers …" className="mt-2 block h-14 w-full border-3 border-ink bg-pale px-4 text-[1.05em] text-ink placeholder:text-ink/60" /></label>
      <div role="group" aria-label="Chapters" className={`mt-6 flex flex-wrap gap-1.5 ${words.length ? 'opacity-50' : ''}`}>
        {HELP.map((a, i) => <button key={a.act} type="button" aria-pressed={!words.length && i === act} onClick={() => { setFind(''); setAct(i) }} className={`loud border-3 border-ink px-4 py-2 text-[clamp(18px,1.5*var(--vw),28px)] ${!words.length && i === act ? 'bg-goo text-night' : 'bg-deep hover:text-goo'}`}>{named(i)}</button>)}
      </div>
      {/* its room is there in chapter one as well, which has nothing to hide */}
      <div className="mt-5 flex min-h-12 flex-wrap items-center gap-x-6 gap-y-3">{!words.length && HELP[act]!.episodes.some((e) => MILD[e.name]?.name) && <><Spoil key={act} id={`stuck-${act}`} at={HELP[act]!.act === 'On the side' ? 'any time' : ch(act + 1)} about={`the names of the episodes in ${named(act).toLowerCase()}`} /><p className="max-w-[34em] text-dim">Some of these go by another name until you say so. If you are in one, search for what your quest log calls it.</p></>}</div>
      <div className="mt-6 min-h-[60svh]">
        {shown.map((e) => (
          <details key={`${e.name}${words.length ? find : ''}`} open={words.length > 0 || undefined} className="group border-t-4 border-ink bg-deep/60 first:border-t-0">
            <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 hover:text-goo [&::-webkit-details-marker]:hidden"><span className="loud flex-1 text-[clamp(23px,2*var(--vw),40px)] leading-none">{words.length ? e.name : <Says as="span" id={`stuck-${inAct.get(e.name)}`} safe={MILD[e.name]?.name ?? e.name} real={e.name} />}</span><span className="text-[0.88em] text-dim">{e.all.length === 1 ? '1 question' : `${e.all.length} questions`}</span><span aria-hidden className="loud w-5 text-center text-[30px] leading-none text-goo"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">–</span></span></summary>
            <ul className="grid gap-x-[calc(4*var(--vw))] px-5 pb-4 lg:grid-cols-2">{e.all.map((o) => <Spot key={o.ask} one={o} />)}</ul>
          </details>
        ))}
        {!shown.length && <p className="py-6 text-dim">Nobody else has been stuck on that. <a href="https://github.com/flagon-io/exoverse/issues" className="underline underline-offset-4 hover:text-goo">Tell us on GitHub</a>, and it gets a hint.</p>}
      </div>
    </>
  )
}
