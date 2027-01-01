/**
 * Somebody's own 3D model becomes the outside of a home: it is stood on the ground, the rooms are found that fit into it, and what one sees
 * here is already the home, with its floors, stairs, doors and windows. Whatever is wrong with those is put right under Build later on.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Drafting } from '@/game/build/drafting'
import { fresh } from '@/rules/base/fresh'
import type { Form } from '@/rules/home/form'
import { form as compile } from '@/rules/home/forming'
import { raise } from '@/rules/home/house'
import { outfit } from '@/rules/home/fill'
import { EMPTY, type Item } from '@/rules/home/layout'
import { compile as built, STARTERS } from '@/rules/home/craft'
import { open as formOf } from '@/rules/home/opening'
import { filed, type Gathered, guessed, listed, MOST, plate, restood, type Stance, stood } from '@/rules/home/outer/bring'
import { type Measured, measured } from '@/rules/home/outer/measure'
import { type Floor, NAMES } from '@/rules/home/plan'
import { asText, type Opened, openModel } from '@/scene/homes/bringing'
import { forget, lay } from '@/scene/homes/outer'
import { Length } from '@/ui/Fields'
import { Icon } from '@/ui/icons'
import { Info } from '@/ui/Info'

const titled = (file: string) => { const s = file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim().slice(0, 60); return s ? s[0].toUpperCase() + s.slice(1) : 'My house' }
const many = (n: number, one: string, more = `${one}s`) => `${n || 'No'} ${n === 1 ? one : more}`
const amount = (n: number) => Math.round(n).toLocaleString('en-US')
/** As it probably stood where it was made, without the plate that many come on. */
function first(g: Gathered): Stance {
  const at: Stance = { high: guessed(g), turn: 0, tip: 0, off: 0 }
  const off = plate(stood(g, at))
  // the plate counted as part of the height
  return off ? { ...at, off } : at
}

type Tried = { form: Form; /** What it is furnished with. */ items: Item[]; glb: Uint8Array; found: Measured | null; why: string; size: [wide: number, deep: number, high: number]; id: string }
/** All of it, for one way to stand it. Where nobody could live in it, it stands there empty, and why says what to do. */
function tried(g: Gathered, at: Stance, name: string, storeys?: 1 | 2): Tried {
  const id = fresh().replaceAll('-', '').padEnd(64, '0')
  const s = stood(g, at)
  const glb = filed(s, g)
  const size = [s.wide, s.deep, s.high] as Tried['size']
  const wrong = Math.max(s.wide, s.deep) > MOST.wide ? `It is ${Math.round(Math.max(s.wide, s.deep))} feet wide, and ${MOST.wide} is the most. Make it smaller.` : glb.length > MOST.bytes ? 'It is too fine for a home, even with fewer faces. Save it with fewer parts.' : ''
  try {
    const found = measured(s, g.colors, g.kinds, name, { id }, storeys)
    const { plan, problems: [bad] } = compile(found.form)
    return { form: found.form, items: outfit(raise(plan, 'draft.'), []), glb, found, why: wrong || (bad ? `${bad.at}: ${bad.say}` : ''), size, id }
  } catch (e) {
    return { form: { ...formOf(built(STARTERS.empty.make())).form, name, model: { id } }, items: [], glb, found: null, why: wrong || `${(e as Error).message}.`, size, id }
  }
}

export function Outside({ file, stage, onDone, onLeave }: { file: File; stage: Drafting; /** The home, with the model in it. */ onDone: (f: Form) => void; onLeave: () => void }) {
  const [g, setG] = useState<Opened | null>(null)
  const [wrong, setWrong] = useState('')
  const [name, setName] = useState(() => titled(file.name))
  const [at, setAt] = useState<Stance | null>(null)
  const [storeys, setStoreys] = useState<1 | 2>()
  const [now, setNow] = useState<Tried | null>(null)
  const [floor, setFloor] = useState<Floor | null>(null)
  const [busy, setBusy] = useState(true)
  useEffect(() => {
    let over = false
    openModel(file).then((o) => { if (!over) { setG(o); setAt(first(o)) } }, (e: Error) => over || setWrong(`${file.name}: ${e.message}.`))
    return () => void (over = true)
  }, [file])

  const board = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const out = stage.into(board.current!)
    stage.show({ building: false, near: false, floor: null, cut: true })
    return () => { out(); stage.close() }
  }, [stage])
  // a slider that is pulled asks again and again: only where it rests counts
  const called = useRef(name)
  called.current = name
  const last = useRef('')
  useEffect(() => {
    if (!g || !at) return
    let over = false
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the house on the board is an older one from now on
    setBusy(true)
    const wait = setTimeout(async () => {
      const t = tried(g, at, called.current, storeys)
      lay(t.id, t.glb)
      try {
        const is = await stage.open(compile(t.form).plan, t.items)
        if (over || !is) return
        const size = t.size.map((n) => Math.round(n / 8)).join()
        if (last.current !== size) stage.fit()
        last.current = size
        setNow(t)
      } catch (e) { if (!over) setWrong((e as Error).message) }
      finally { forget(t.id); if (!over) setBusy(false) }
    }, 140)
    return () => { over = true; clearTimeout(wait) }
  }, [g, at, storeys, stage])
  useEffect(() => { stage.show({ floor }) }, [stage, floor])

  const change = (to: Partial<Stance>) => setAt((o) => o && { ...o, ...to })
  const [sorting, setSorting] = useState(false)
  const keep = async (n: number, kept: boolean) => {
    if (!g || !at) return
    setSorting(true)
    try {
      const o = await g.again(kept ? g.out.filter((i) => i !== n) : [...g.out, n])
      setG(o); setAt(restood(at, g, o))
    } catch (e) { setWrong(`${file.name}: ${(e as Error).message}.`) }
    setSorting(false)
  }
  const there = useMemo<Floor[]>(() => (now?.found ? (now.found.rooms.length > 1 ? ['up', 'main'] : ['main']) : []), [now])
  const seen = floor && there.includes(floor) ? floor : null
  useEffect(() => { if (seen !== floor) setFloor(seen) }, [seen, floor]) // eslint-disable-line react-hooks/set-state-in-effect -- the floor it showed is gone
  const done = () => {
    if (!now?.found || now.why) return
    const { model: _, ...form } = now.form
    onDone({ ...form, name: name.trim() || 'My house', model: { glb: asText(now.glb) }, furniture: { ...EMPTY, added: now.items } })
  }
  return (
    <div className="workshop">
      <div className="easel" ref={board}>
        {!now && !wrong && <span className="nothing waits" role="status"><span className="sr">Reading the model…</span></span>}
        <div className="zoom">
          <button aria-label="Zoom in" onClick={() => stage.zoom(0.75)}>+</button>
          <button aria-label="Zoom out" onClick={() => stage.zoom(1.33)}>−</button>
          <button aria-label="Look from another side" onClick={() => stage.turn(45, 0)}><Icon of="turn" /></button>
          <button onClick={() => stage.fit()}>All of it</button>
        </div>
      </div>
      <aside className="outside">
        <button className="backto" onClick={onLeave}><Icon of="back" />Leave it out</button>
        <input type="text" className="called" aria-label="Name of this home" value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        {wrong ? <div className="toobig" role="alert"><p>{wrong}</p></div> : !at || !g ? <p role="status" className="saved">Reading the model…</p> : <>
          <p role="status" className="saved">{busy ? 'Looking for rooms…' : now?.found ? 'This is how it will stand. The side with the front door faces the street.' : 'No home yet.'}</p>
          {now?.why && <div className="toobig" role="alert"><p>{now.why}</p></div>}
          <h2>How it stands <Info about="your model">
            <p>The model is all one sees from outside. The rooms inside are drawn by the game, so that doors open, stairs can be climbed and lights work.</p>
            <p>Wherever a room has a window or a door, the model gets a hole. More of both, and other walls, come later under Build.</p>
            <p>Pictures on it become flat colors, like everything else here, and what is too fine is made simpler.</p>
          </Info></h2>
          <Length name="Height" value={at.high - at.off} least={8} most={MOST.high} onSet={(n) => change({ high: n + at.off })} />
          <input type="range" aria-label="Height in feet" min={8} max={MOST.high} step={1} value={Math.round(at.high - at.off)} aria-valuetext={`${Math.round(at.high - at.off)} feet`} onChange={(e) => change({ high: +e.target.value + at.off })} />
          {now && <p className="hint">{Math.round(now.size[0])} feet wide, {Math.round(now.size[1])} deep.</p>}
          <div className="row">
            <button onClick={() => change({ turn: (at.turn + 270) % 360 })}>Turn left</button>
            <button onClick={() => change({ turn: (at.turn + 90) % 360 })}>Turn right</button>
            <button onClick={() => change({ tip: ((at.tip + 1) % 4) as Stance['tip'], off: 0 })}>Tip it over</button>
          </div>
          <label>Into the ground<input type="range" min={0} max={Math.min(12, at.high - 8)} step={0.1} value={at.off} aria-valuetext={`${at.off.toFixed(1)} feet`} onChange={(e) => { const off = +e.target.value; change({ off }) }} /></label>
          <p className="hint">{at.off > 0 ? `The lowest ${at.off.toFixed(1)} feet are cut off, such as a plate it stood on.` : 'It stands on its foot.'}</p>
          {g.parts.length > 1 && <details>
            <summary>{g.parts.length} parts{g.out.length > 0 && `, ${g.out.length} left out`}</summary>
            {listed(g).map((p) => <label key={p.n} className="check"><input type="checkbox" checked={p.kept} disabled={sorting || (p.kept && g.out.length === g.parts.length - 1)} onChange={(e) => void keep(p.n, e.target.checked)} />{p.name}, {many(p.faces, 'face').toLowerCase()}</label>)}
          </details>}
          <h2>What is inside</h2>
          <div className="choice" role="group" aria-label="How many floors">
            {([[undefined, 'By itself'], [1, 'One floor'], [2, 'Two']] as const).map(([k, say]) => <button key={say} aria-pressed={storeys === k} onClick={() => setStoreys(k)}>{say}</button>)}
          </div>
          {now?.found && <p>{now.found.rooms.length > 1 ? `${amount(now.found.rooms[0])} square feet below and ${amount(now.found.rooms[1])} above.` : `${amount(now.found.rooms[0])} square feet on one floor.`} With {many(now.found.windows, 'window').toLowerCase()} and {many(now.found.doors, 'door').toLowerCase()}, where the model has them or where they fit. It comes furnished, and you can move all of it later.</p>}
          {there.length > 0 && <div className="choice" role="group" aria-label="How much of it to show">
            <button aria-pressed={!seen} onClick={() => setFloor(null)}>Outside</button>
            {there.map((f) => <button key={f} aria-pressed={seen === f} onClick={() => setFloor(f)}>{NAMES[f]}</button>)}
          </div>}
          <button className="primary wide" disabled={busy || !now?.found || !!now.why} onClick={done}>Go on: whose work is it?</button>
          {g.faces > MOST.faces && <p className="hint">It came with {amount(g.faces)} faces, and has {amount(g.mesh.paint.length)} here, so that a whole street of them runs well.</p>}
        </>}
      </aside>
    </div>
  )
}
