'use client'

import { useRef } from 'react'
import Film from './Film'
import { Spoil, useAllSpoiled } from './spoil'
import { useTurns } from './useTurns'

type Seen = { id: string; film: boolean; far: string; title: string; words: string }
/** real: what is different about it once it is spoiled. at: from when on one knows that anyway. */
export type Step = Seen & { real?: Partial<Seen> & { at: string } }
const EACH = 7000
const ARROW = 'loud size-14 border-3 border-ink bg-pale text-[30px] text-ink hover:bg-goo'
/** From the lawn to the end of everything, one slide after the other. It goes on by itself until somebody takes over, and scrolling has nothing to do with it. */
export default function Climb({ steps: all }: { steps: Step[] }) {
  const told = useAllSpoiled(all.map((s) => `climb-${s.id}`))
  const steps = all.map((s, i): Seen => (told[i] ? { ...s, ...s.real } : s))
  const root = useRef<HTMLElement>(null)
  const { at, by, runs, setBy, setHeld, goTo } = useTurns(root, steps.length, EACH)
  const from = useRef<number | null>(null)
  const now = steps[at]!
  const lid = all[at]!
  return (
    <section
      ref={root} aria-roledescription="carousel" aria-label="How far it goes" className="relative h-svh max-h-[1300px] min-h-[620px] touch-pan-y overflow-hidden bg-ink"
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') goTo(at + 1); else if (e.key === 'ArrowLeft') goTo(at - 1) }}
      onPointerDown={(e) => { from.current = e.pointerType === 'mouse' ? null : e.clientX }}
      onPointerUp={(e) => { const by = from.current === null ? 0 : e.clientX - from.current; from.current = null; if (Math.abs(by) > 50) goTo(at - Math.sign(by)) }}
    >
      {steps.map((s, i) => (
        <div key={all[i]!.id} className="cut absolute inset-0" data-in={i <= at} aria-hidden={i !== at}>
          {/* the next one is there before it is needed, and those far away are not */}
          {Math.abs(i - at) < 2 && <Film key={s.id} name={s.id} on={s.film} className="absolute inset-0" />}
        </div>
      ))}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/85 via-ink/10 via-45% to-transparent" />
      <div className="pad absolute inset-x-0 bottom-[max(56px,14svh)]">
        <div key={`${at} ${told[at]}`} className="enter" aria-live={by ? 'off' : 'polite'}>
          <p className="loud inked text-[clamp(26px,3*var(--vw),60px)] text-goo">{now.far}</p>
          <h2 className="h-huge inked mt-1 max-w-[9em]">{now.title}</h2>
          <p className="mt-5 max-w-[30em] text-[1.12em]">{now.words}</p>
        </div>
        {/* where the button is there is room for it on every slide, so that nothing below it moves */}
        <div className="mt-5 min-h-12" onClick={() => setBy(false)}>{lid.real && <Spoil key={lid.id} id={`climb-${lid.id}`} at={lid.real.at} about={lid.title} />}</div>
        <div className="mt-6 flex items-end gap-2">
          <button type="button" onClick={() => goTo(at - 1)} aria-label="The one before" className={ARROW}>‹</button>
          <button type="button" onClick={() => goTo(at + 1)} aria-label="The next one" className={ARROW}>›</button>
          <button type="button" onClick={() => setBy(!by)} aria-label={by ? 'Stop going on by itself' : 'Go on by itself'} className={`${ARROW} grid place-items-center`}>
            <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-current">{by ? <path d="M3 2h5v16H3zM12 2h5v16h-5z" /> : <path d="M4 1l14 9-14 9z" />}</svg>
          </button>
          <ol className="ml-4 flex flex-1 items-end gap-1.5">
            {steps.map((s, i) => (
              <li key={s.id} className="min-w-0 flex-1">
                <button type="button" onClick={() => goTo(i)} aria-current={i === at} aria-label={`${s.far}: ${s.title}`} className={`loud block w-full text-left text-[clamp(14px,1.15*var(--vw),22px)] transition-colors hover:text-goo ${i === at ? 'text-goo' : 'text-pale/75'}`}>
                  <span className="block truncate pr-2 pb-2 max-lg:hidden">{s.far}</span>
                  <span className="block h-3 -skew-x-20 overflow-hidden border-2 border-ink bg-pale/35">{i <= at && <i key={`${at} ${by}`} className={`block h-full origin-left bg-goo ${i === at && by ? 'fills' : ''}`} style={{ animationDuration: `${EACH}ms`, animationPlayState: runs ? 'running' : 'paused' }} />}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
