'use client'

import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { BRIDGE, COLORS, type Door, type Drop, mixed, NONE } from '@/lib/doors'
import Bridge from './Bridge'
import Counter from './Counter'
import Doorway from './Doorway'
import type { Foot } from './Pipes'

/** What the mud has found, one thing at a time. */
const LITTER = [
  <g key="sock"><path d="M8 3h13v15l12 8q5 5 0 9t-11 0L8 25z" fill="#f1f2ff" /><path d="M8 7h13M8 11h13" stroke="#ff4a3d" /></g>,
  <g key="duck"><path d="M4 22q3 14 17 13 14 0 15-13l-8 2q-5-1-4-7 3-3 1-8-4-6-11-3-6 4-3 12-2 5-7 4z" fill="#ffd84a" /><path d="M25 12l8 1-7 4z" fill="#ff8a2e" /><circle cx="19" cy="11" r="1.6" fill="var(--color-ink)" stroke="none" /></g>,
  <g key="boot"><path d="M9 3h14v18l11 5q4 3 3 9H9z" fill="#a8683f" /><path d="M7 35h31v3H7z" fill="#5a3a2c" /><path d="M9 8h14" /></g>,
  <g key="fish"><path d="M3 20q14-16 27 0l8-7v14l-8-7q-13 16-27 0z" fill="#53c4b4" /><circle cx="11" cy="18" r="1.8" fill="var(--color-ink)" stroke="none" /></g>,
  <g key="spoon"><path d="M20 3q8 0 8 9t-6 10l1 16h-6l1-16q-6-1-6-10t8-9z" fill="#c3cbe0" /></g>,
]
const Burp = ({ what }: { what: number }) => <svg aria-hidden viewBox="0 0 40 40" className="burp absolute top-[42%] left-[42%] w-[17%]" fill="none" stroke="var(--color-ink)" strokeWidth="1.8" strokeLinejoin="round">{LITTER[what % LITTER.length]}</svg>
/**
 * The bridge, six jars on the counter that it stands on, and what comes out of them under it: a door, or something that would like to be one. How they mix is in
 * lib/doors.ts, and the jars in Counter.tsx. On the front of the counter stands every color, in the order one makes them.
 */
export default function Mixer({ children }: { children: ReactNode }) {
  const [inIt, setInIt] = useState<Drop[]>(['blue'])
  /** White and black, which nobody can mix. */
  const [found, setFound] = useState<Door | null>(null)
  const door = found ?? mixed(inIt)
  /** Until somebody touches it, everything is where it belongs, and nothing slides in. */
  const [fresh, setFresh] = useState(true)
  const put = (of: Drop[]) => { setFresh(false); setFound(null); setInIt(of) }
  const find = (d: Door | null) => { setFresh(false); setFound(d) }
  const oops = door.name === 'Mud'
  /** What runs in the bridge. */
  const lit = useMemo((): Drop[] => (found ? [] : inIt), [found, inIt])
  /** The same, once it has run along the gutter to where the bridge begins. What is shut off is gone at once. */
  const [ran, setRan] = useState<Drop[]>(lit)
  useEffect(() => { const t = setTimeout(() => setRan(lit), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 480); return () => clearTimeout(t) }, [lit])
  const stage = useRef<HTMLDivElement>(null)
  /** Where the bridge stands, as Bridge.tsx has it. In a narrow picture it begins with its near end, and doesn't land. */
  const [foot, setFoot] = useState<Foot | null>(null)
  useEffect(() => {
    const it = stage.current!
    const seen = new ResizeObserver(([e]) => {
      const high = (name: string) => it.parentElement?.querySelector<HTMLElement>(`.counter > .${name}`)?.offsetHeight ?? 0
      if (!it.isConnected || !high('plank')) return
      const { width: wide, height: h } = e!.contentRect
      const [tall, at] = [wide / h < 1.5, h * 0.012]
      const r = wide * (tall ? 1.15 : 0.5) - at
      setFoot({ wide, at, band: (r * (tall ? 0.15 : 0.055)) / BRIDGE.length, lands: tall ? undefined : [wide - at - r * (wide < 700 ? 0.2 : 0.3), wide - at], plank: high('plank'), gutter: high('gutter'), large: matchMedia('(width >= 64rem)').matches })
    })
    seen.observe(it)
    return () => seen.disconnect()
  }, [])
  const sum = found || inIt.length < 2 || inIt.length === BRIDGE.length ? '' : BRIDGE.filter((d) => inIt.includes(d)).join(' + ')
  return (
    <>
      <div data-fresh={fresh || undefined} className="relative mx-auto flex max-w-[1900px] flex-col lg:h-[clamp(600px,100svh,1000px)]">
        <h1 className="pad relative z-1 pt-[186px] text-center text-[clamp(38px,min(10.6*var(--vw),7.6svh),64px)] leading-[0.92] lg:absolute lg:top-[clamp(134px,16svh,164px)] lg:left-0 lg:pt-0 lg:text-left lg:text-[clamp(38px,min(3.9*var(--vw),7.4svh),76px)]">The color <br className="max-lg:hidden" />is the rule</h1>
        <div ref={stage} className="relative h-[clamp(230px,72*var(--vw),420px)] max-lg:mt-3 lg:mt-[118px] lg:h-auto lg:min-h-0 lg:flex-1">
          <Bridge of={ran} gold={door.id === 'gold'} mud={oops} chalk={door.id === 'chalk'} />
          <div className="absolute bottom-[25%] left-1/2 w-[min(33%,200px)] max-sm:left-[64%] -translate-x-1/2 sm:max-lg:w-[170px] lg:bottom-[calc(var(--jars)*0.787+3svh)] lg:left-[32%] lg:w-[min(21%,29svh)]">
            {door === NONE ? <Missing /> : door.spills ? <Loose key={door.name} door={door} /> : <Doorway key={door.name} door={door} className="enter aspect-square!" />}
            {oops && <Burp key={inIt.join()} what={inIt.length * 7 + inIt.reduce((n, d) => n + BRIDGE.indexOf(d), 0)} />}
          </div>
          <p key={door.name} aria-hidden className="enter loud inked absolute inset-x-0 top-[20%] sm:top-[26%] text-center max-sm:left-[28%] text-[clamp(24px,7*var(--vw),42px)] leading-none lg:hidden" style={{ color: door.tone }}>{door.name}</p>
          <Says door={door} sum={sum} className="absolute top-[17%] bottom-[calc(var(--jars)*0.787+2.2svh)] left-[45%] flex w-[33%] flex-col justify-end max-lg:hidden" />
        </div>
        <Counter on={lit} foot={foot} found={found && (found.id === 'chalk' ? 'chalk' : 'black')} find={(id) => find(found?.id === id ? null : COLORS.find((c) => c.id === id)!)} turn={(d) => put(found ? [d] : inIt.includes(d) ? inIt.filter((o) => o !== d) : [...inIt, d])}>
          <div className="order pad pt-1.5 pb-3">
            <p className="font-hand text-[17px] leading-none font-bold whitespace-nowrap text-[#c9cde6] mb-2 text-center lg:text-[19px]">In the order you make them</p>
            <ol className="grid grid-cols-7 gap-1.5 lg:gap-2">
              {COLORS.map((c, i) => (
                <li key={c.id}>
                  <button type="button" aria-label={c.name} aria-pressed={c === door} onClick={() => (c.of.length ? put(c.of) : find(c))} className={`flex h-11 w-full items-stretch border-3 font-loud text-[16px] whitespace-nowrap lg:text-[clamp(15px,1.35*var(--vw),23px)] font-extrabold uppercase italic transition-transform hover:-translate-y-0.5 ${c === door ? 'border-pale' : 'border-ink'}`} style={c === door ? { background: c.fluid[2], color: c.id === 'black' ? '#fff' : '#14121f' } : { background: c.fluid[c.id === 'gold' ? 1 : 0], color: c.id === 'black' ? '#c9c2ee' : c.id === 'chalk' ? '#fff' : `color-mix(in srgb, ${c.fluid[3]} 60%, #fff)` }}><span className="grid place-items-center max-lg:w-full lg:aspect-square lg:h-full lg:shrink-0 lg:bg-ink lg:text-pale lg:not-italic">{i + 1}</span><span className="grid min-w-0 flex-1 place-items-center px-1 max-lg:hidden">{c.name}</span></button>
                </li>
              ))}
            </ol>
          </div>
        </Counter>
      </div>
      <div data-fresh={fresh || undefined} className="relative border-t-4 border-ink bg-night pt-[clamp(24px,4*var(--vw),72px)] pb-[calc(5*var(--vw)+36px)]">
        <Says door={door} sum={sum} className="pad mb-6 min-h-[17em] sm:min-h-[11em] lg:hidden" />
        <div className="pad">{children}</div>
      </div>
    </>
  )
}
/** How many of them come at once. The rest come by themselves. */
const MANY: Record<string, number> = { Vermilion: 2, Teal: 3, Indigo: 3, Magenta: 2 }
/** What is left of one, for as long as it takes to say it. */
const Pop = ({ tone }: { tone: string }) => (
  <svg viewBox="0 0 200 200" aria-hidden className="pop block w-full overflow-visible" fill={tone} stroke="var(--color-ink)" strokeWidth="4" strokeLinejoin="round">
    {Array.from({ length: 9 }, (_, i) => <g key={i} transform={`rotate(${i * 40 + (i % 2) * 9} 100 100)`}><path d={i % 2 ? 'M94 52Q100 14 106 52Q100 62 94 52Z' : 'M91 50Q100 -8 109 50Q100 64 91 50Z'} /><circle cx="100" cy={i % 2 ? 0 : -24} r={i % 2 ? 5 : 7} /></g>)}
  </svg>
)
/** A door out of a color that isn’t a true one. It opens, does its thing until it pops, and tries again: what each of them does is in globals.css, by its name. */
function Loose({ door }: { door: Door }) {
  const [turn, setTurn] = useState(0)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const pops = setTimeout(() => setGone(true), door.name.startsWith('Fake') ? 4600 : 5600)
    const again = setTimeout(() => { setGone(false); setTurn((n) => n + 1) }, door.name.startsWith('Fake') ? 5900 : 6900)
    return () => { clearTimeout(pops); clearTimeout(again) }
  }, [door.name, turn])
  return (
    <div key={turn} aria-hidden className={`enter loose loose-${door.name.toLowerCase().replace(/^fake .*/, 'fake')} relative aspect-square`}>
      {Array.from({ length: MANY[door.name] ?? 1 }, (_, n) => <div key={n} className="one" style={{ '--n': n } as CSSProperties}>{gone ? <Pop tone={door.tone} /> : <Doorway door={door} className="aspect-square!" />}</div>)}
    </div>
  )
}
/** Where a door would be. */
const Missing = () => (
  <svg viewBox="0 0 200 200" aria-hidden className="enter block w-full">
    <path d="M100 31c33-3 62 24 62 66s-24 74-60 73-64-29-64-72 28-64 62-67z" fill="#0d0a1c" fillOpacity="0.55" stroke="var(--color-dim)" strokeOpacity="0.75" strokeWidth="3.5" strokeDasharray="13 10" strokeLinecap="round" />
  </svg>
)
/** Its name, its rule, and what is to be said about it. */
const Says = ({ door, className, sum }: { door: Door; className: string; /** What has gone in, if that was more than one. */ sum?: string }) => (
  <div key={door.name + sum} className={`enter ${className}`} aria-live="polite">
    <p className={`loud inked mb-1 text-[clamp(20px,min(1.7*var(--vw),3.2svh),34px)] leading-none ${sum ? '' : 'lg:hidden'}`}>{sum ? <>{sum} <span className="text-dim">make</span></> : '\u00a0'}</p><h2 className={`inked leading-[0.9] ${door.name.length > 7 ? 'text-[clamp(40px,min(4.3*var(--vw),8svh),88px)]' : 'text-[clamp(48px,min(6.6*var(--vw),10.5svh),130px)]'}`} style={{ color: door.tone }}>{door.name}</h2><p className="loud mt-1.5 text-[clamp(22px,min(2.1*var(--vw),3.8svh),42px)]">{door.rule} <span className="text-[#c9c6e6]">/ {door.verb}</span>{door.soon && <span className="ml-3 inline-block border-2 border-ink bg-gold px-2 py-1 align-middle text-[16px] leading-none text-ink">Being written</span>}</p>
    <p className="mt-1.5 max-w-[34em] font-medium lg:text-[clamp(15.5px,min(1.25*var(--vw),2.25svh),22px)] lg:leading-[1.42]">{door.words}</p>
  </div>
)
