'use client'

import { type ReactNode, useState, useSyncExternalStore } from 'react'

/**
 * What the site gives away, and when: nothing, until somebody presses a button. Every page is made on the server with its safe words, which stand by themselves, and
 * whoever reads it without a script stays with those. Spoil is the button. Says and Either are what it changes, wherever they stand, by the same id. AllSpoilers is
 * for all of them at once. What somebody has opened is kept in their browser.
 */
type Told = { /** Whether everything is told, except for what is in but. Else nothing is, except for that. */ all: boolean; but: string[] }
const NOTHING: Told = { all: false, but: [] }
const KEPT = 'spoilers'
let told: Told | undefined
/** Somebody has pressed one of them. What was open from the start just stands there, and doesn't slide in. */
let pressed = false
const ears = new Set<() => void>()
function kept(): Told {
  if (told) return told
  try {
    const it = JSON.parse(localStorage.getItem(KEPT) ?? 'null') as Partial<Told> | null
    told = it && Array.isArray(it.but) ? { all: it.all === true, but: it.but.filter((b) => typeof b === 'string') } : NOTHING
  } catch { told = NOTHING }
  return told
}
function keep(now: Told) {
  [told, pressed] = [now, true]
  try { localStorage.setItem(KEPT, JSON.stringify(now)) } catch { /* then only for this visit */ }
  for (const f of ears) f()
}
const hear = (f: () => void) => { ears.add(f); return () => { ears.delete(f) } }
const useTold = () => useSyncExternalStore(hear, kept, () => NOTHING)
const isTold = ({ all, but }: Told, id: string) => all !== but.includes(id)
export const useSpoiled = (id: string) => isTold(useTold(), id)
/** Of several, whether each is told. */
export const useAllSpoiled = (ids: string[]) => { const now = useTold(); return ids.map((id) => isTold(now, id)) }
const flip = (id: string) => { const { all, but } = kept(); keep({ all, but: but.includes(id) ? but.filter((b) => b !== id) : [...but, id] }) }
/** Makes sure of it, for whoever has asked for it in another way. */
export const tell = (id: string) => { if (!isTold(kept(), id)) flip(id) }

/** An eye, shut or open. */
const Eye = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 32 24" aria-hidden className="h-[1.05em] w-[1.4em] shrink-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    {open ? <><path d="M2 12Q16 -4 30 12Q16 28 2 12Z" /><circle cx="16" cy="12" r="4" fill="currentColor" /></> : <path d="M2 8Q16 21 30 8M7 14l-3 4M16 16v5M25 14l3 4" />}
  </svg>
)
/** One label on top of the other, so that the button is as wide as the widest and never moves. */
const Labels = ({ on, all }: { on: number; all: ReactNode[] }) => <span className="grid">{all.map((l, i) => <span key={i} aria-hidden={i !== on || undefined} className={`flex items-center gap-2 [grid-area:1/1] ${i === on ? '' : 'invisible'}`}>{l}</span>)}</span>

/** The button. at: how far into the game one has to be to know it anyway. about: what it is about, for whoever can't see what stands next to it. */
export function Spoil({ id, at, about, className = '' }: { id: string; at: string; about: string; className?: string }) {
  const open = useSpoiled(id)
  const [said, setSaid] = useState('')
  return (
    <span className={`pointer-events-auto block w-fit ${className}`}>
      <button
        type="button" data-spoil={id} onClick={() => { flip(id); setSaid(open ? `Hidden again: ${about}.` : `Told: ${about}.`) }}
        aria-label={open ? `Put it back: ${about}` : `Spoil it, ${at}: ${about}`}
        className={`loud flex min-h-11 -skew-x-6 items-center border-3 border-ink px-3.5 py-1.5 text-left text-[clamp(18px,1.25*var(--vw),23px)] text-ink shadow-block active:translate-1 active:shadow-none ${open ? 'bg-gold hover:bg-pale' : 'bg-pale hover:bg-gold'}`}
      >
        <Labels on={+open} all={[
          <><Eye open={false} /><span>Spoil it <small className="ml-1 font-sans text-[0.68em] font-bold whitespace-nowrap normal-case not-italic">{at}</small></span></>,
          <><Eye open /><span>Put it back</span></>,
        ]} />
      </button>
      <span role="status" className="sr-only">{said}</span>
    </span>
  )
}

/** Letters about as wide as those of the text, and nothing that one could read: they hold the room for what isn’t told yet, so that nothing moves once it is. */
const room = (text: string) => text.replace(/[^\s.,:;!?’“”-]/gu, (c) => (/[mwMW]/.test(c) ? 'm' : /[ijlftr1I]/.test(c) ? 't' : /[A-Z]/.test(c) ? 'N' : 'n'))
/** Only the room for a text, and nothing in it. */
export const Room = ({ of, className = '' }: { of: string; className?: string }) => <p className={`room ${className}`} data-room={room(of)} />
/** A text that says something else once it is spoiled. It is as high as the longer of the two at any time. */
export function Says({ id, safe, real, as: As = 'p', className = '' }: { id: string; safe: string; real: string; as?: 'p' | 'h1' | 'h2' | 'h3' | 'span' | 'dt' | 'dd'; className?: string }) {
  const open = useSpoiled(id)
  return <As className={`room ${className}`} data-room={room(real)} data-was={room(safe)}><span key={+open} className={pressed ? 'swaps' : undefined}>{open ? real : safe}</span></As>
}
/** The same for anything else, which has to have a place of its own. */
export function Either({ id, safe = null, real }: { id: string; safe?: ReactNode; real: ReactNode }) { return useSpoiled(id) ? real : safe }

/** All of them at once. It hides as soon as there is something to hide, and tells when nothing is told. */
export function AllSpoilers({ className = '', brief = false }: { className?: string; /** Only the eye, where there is no room for more. */ brief?: boolean }) {
  const { all, but } = useTold()
  const is = all && !but.length ? 2 : all || but.length ? 1 : 0
  const [said, setSaid] = useState('')
  return (
    <span className={className}>
      <button type="button" onClick={() => { keep({ all: !is, but: [] }); setSaid(is ? 'Everything is hidden again.' : 'Everything is told now, on every page.') }}
        aria-label={is ? 'Spoilers are shown. Hide all of them' : 'Spoilers are off. Show all of them'} title={is ? 'Hide all spoilers' : 'Show all spoilers'}
        className={`loud flex min-h-11 items-center gap-2 text-[19px] tracking-wide whitespace-nowrap hover:text-goo ${is ? 'text-gold' : ''}`}>
        <Eye open={is > 0} /><span className={brief ? 'max-[1379px]:sr-only' : ''}><Labels on={is} all={['Spoilers off', 'Some spoilers', 'Spoilers on']} /></span>
      </button>
      <span role="status" className="sr-only">{said}</span>
    </span>
  )
}
