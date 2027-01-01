'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Folk } from '@/lib/register'
import Skulk from './Skulk'

const BTN = 'loud mt-[clamp(10px,1.4*var(--vw),24px)] grid size-12 shrink-0 place-items-center border-3 border-ink bg-pale text-[28px] text-ink hover:bg-goo'
const DOT = { '--dot': 'rgb(13 10 28 / 0.15)' } as React.CSSProperties
/** Everybody at once. Whoever is picked opens large, with all there is to know about them, and the address of the page goes along. */
export default function Wall({ all, regions }: { all: Folk[]; regions: string[] }) {
  const [where, setWhere] = useState('')
  const [word, setWord] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const box = useRef<HTMLDialogElement>(null)
  const w = word.trim().toLowerCase()
  const shown = all.filter((f) => (!where || f.region === where) && (!w || `${f.name} ${f.from} ${f.line} ${f.life} ${f.kinds.join(' ')}`.toLowerCase().includes(w)))
  const among = shown.some((f) => f.id === open) ? shown : all
  const at = among.findIndex((f) => f.id === open)
  const now = at < 0 ? undefined : among[at]!

  const show = useCallback((id: string | null) => {
    setOpen(id)
    history.replaceState(history.state, '', id ? `#${id}` : location.pathname)
  }, [])
  // somebody who was sent here to look at one of them
  useEffect(() => {
    const go = () => { const id = location.hash.slice(1); if (all.some((f) => f.id === id)) setOpen(id) }
    go()
    addEventListener('hashchange', go)
    return () => removeEventListener('hashchange', go)
  }, [all])
  const isOpen = !!now
  useEffect(() => {
    const d = box.current!
    if (isOpen && !d.open) d.showModal()
    else if (!isOpen && d.open) d.close()
    document.documentElement.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.documentElement.style.overflow = '' }
  }, [isOpen])
  const step = (n: number) => { box.current!.scrollTo(0, 0); show(among[(at + n + among.length) % among.length]!.id) }
  const chip = (on: boolean) => `loud border-3 border-ink px-3.5 py-2 text-[clamp(16px,1.1*var(--vw),22px)] ${on ? 'bg-goo text-ink' : 'bg-pale text-ink hover:bg-gold'}`
  return (
    <>
      <div className="pad flex flex-wrap items-center gap-2.5">
        <button type="button" aria-pressed={!where} onClick={() => setWhere('')} className={chip(!where)}>All of them</button>
        {regions.map((r) => <button key={r} type="button" aria-pressed={r === where} onClick={() => setWhere(r === where ? '' : r)} className={chip(r === where)}>{r}</button>)}
        <input type="search" value={word} onChange={(e) => setWord(e.target.value)} placeholder="Find somebody" aria-label="Find a people" className="h-12 min-w-0 flex-1 basis-[200px] border-3 border-ink bg-pale px-4 font-semibold text-ink placeholder:text-ink/60" />
        <button type="button" onClick={() => show(all[Math.floor(Math.random() * all.length)]!.id)} className={chip(false)}>Anybody</button>
      </div>
      <ul className="pad relative mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5">
        {shown.map((f, i) => (
          <li key={f.id} className={`relative ${i === 0 && !w && !where ? 'col-span-2 row-span-2' : ''}`}>
            {i === 11 && !w && !where && <Skulk n={5} className="inset-x-[12%] bottom-full z-10" />}
            <button type="button" onClick={() => show(f.id)} className="group relative flex h-full w-full flex-col overflow-hidden border-3 border-ink text-left transition-transform duration-150 hover:-translate-y-1 hover:shadow-block" style={{ background: f.tone }}>
              <span className="dots absolute inset-0" style={DOT} />
              <span className="relative grid w-full flex-1 items-end pt-5"><img src={i === 0 ? f.pic : f.pic.replace('kin-', 'small-')} alt="" loading="lazy" width={640} height={391} className="w-full origin-bottom transition-transform duration-200 group-hover:scale-[1.07] motion-reduce:transition-none" /></span>
              <span className="loud relative w-full border-t-3 border-ink bg-pale px-3 py-2 text-[clamp(20px,1.6*var(--vw),32px)] text-ink group-hover:bg-goo">{f.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {!shown.length && <p role="status" className="pad mt-8 text-[1.15em]">Nobody by that name has come through here. Have you asked at the Lost and Found?</p>}

      <dialog
        ref={box} aria-label={now?.name} onClose={() => show(null)} onClick={(e) => { if (e.target === box.current) show(null) }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1) }}
        className="mx-auto mt-[max(3dvh,min(8dvh,80px))] mb-auto max-h-[92dvh] w-[min(1560px,95*var(--vw))] max-w-none overflow-y-auto overscroll-contain [scrollbar-gutter:stable] border-4 border-ink bg-pale text-ink backdrop:bg-ink/85"
      >
        {/* always in the same spot, whoever it is about: one clicks through all of them without looking */}
        <div className="sticky top-0 z-20 flex h-0 justify-end gap-2 pr-[clamp(10px,1.4*var(--vw),24px)]">
          <button type="button" onClick={() => step(-1)} aria-label="The ones before" className={BTN}>‹</button>
          <button type="button" onClick={() => step(1)} aria-label="The next ones" className={BTN}>›</button>
          <button type="button" autoFocus onClick={() => show(null)} aria-label="Close" className={BTN}>×</button>
        </div>
        {now && (
          <div className="grid lg:grid-cols-[1.25fr_1fr]">
            <div className="relative grid min-h-[230px] content-end overflow-hidden border-ink max-lg:border-b-4 lg:border-r-4" style={{ background: now.tone }}>
              {now.home && <img key={`${now.id}-home`} src={now.home} alt="" className="absolute inset-0 size-full object-cover" />}
              <div className="dots absolute inset-0" style={DOT} />
              <img key={now.id} src={now.pic} alt={`Some ${now.name}: ${now.kinds.join(', ')}`} width={1800} height={1100} className="enter relative w-full self-end pt-14" />
              <blockquote className="absolute top-4 left-4 max-w-[70%] max-lg:max-w-[calc(100%-13.5rem)] border-4 border-ink bg-white px-4 py-2 font-hand text-[clamp(17px,1.4*var(--vw),28px)] leading-tight font-semibold">{now.says}</blockquote>
            </div>
            <div className="grid content-start gap-4 p-[clamp(18px,2.4*var(--vw),44px)]">
              <h2 className="text-[clamp(42px,4.4*var(--vw),92px)] lg:pr-44">{now.name}</h2>
              {now.from && <p className="loud w-fit max-w-full bg-ink px-3 py-1.5 text-[clamp(16px,1.2*var(--vw),24px)] text-pale">{now.from}</p>}
              <p className="text-[1.06em] font-bold">{now.life}</p>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {now.facts.map(([what, say], i) => <div key={what} className={i === 0 ? 'sm:col-span-2' : ''}><dt className="loud text-[clamp(17px,1.2*var(--vw),24px)] text-[#5a3fb0]">{what}</dt><dd className="mt-0.5 text-[0.95em] leading-snug">{say}</dd></div>)}
              </dl>
              {now.kinds.length > 1 && <ul className="flex flex-wrap gap-1.5">{now.kinds.map((k) => <li key={k} className="border-2 border-ink px-2 py-0.5 text-[0.85em] font-semibold">{k}</li>)}</ul>}
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
