'use client'

import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { isGap, numbers, picture, type Sheet } from './format'
import Page, { Blank } from './Page'
import { type Noise, startNoise } from './noise'

/** Whether there is room for an open book. On a phone one page lies on the other. */
const ROOM = '(width >= 48rem)'
const roomy = (f: () => void) => { const m = matchMedia(ROOM); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }
/** Paper under the left and the right page: the more has been read, the more lies on the left. */
const paper = (left: number, right: number) => ['0 0 0 2px var(--comic-ink)', ...[[left, -1], [right, 1]].flatMap(([many, side]) => Array.from({ length: many! }, (_, i) => [`${side! * (3 + i * 4)}px ${2 + i * 2.6}px 0 ${i % 2 ? '#e6d8b4' : '#d8c79f'}`, `${side! * (4.5 + i * 4)}px ${3.5 + i * 2.6}px 0 var(--comic-ink)`]).flat()), '0 26px 0 rgb(4 3 12 / 0.45)'].join(',')
/**
 * A comic that is turned like a book: the cover lies there closed, goes over at its spine, and from then on two pages lie open. By its arrows, the arrow keys, a swipe, a click on it, or a controller. Nothing turns by itself, and
 * scrolling only ever scrolls. end: what stands on the last page. link: whether the address says which page is open, so that one can be sent to
 * somebody. pad: whether it listens to a controller itself; a host whose menus do that already says no, and its buttons are pressed like any other.
 */
export default function Comic({ name, leaves, end, pics = '/film/', link = false, pad = true }: { name: string; leaves: Sheet[]; end: ReactNode; /** Where the pictures are. */ pics?: string; link?: boolean; pad?: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const noise = useRef<Noise | null>(null)
  const [{ at, way, was }, setAt] = useState<{ at: number; way?: 'next' | 'back'; /** The page that is still being turned. */ was?: number }>({ at: 0 })
  const [loud, setLoud] = useState(false)
  const last = leaves.length
  /** The cover has no number. */
  const first = leaves[0]
  const cover = first && !isGap(first) && first.cover ? 1 : 0
  const { first: starts, all } = numbers(leaves)
  const here = leaves[at]
  const wide = useSyncExternalStore(roomy, () => matchMedia(ROOM).matches, () => true)
  const go = useCallback((by: 1 | -1) => setAt((o) => { const to = Math.min(last, Math.max(0, o.at + by)); return to === o.at ? o : { at: to, way: by > 0 ? 'next' : 'back', was: o.at } }), [last])

  // somebody was sent a link to one of its pages
  useEffect(() => {
    if (!link) return
    const open = () => { const no = Number(/^#page-(\d+)$/.exec(location.hash)?.[1]); const to = starts.findLastIndex((s, i) => i >= cover && s <= no); if (no > 0 && to >= 0) setAt((o) => (o.at === to ? o : { at: to })) }
    open()
    addEventListener('hashchange', open)
    return () => removeEventListener('hashchange', open)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the numbers change with the pages only
  }, [last, cover, link])
  useEffect(() => { if (was === undefined) return; const t = setTimeout(() => setAt(({ at, way }) => ({ at, way })), 760); return () => clearTimeout(t) }, [at, was])
  const turned = useRef(0)
  useEffect(() => {
    if (turned.current === at) return
    turned.current = at
    if (link) history.replaceState(history.state, '', at ? `#page-${starts[at] ?? all}` : location.pathname)
    noise.current?.turn()
    // the button that got one here can't be pressed any more, and whoever plays without a mouse would be nowhere
    const keys = [...root.current!.querySelectorAll<HTMLButtonElement>('.comic-keys button')]
    if (keys.some((k) => k.disabled && k === document.activeElement)) (at === last ? root.current!.querySelector<HTMLElement>('[data-is=now] :is(a, button)') ?? keys[0] : keys[1])?.focus({ preventScroll: true })
    // on a phone a page can be taller than the screen, and one begins to read at its top
    if (root.current!.getBoundingClientRect().top < 0) root.current!.scrollIntoView()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- as above
  }, [at, cover, link, last])
  useEffect(() => { noise.current?.at(loud && !isGap(leaves[at]) ? leaves[at]?.sound ?? null : null) }, [loud, at, leaves])
  useEffect(() => () => { noise.current?.close(); noise.current = null }, [])
  useEffect(() => { const quiet = () => { if (document.hidden) setLoud(false) }; document.addEventListener('visibilitychange', quiet); return () => document.removeEventListener('visibilitychange', quiet) }, [])

  useEffect(() => {
    let seen = false
    const o = new IntersectionObserver(([e]) => { seen = e!.isIntersecting }, { threshold: 0.35 })
    o.observe(root.current!)
    const key = (e: KeyboardEvent) => {
      if (!seen || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as Element).closest?.('input, textarea, select')) return
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1)
    }
    // a controller is only asked while there is one
    let [frame, held] = [0, true]
    const ask = () => {
      const pads = navigator.getGamepads().filter((p) => p !== null)
      if (!pads.length) return void (frame = 0)
      const on = (...n: number[]) => pads.some((p) => n.some((i) => p.buttons[i]?.pressed))
      const [next, back] = [on(0, 5, 15) || pads.some((p) => p.axes[0]! > 0.7), on(1, 4, 14) || pads.some((p) => p.axes[0]! < -0.7)]
      if (seen && !held && next !== back) go(next ? 1 : -1)
      held = next || back
      frame = requestAnimationFrame(ask)
    }
    const plugged = () => { if (!frame) frame = requestAnimationFrame(ask) }
    addEventListener('keydown', key)
    if (pad) addEventListener('gamepadconnected', plugged)
    return () => { o.disconnect(); removeEventListener('keydown', key); removeEventListener('gamepadconnected', plugged); cancelAnimationFrame(frame) }
  }, [go, pad])

  const from = useRef<[number, number] | null>(null)
  const coming = leaves[at + 1]
  const page = (n: number, still = false) => { const l = leaves[n]; return isGap(l) ? <Blank first={starts[n]!} {...l} /> : l ? <Page leaf={l} first={n === 0} still={still} no={l.cover ? undefined : starts[n]} pics={pics} /> : <div className="comic-page comic-back" style={{ '--tall': 125 } as CSSProperties}><div>{end}</div></div> }
  /** Closed it is one page: the cover on the right of the spine, the back on the left. */
  const side = (n: number) => (n === last ? 'left' : n < cover ? 'right' : 'both')
  const lies = (n: number, still = false) => <div className="comic-lying" data-side={side(n)} style={{ '--paper': paper(n < cover ? 0 : n === last ? 4 : Math.min(3, Math.ceil((n / last) * 3)), n === last ? 0 : n < cover ? 4 : Math.min(3, Math.ceil(((last - n) / last) * 3))) } as CSSProperties}>{page(n, still)}</div>
  const over = was !== undefined
  const [low, high] = [Math.min(at, was ?? at), Math.max(at, was ?? at)]
  return (
    <div ref={root} role="group" aria-roledescription="comic" aria-label={name} className="comic">
      <div
        className="comic-issue" data-turn={over ? way : undefined} data-lies={side(at)}
        onClick={(e) => { if ((e.target as Element).closest('a, button')) return; const r = e.currentTarget.getBoundingClientRect(); go(at >= cover && e.clientX - r.left < r.width * (wide ? 0.5 : 0.25) ? -1 : 1) }}
        onTouchStart={(e) => { const t = e.touches[0]!; from.current = e.touches.length === 1 ? [t.clientX, t.clientY] : null }}
        onTouchEnd={(e) => { const [t, f] = [e.changedTouches[0]!, from.current]; from.current = null; if (!f) return; const [x, y] = [t.clientX - f[0], t.clientY - f[1]]; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4) { e.preventDefault(); go(x < 0 ? 1 : -1) } }}
      >
        <div className="comic-book">
          <div key={at} className="comic-turns" data-is="now">{lies(at)}</div>
          {over && !wide && <div key={`was-${was}`} className="comic-turns" data-is="was" aria-hidden inert>{lies(was, true)}</div>}
          {/* the half that stays where it is until the sheet has come down on it, and the sheet itself, with a page on each side */}
          {over && wide && <>
            <div key={`stays-${was}`} className="comic-turns" data-half={way === 'next' ? 'left' : 'right'} aria-hidden inert>{lies(was, true)}</div>
            <div key={`sheet-${low}`} className="comic-turns comic-flap" aria-hidden inert>
              <div data-half="right">{lies(low, true)}</div>
              <div data-half="left">{lies(high, true)}</div>
            </div>
          </>}
        </div>
      </div>
      {/* the pictures of the next page, so that it is there when somebody turns to it */}
      <div hidden>{[...new Set(isGap(coming) ? [] : coming?.panels.flatMap((p) => (p.pic ? [p.pic, ...(p.out ? [`${p.pic}-out`] : [])] : [])))].map((pic) => <img key={pic} src={picture(pics, pic)} alt="" loading={way ? 'eager' : 'lazy'} />)}</div>
      <div className="comic-keys">
        <button type="button" onClick={() => go(-1)} disabled={at === 0} aria-label="Page before">←</button>
        <button type="button" data-go={at === 0 || undefined} onClick={() => go(1)} disabled={at === last}>{at === 0 ? 'Read →' : <span aria-label="Next page">→</span>}</button>
        <p aria-live="polite">{at === last ? 'The end, for now' : at < cover ? <><span className="comic-wide">A comic of </span>{all} pages</> : <><span className="comic-wide">Pages </span>{starts[at]}–{starts[at]! + (isGap(here) ? here.gap : 2) - 1} of {all}</>}</p>
        <button type="button" onClick={() => { noise.current ??= startNoise(); setLoud(!loud) }}>{loud ? 'Turn sound off' : 'Turn sound on'}</button>
      </div>
    </div>
  )
}
