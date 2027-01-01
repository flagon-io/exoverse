/** Furnishing: the saved layouts, what to add, and what to do with the piece that is picked. */
import { fresh } from '@/rules/base/fresh'
import { useEffect, useState } from 'react'
import { backed, barred, perched } from '@/rules/home/backed'
import { HOME, type House } from '@/rules/home/house'
import { LOOKS } from '@/rules/home/furniture'
import { isBed } from '@/rules/things/garden'
import { type Goods, Price } from './Goods'
import { HATCH } from '@/game/build/hatchplan'
import { useStored } from '@/engine/base/hooks'
import { MyThings } from '@/ui/Things'
import { HERE, type Layouts as Keeper, type Store } from '@/state/layouts'
import { CATALOGUE, changes, type Model, type Item, LIMITS, nameOf, OWN, restore, type Rules } from '@/rules/home/layout'
import { type Floor, FLOORS, feet, NAMES, type Point } from '@/rules/home/plan'

const groupsOf = (all: Model[]) => [...new Set(all.map((m) => m.group))]
/** Where some things stay, and others are to be had: the lab. */
type Lab = { shelves: Model[]; /** Why something can't be taken out, if it can't. */ keeps: (key: string) => string | null; /** What there is only one of. */ single: (key: string) => boolean }

/** Which layout is on. keeper: whoever keeps the layouts of that home, one's own if nobody else is named. */
export function Layouts({ store, keeper = HERE, asIs = 'As it is today' }: { store: Store; keeper?: Keeper; /** What it is called without any. */ asIs?: string }) {
  const { choose, discard, make, rename } = keeper
  const { all, active, saving, problem: wrong } = store
  const now = all.find((l) => l.id === active)
  const [sure, setSure] = useState(false)
  return (
    <section className="layouts">
      <label>
        Layout
        <select value={active ?? ''} onChange={(e) => (setSure(false), choose(e.target.value || null))}>
          <option value="">{asIs}</option>
          {all.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
      </label>
      {now && (
        <>
          <input key={now.id + now.name} type="text" aria-label="Name of this layout" defaultValue={now.name} maxLength={60} onBlur={(e) => void rename(now.id, e.target.value.trim())} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          <p>{saving ? 'Saving…' : `${changes(now.data)} ${changes(now.data) === 1 ? 'change' : 'changes'}, saved`}</p>
        </>
      )}
      <div className="row">
        <button onClick={() => void make(false)}>New</button>
        <button disabled={!now} onClick={() => void make(true)}>Copy</button>
        <button disabled={!now} onClick={() => (sure && now ? (setSure(false), void discard(now.id)) : setSure(true))} onBlur={() => setSure(false)}>{sure ? 'Really delete?' : 'Delete'}</button>
      </div>
      {wrong && <p role="alert" className="wrong">{wrong}</p>}
    </section>
  )
}

type Props = { store: Store; keeper?: Keeper; /** Those of the house. */ rules?: Rules; /** Its walls and doors. */ house?: House; items: Item[]; /** Those the house has, from the lowest. */ floors?: Floor[]; floor: Floor; setFloor: (f: Floor) => void; cut: boolean; setCut: (on: boolean) => void; selected: string | null; select: (key: string | null) => void; middle: () => Point; change: (item: Item) => void; lab?: Lab; /** What costs money, and what one has of it. */ goods?: Goods }
export function Build({ store, keeper = HERE, rules = OWN, house = HOME, items, floors = FLOORS, floor, setFloor, cut, setCut, selected, select, middle, change, lab, goods }: Props) {
  const { edit, make, redo, undo } = keeper
  const { create, floorAt, fromPlan, land, ORIGINAL, problem, remove, slide } = rules
  const [group, setGroup] = useStored('house:catalogue', CATALOGUE[0].group)
  const shelves = lab?.shelves ?? CATALOGUE
  const groups = groupsOf(shelves)
  const on_ = groups.includes(group) ? group : groups[0]
  const layout = store.all.find((l) => l.id === store.active)?.data
  const item = items.find((i) => i.key === selected)
  const gone = ORIGINAL.filter((i) => layout?.removed.includes(i.key))
  // what stands the way it came is as it should be
  const wrong = item && (!!layout?.moved[item.key] || !fromPlan(item.key)) && problem(item, items)
  /** Runs an edit on a layout; without one there is nothing to undo, so the first edit makes one. */
  const on = async (work: () => void) => (store.active || (await make(false))) && work()
  const turn = (by: number) => item && change({ ...item, turn: (((item.turn + by) % 360) + 360) % 360 })
  const nudge = (x: number, z: number) => item && change(slide(item, item.x + x, item.z + z))
  const stays = item ? lab?.keeps(item.key) : null
  const single = !!item && (item.key === HATCH || !!lab?.single(item.key))
  const drop = () => item && item.key !== HATCH && !stays && void on(() => (edit((l) => remove(l, item.key)), select(null)))
  const double = () => {
    if (!item || single) return
    const { part: _, ...rest } = item
    const copy = slide({ ...rest, key: `new.${fresh()}` }, item.x + 1, item.z + 1)
    change(copy)
    select(copy.key)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return
      const step = e.shiftKey ? 1 : 0.25
      const command = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      const act = command
        ? { z: e.shiftKey ? redo : undo, y: redo }[k]
        : { r: () => turn(e.shiftKey ? -15 : 15), delete: drop, backspace: drop, d: double, escape: () => select(null), arrowleft: () => nudge(-step, 0), arrowright: () => nudge(step, 0), arrowup: () => nudge(0, -step), arrowdown: () => nudge(0, step) }[k]
      if (!act) return
      e.preventDefault()
      e.stopImmediatePropagation()
      act()
    }
    addEventListener('keydown', key, true)
    return () => removeEventListener('keydown', key, true)
  })
  const [find, setFind] = useState('')
  const shown = shelves.filter((m) => (find ? m.name.toLowerCase().includes(find.toLowerCase()) : m.group === on_))
  function add(what: Model) {
    const [x, z] = middle().map((n) => Math.round(n * 4) / 4)
    const back = backed(house)
    const at = (u: number, v: number) => land(back(create(what, floor, u, v)), items)
    // the middle of the view may be outside or in a wall: the closest place with room for it, then
    const around = Array.from({ length: 41 * 41 }, (_, i) => [(i % 41) - 20, Math.floor(i / 41) - 20]).sort((p, q) => Math.hypot(...p) - Math.hypot(...q))
    const fits = ([u, v]: number[]) => floorAt(floor, x + u, z + v) !== undefined && !problem(at(x + u, z + v), items)
    // in front of a door only if there is no other place at all
    const free = around.find((p) => fits(p) && !barred(house, at(x + p[0], z + p[1]))) ?? around.find(fits)
    const top = perched(create(what, floor, x, z), items)
    const made = top && !problem(top, items) ? top : free ? at(x + free[0], z + free[1]) : at(12, 8)
    change(made)
    select(made.key)
  }
  const size = (k: 'w' | 'd' | 'h', name: string) => item && (
    <label key={k}>
      {name}
      <input type="number" step={0.25} min={LIMITS[k][0]} max={LIMITS[k][1]} value={Math.round(item[k] * 100) / 100} onChange={(e) => e.target.value && change({ ...item, [k]: Math.max(LIMITS[k][0], Math.min(LIMITS[k][1], +e.target.value)) })} />
    </label>
  )
  return (
    <>
      {!lab && <div className="choice" role="group" aria-label="Floor to furnish">
        {[...floors].reverse().map((f) => (
          <button key={f} aria-pressed={f === floor} onClick={() => (setFloor(f), select(null))}>{NAMES[f]}</button>
        ))}
      </div>}
      <label>
        <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} />
        Cut the walls to see inside
      </label>
      <div className="row">
        <button disabled={!store.past.length} onClick={undo}>Undo</button>
        <button disabled={!store.future.length} onClick={redo}>Redo</button>
      </div>
      {item ? (
        <section className="piece">
          <h2>{item.name ?? (CATALOGUE.find((m) => m.kind === item.kind && m.size[0] === item.w && m.size[1] === item.d)?.name ?? nameOf(item.kind))}</h2>
          <p>{feet(item.w)} wide, {feet(item.d)} deep, {feet(item.h)} high. {item.key === HATCH ? 'It goes wherever you like, as often as you like.' : lab && fromPlan(item.key) && 'It came with the lab.'}</p>
          {wrong && <p className="wrong">{wrong}{item.key === HATCH && '. It stays where it was until there is room'}</p>}
          <div className="row">
            <button onClick={() => turn(-15)}>Turn left</button>
            <button onClick={() => turn(15)}>Turn right</button>
          </div>
          {LOOKS[item.kind] && (
            <label>
              Look
              <select value={item.look ?? 0} onChange={(e) => change({ ...item, look: +e.target.value })}>{LOOKS[item.kind].map((name, i) => <option key={name} value={i}>{name}</option>)}</select>
            </label>
          )}
          {!(lab && fromPlan(item.key)) && item.key !== HATCH && <div className="sizes">{size('w', 'Width')}{size('d', 'Depth')}{size('h', 'Height')}</div>}
          {item.key !== HATCH && <div className="row">
            {!single && <button onClick={double}>Duplicate</button>}
            {layout?.moved[item.key] && <button onClick={() => edit((l) => restore(l, item.key))}>Put back</button>}
            {!stays && <button onClick={drop}>Remove</button>}
          </div>}
          {stays && <p>It can be moved, but not taken out. {stays}.</p>}
          {isBed(item.kind) && <p>Plant it by hand: play, and walk up to it.</p>}
        </section>
      ) : (
        <p>Click a piece to pick it, then drag it. R turns it, Delete removes it, D duplicates it, arrows nudge it.</p>
      )}
      <h2>Add</h2>
      <input type="search" placeholder="Search the furniture" aria-label="Search the furniture" value={find} onChange={(e) => setFind(e.target.value)} />
      {!find && <label>
        <select aria-label="Kind of furniture" value={on_} onChange={(e) => setGroup(e.target.value)}>
          {groups.map((g) => <option key={g}>{g}</option>)}
        </select>
      </label>}
      <div className="tools">
        {shown.map((m) => <button key={m.name} onClick={() => add(m)}>{m.name}{goods && <Price of={m} goods={goods} />}</button>)}
      </div>
      <MyThings add={add} />
      {gone.length > 0 && (
        <details>
          <summary>Taken out: {gone.length}</summary>
          <div className="views">
            {gone.map((i) => (
              <button key={i.key} onClick={() => (edit((l) => restore(l, i.key)), setFloor(i.layer), select(i.key))}>Bring back: {nameOf(i.kind)}{!lab && `, ${NAMES[i.layer].toLowerCase()}`}</button>
            ))}
          </div>
        </details>
      )}
    </>
  )
}
