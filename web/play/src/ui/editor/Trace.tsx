/** Drawing a home after a picture of it: a floor plan or a view from above lies under the walls of a floor. */
import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import { feet } from '@/rules/home/building'
import type { Floor, Point } from '@/rules/home/plan'
import { along, cornersOf, laid, LEAST, MOST, moved, scaled, SHORT, sized, straightened, type Trace, turned } from '@/rules/home/tracing'
import type { Tool } from '@/game/build/builder'
import type { Drafting } from '@/game/build/drafting'
import { Length } from '@/ui/Fields'
import { Info } from '@/ui/Info'
import { useMe } from '@/state/me'
import { type Line, tracer, type Tracer } from '@/game/build/tracer'
import { dropTracing, keepPicture, keepPlace, type Laid, readPicture, tracingOf, type Under } from '@/state/tracings'

type Known = Laid & { line: Line | null; past: Trace[] }
type Props = { stage: Drafting; home: string; floor: Floor; /** How high that floor is. */ high: number; /** The middle of what stands there. */ mid: Point; tool: Tool; take: (t: Tool) => void; /** Whether the floor is in sight, and not the roof. */ open: boolean }

/** A line to begin with, across the middle half of a picture. */
const across = (t: Trace): Line => {
  const [a, b, c, d] = cornersOf(t)
  const on = (k: number): Point => [0, 1].map((i) => ((a[i] + d[i]) / 2) * (1 - k) + ((b[i] + c[i]) / 2) * k) as Point
  return [on(0.25), on(0.75)]
}
const longOf = (l: Line | null) => (l ? Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) : 0)

export function useTracing({ stage, home, floor, high, mid, tool, take, open }: Props) {
  const who = useMe()?.id
  const [known, setKnown] = useState<Known | null>(null)
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState(false)
  const how = tool.do === 'trace' && known && !known.hidden ? tool.how : null
  const own = useRef<Tracer | null>(null)
  const now = useRef({ known, high, how, open })
  now.current = { known, high, how, open }
  const at = useRef<Under | null>(null)
  /** Writes down where it lies, once nothing moves any more. */
  const later = useRef<number | undefined>(undefined)
  const owed = useRef<(() => void) | null>(null)
  const settle = () => { clearTimeout(later.current); owed.current?.(); owed.current = null }

  const change = (next: Known) => {
    setKnown((now.current.known = next))
    const under = at.current
    if (!under) return
    owed.current = () => void keepPlace(under, { trace: next.trace, hidden: next.hidden }).catch(() => {})
    clearTimeout(later.current)
    later.current = window.setTimeout(settle, 400)
  }
  /** Another place for it, which can be taken back. The line stays on what it was laid along. */
  const lay = (to: Trace) => {
    const k = now.current.known
    if (!k || JSON.stringify(to) === JSON.stringify(k.trace)) return
    change({ ...k, trace: to, line: k.line && (k.line.map((p) => along(k.trace, to, p)) as Line), past: [...k.past.slice(-49), k.trace] })
  }
  const doing = useRef(lay)
  doing.current = lay

  useEffect(() => {
    const t = (own.current = tracer(stage.bench, {
      trace: () => { const { known: k, open: o } = now.current; return k && !k.hidden && o ? k.trace : null },
      high: () => now.current.high, how: () => now.current.how, line: () => now.current.known?.line ?? null, long: () => feet(longOf(now.current.known?.line ?? null)),
      put: (to) => doing.current(to), draw: (line) => { const k = now.current.known; if (k) setKnown((now.current.known = { ...k, line })) },
    }))
    return () => { t.stop(); own.current = null }
  }, [stage])
  // every floor has one of its own
  useEffect(() => {
    if (!who) return
    let over = false
    const under = (at.current = { who, home, floor })
    setKnown((now.current.known = null))
    setWrong('')
    void tracingOf(under).then(async (found) => {
      if (!found || over) return
      const map = await createImageBitmap(found.picture)
      if (over || !own.current) return map.close()
      setKnown((now.current.known = { trace: found.trace, hidden: found.hidden, line: null, past: [] }))
      own.current.show(map)
    }).catch(() => {})
    return () => { over = true; settle(); own.current?.show(null) }
  }, [who, home, floor])
  useEffect(() => { if (how === 'measure' && known && !known.line) setKnown({ ...known, line: across(known.trace) }) }, [how, known])
  useEffect(() => own.current?.changed(), [known, high, how, open])
  // half a foot with an arrow, an inch with Shift, as with everything else
  useEffect(() => {
    if (how !== 'move') return
    const key = (e: KeyboardEvent) => {
      const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Point>)[e.key]
      if (!by || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) || !now.current.known) return
      e.preventDefault()
      const n = e.shiftKey ? 1 / 12 : 0.5
      doing.current(moved(now.current.known.trace, [by[0] * n, by[1] * n]))
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [how])

  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    const under = at.current
    if (!file || !under) return
    setWrong('')
    setBusy(true)
    try {
      const { picture, size } = await readPicture(file)
      const map = await createImageBitmap(picture)
      if (at.current !== under || !own.current) return map.close()
      settle()
      const next = { trace: laid(floor, size, mid), hidden: false }
      setKnown((now.current.known = { ...next, line: across(next.trace), past: [] }))
      own.current.show(map)
      requestAnimationFrame(() => own.current?.face()) // the roof is out of the way by then
      take({ do: 'trace', how: 'measure' })
      await keepPicture(under, picture, next).catch(() => setWrong('This browser can’t keep the picture. It is gone once you leave the Editor'))
    } catch (e) {
      setWrong((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const drop = () => {
    clearTimeout(later.current)
    owed.current = null
    if (at.current) void dropTracing(at.current).catch(() => {})
    setKnown((now.current.known = null))
    own.current?.show(null)
    if (tool.do === 'trace') take({ do: 'hand' })
  }
  const back = () => {
    const k = now.current.known
    const to = k?.past.at(-1)
    if (k && to) change({ ...k, trace: to, line: k.line && (k.line.map((p) => along(k.trace, to, p)) as Line), past: k.past.slice(0, -1) })
  }
  return { known, how, wrong, busy, choose, drop, back, change, lay, take }
}
export type Tracing = ReturnType<typeof useTracing>

function Pick({ t, say }: { t: Tracing; say: string }) {
  const file = useRef<HTMLInputElement>(null)
  return <><button disabled={t.busy} onClick={() => file.current?.click()}>{t.busy ? 'Reading it…' : say}</button><input ref={file} type="file" accept="image/*" hidden onChange={(e) => void t.choose(e)} /></>
}

/** Among the tools: puts a picture there, or takes it up again. */
export function TraceTools({ t }: { t: Tracing }) {
  const { known, how, take, change } = t
  return (
    <>
      <h2>Trace a floor plan <Info about="tracing">
        <p>Put a floor plan or a view from above under the walls, and draw after it. First lay the line along something whose length you know, like an outside wall, and type how long that is. Then move the picture to where it belongs.</p>
        <p>Every floor has a picture of its own. It is no part of the home. It stays in this browser and is never sent anywhere, so nobody else sees it, and it isn’t on your other computers. Signing out deletes it.</p>
      </Info></h2>
      {known ? <div className="tools">
        <button aria-pressed={how === 'move'} onClick={() => { if (known.hidden) change({ ...known, hidden: false }); take(how === 'move' ? { do: 'hand' } : { do: 'trace', how: 'move' }) }}>Move the picture</button>
        <button aria-pressed={how === 'measure'} onClick={() => { if (known.hidden) change({ ...known, hidden: false }); take(how === 'measure' ? { do: 'hand' } : { do: 'trace', how: 'measure' }) }}>Set its size</button>
        <button aria-pressed={known.hidden} onClick={() => { change({ ...known, hidden: !known.hidden }); if (how) take({ do: 'hand' }) }}>Hide it</button>
      </div> : <div className="tools"><Pick t={t} say="Choose a picture" /></div>}
      {known && !known.hidden && <Strong t={t} />}
      {t.wrong && <p role="alert" className="wrong">{t.wrong}.</p>}
    </>
  )
}
function Strong({ t: { known, change } }: { t: Tracing }) {
  return <label>How strong it is<input type="range" min={10} max={100} step={5} value={Math.round(known!.trace.strong * 100)} aria-valuetext={`${Math.round(known!.trace.strong * 100)} percent`} onChange={(e) => change({ ...known!, trace: { ...known!.trace, strong: +e.target.value / 100 } })} /></label>
}
/** While it is held: everything about where it lies that can be typed. */
export function TraceHeld({ t }: { t: Tracing }) {
  const { known, how, lay, take, back, drop } = t
  if (!known || !how) return null
  const { trace, line, past } = known
  const [wide, long] = [trace.size[0] * trace.feet, longOf(line)]
  const most = Math.max(...trace.size) / trace.size[0]
  const touch = matchMedia('(pointer: coarse)').matches
  return (
    <section className="piece held">
      <h2>{how === 'measure' ? 'How large it is' : 'Where it lies'}</h2>
      <div className="choice" role="group" aria-label="What to do with the picture"><button aria-pressed={how === 'measure'} onClick={() => take({ do: 'trace', how: 'measure' })}>1. Its size</button><button aria-pressed={how === 'move'} onClick={() => take({ do: 'trace', how: 'move' })}>2. Its place</button></div>
      <p>{how === 'measure' ? 'Drag its two ends along something whose length you know, the longer the better. Then type that length.' : `Drag the picture under your walls, or to where the first ones go.${touch ? ' Two fingers move the view.' : ' The arrows move it as well, Shift by an inch.'}`}</p>
      <div className="sizes">
        {how === 'measure' ? <Length key="line" name="The line is" value={long} least={SHORT} most={MOST} onSet={(n) => line && lay(scaled(trace, line, n))} /> : <Length key="wide" name="Its width" value={wide} least={LEAST / most} most={MOST / most} onSet={(n) => lay(sized(trace, n / trace.size[0]))} />}
        <Turn trace={trace} set={(n) => lay(turned(trace, n))} />
      </div>
      <div className="row">
        {how === 'measure' ? <button disabled={long < SHORT} onClick={() => line && lay(straightened(trace, line))}>Straighten it</button> : <button onClick={() => lay(turned(trace, trace.turn + 90))}>Turn it</button>}
        <button disabled={!past.length} onClick={back}>Step back</button>
      </div>
      <div className="row"><Pick t={t} say="Another one" /><button onClick={drop}>Take it away</button><button className="primary" onClick={() => take({ do: 'wall' })}>Draw walls</button></div>
    </section>
  )
}
/** Degrees that are typed. They count when somebody is done, or every digit would turn it. */
function Turn({ trace, set }: { trace: Trace; set: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null)
  const n = text === null || !text.trim() ? NaN : +text.replace(/°/, '').replace(',', '.')
  const done = () => { if (Number.isFinite(n) && n !== trace.turn) set(n); setText(null) }
  return <label>Turned, in °<input type="text" inputMode="text" autoComplete="off" value={text ?? `${trace.turn}`} aria-invalid={text !== null && !Number.isFinite(n)} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') { done(); e.currentTarget.select() } else if (e.key === 'Escape') { e.stopPropagation(); setText(null) } }} /></label>
}
