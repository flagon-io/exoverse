'use client'

import { useEffect, useRef, useState } from 'react'
import { type Fuel, FUELS } from '@/lib/fuels'
import Film from './Film'
import Flames from './Flames'
import { Room, tell, useAllSpoiled } from './spoil'
import { ch } from '@/lib/safe'

/** In which chapter one gets each of them. */
const FROM = [3, 4, 5, 5]

/** What there is to know about one of them, and where to get it: as many of its hints as were asked for. */
const Words = ({ fuel, told, more }: { fuel: Fuel; told: number; more?: () => void }) => (
  <div className="grid content-start gap-x-[calc(4*var(--vw))] gap-y-3 [grid-area:1/1] lg:grid-cols-2">
    <div><h2 className="text-[clamp(34px,2.9*var(--vw),58px)] leading-none">{fuel.name}</h2><p className="mt-2 text-[1.1em]">{fuel.far}</p><p className="text-dim">{fuel.burns}.</p></div>
    <div className="grid content-start justify-items-start gap-2.5">
      {fuel.hints.slice(0, told).map((h) => <p key={h} className="max-w-[36em]">{h}</p>)}
      {told < fuel.hints.length && <button type="button" onClick={more} className="loud border-3 border-pale/40 px-4 py-2 text-[20px] hover:border-goo hover:text-goo">{told ? 'Just tell me' : 'Where do I get it?'}</button>}
    </div>
  </div>
)

/** As much room as all of that takes, for the ones that are still under a lid. */
const Kept = ({ fuel }: { fuel: Fuel }) => (
  <div aria-hidden className="grid content-start gap-x-[calc(4*var(--vw))] gap-y-3 [grid-area:1/1] lg:grid-cols-2">
    <div><Room of="N" className="text-[clamp(34px,2.9*var(--vw),58px)] leading-none" /><Room of={fuel.far} className="mt-2 text-[1.1em]" /><Room of={`${fuel.burns}.`} /></div>
    <div className="grid content-start gap-2.5">{fuel.hints.map((h) => <Room key={h} of={h} className="max-w-[36em]" />)}</div>
  </div>
)

/** One flight for each fuel, filmed in the game. Whoever hasn't got that far yet lifts the lid themselves. */
export default function Reach() {
  const [n, setN] = useState(0)
  /** From which on the lid is still on. The first one comes with the ship, and is no secret. */
  const off = useAllSpoiled(FUELS.map((f) => `fuel-${f.film}`)).map((o, i) => o || !i)
  const open = off.indexOf(false) < 0 ? FUELS.length - 1 : off.indexOf(false) - 1
  const [told, setTold] = useState(0)
  /** What goes by right now, or what the ship says when it gives up. */
  const [passing, setPassing] = useState('')
  const film = useRef<HTMLDivElement>(null)
  // somebody has put all the lids back on
  if (n > open) { setN(open); setTold(0) }
  const fuel = FUELS[Math.min(n, open)]!
  useEffect(() => {
    setPassing(matchMedia('(prefers-reduced-motion: reduce)').matches ? fuel.end : '')
    const root = film.current!
    // a film says what time it is only to itself, so one listens on its way down
    const at = (e: Event) => { const t = (e.target as HTMLVideoElement).currentTime; setPassing([...fuel.passes].reverse().find(([from]) => t >= from)?.[1] ?? '') }
    root.addEventListener('timeupdate', at, true)
    return () => root.removeEventListener('timeupdate', at, true)
  }, [fuel])
  const pick = (i: number) => { if (i > open + 1) return; if (i > open) tell(`fuel-${FUELS[i]!.film}`); setN(i); setTold(0) }
  return (
    <div>
      <h1 className="pad pt-[132px] pb-3.5 text-center text-[clamp(38px,min(10.6*var(--vw),7.6svh),64px)] leading-[0.92] lg:inked lg:absolute lg:z-10 lg:pt-[138px] lg:text-left lg:text-[clamp(40px,min(4*var(--vw),7svh),78px)]">How far, and on what</h1>
      <div ref={film} className="reach relative h-[clamp(320px,84*var(--vw),440px)] overflow-hidden border-y-4 border-ink bg-[#0b0820] lg:h-[clamp(400px,100svh-320px,860px)] lg:border-t-0">
        <Film key={fuel.name} name={fuel.film} first={n === 0} className="enter absolute inset-0 lg:[&_img]:object-[50%_80%] lg:[&_video]:object-[50%_80%]" alt={`The ship from behind, on its way. ${fuel.far}`} />
        <p key={passing} className="stop" data-end={passing === fuel.end || undefined} hidden={!passing}>{passing}</p>
      </div>
      <div className="pad grid grid-cols-4 gap-1.5 bg-ink py-2.5 lg:gap-2.5">
        {FUELS.map((f, i) => (
          <button key={f.name} type="button" aria-pressed={i === n} disabled={i > open + 1} onClick={() => pick(i)} className={`loud flex min-h-[58px] items-center justify-center gap-3 border-3 px-1.5 text-center text-[clamp(15px,1.5*var(--vw),28px)] leading-none ${i === n ? 'border-pale bg-deep' : 'border-ink bg-night enabled:hover:text-goo'} disabled:text-dim`}>
            {i <= open ? <><span className="max-lg:hidden [&_svg]:mb-0 [&_svg]:h-[34px]"><Flames fire={f.fire} rim={f.rim} /></span>{f.name}</> : i === open + 1 ? <span>Lift the lid <small className="block font-sans text-[0.68em] font-bold normal-case not-italic">{ch(FROM[i]!)}</small></span> : <span aria-label="Not yet">? ? ?</span>}
          </button>
        ))}
      </div>
      {/* as high as the longest of them with all of its hints, so that nothing moves; and clear of the slant below, which reaches up over it */}
      <div className="pad grid bg-night pt-5 pb-[calc(5*var(--vw)+28px)]">
        {FUELS.map((f) => <Kept key={f.name} fuel={f} />)}
        <div key={fuel.name} className="enter grid [grid-area:1/1]"><Words fuel={fuel} told={told} more={() => setTold(told + 1)} /></div>
      </div>
    </div>
  )
}
