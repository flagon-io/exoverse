/** The tools for a house that was drawn room by room, before there were walls to take hold of. */
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Draft } from '@/rules/base/answers'
import { type Craft, goOnFrom, type Hit, HOLES, type Hole, knock } from '@/rules/home/craft'
import { CATALOGUE, nameOf } from '@/rules/home/layout'
import type { Floor } from '@/rules/home/plan'
import type { Tool } from '@/game/build/craftsman'
import { isBed } from '@/rules/things/garden'
import { useStored } from '@/engine/base/hooks'
import { MyThings } from '@/ui/Things'
import { call } from '@/state/live'
import { hold, release } from '@/state/unsent'
import type { workbench } from '@/game/build/workbench'
import { FLOORS_IN } from '@/engine/paint/tints'

export const FINISHES: Record<string, string> = { plank: 'Oak boards', wide: 'Wide boards', board: 'Dark boards', tile: 'Tile', carpet: 'Carpet', slab: 'Concrete' }
export const [WALLS, ROOFS, DOORS] = [['#f4e6ca', '#ffffff', '#dfe6e2', '#a8744a', '#b5694c', '#8fa9b8', '#e3b7a0', '#8d9b7b', '#4a5560'], ['#7d6455', '#4a5560', '#3f5a52', '#9c4a3a', '#2f3440', '#b08a5a'], ['#2f8f8c', '#c9542f', '#b5452f', '#e0a83c', '#2f3440', '#fffaf0']]
const GROUPS = [...new Set(CATALOGUE.map((m) => m.group))]
const same = (a: Tool, b: Tool) => a.do === b.do && (a as { kind?: string }).kind === (b as { kind?: string }).kind && (a as { w?: number }).w === (b as { w?: number }).w && (a as { d?: number }).d === (b as { d?: number }).d

type Site = ReturnType<typeof workbench>
/** What the Editor has to know: it asks for the revision once everything is saved. */
export type Saver = { flush: () => Promise<number> }
type Panel = { id: string; stack: React.RefObject<Site | null>; /** What is at the top. */ head: ReactNode; saver?: React.RefObject<Saver | null>; onSaving?: (state: 'saved' | 'saving' | 'wrong') => void }
export function CraftPanel({ id, stack, head, saver, onSaving }: Panel) {
  const [craft, setCraft] = useState<Craft | null>(null)
  const [wrong, setWrong] = useState('')
  const [saved, setSaved] = useState(true)
  const past = useRef<Craft[]>([])
  const future = useRef<Craft[]>([])
  const [tool, setTool] = useState<Tool>({ do: 'hand' })
  const [floor, setFloor] = useState<Floor>('main')
  const [finish, setFinish] = useState('plank')
  const [cut, setCut] = useStored('house:craft cut', true)
  const [picked, pick] = useState<Hit | null>(null)
  const [say, setSay] = useState<string | null>(null)
  const [group, setGroup] = useState(GROUPS[0])
  const [find, setFind] = useState('')
  const [sure, setSure] = useState(false)
  const now = useRef({ craft, tool, floor, finish, picked, cut })
  now.current = { craft, tool, floor, finish, picked, cut }

  useEffect(() => {
    let gone = false
    call<Draft>('GET', `/api/drafts/${id}`).then((d) => {
      if (gone) return
      if (!d.plan.craft) return setWrong('This one was not built here, so there is nothing to change.')
      revision.current = d.revision
      goOnFrom(d.on ?? null)
      setCraft((sent.current = d.plan.craft))
    }, (e: Error) => gone || setWrong(e.message))
    return () => { gone = true; goOnFrom(null) }
  }, [id])
  const revision = useRef(0)
  /** What the server has, or is on its way there. */
  const sent = useRef<Craft | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  /** Saves what is there now. One at a time, or the second would be refused for not knowing about the first. */
  const flush = (keepalive = false) => (queue.current = queue.current.then(async () => {
    const next = now.current.craft
    if (!next || next === sent.current) return
    const before = sent.current
    sent.current = next
    const change = hold(`/api/drafts/${id}`, revision.current, { craft: next })
    try {
      revision.current = (await call<{ revision: number }>('PUT', `/api/drafts/${id}`, { revision: revision.current, craft: next }, { keepalive })).revision
      release(`/api/drafts/${id}`, change, revision.current)
      setWrong('')
      if (now.current.craft === next) setSaved(true), onSaving?.('saved')
    } catch (e) {
      release(`/api/drafts/${id}`, change)
      sent.current = before
      setWrong((e as Error).message)
      onSaving?.('wrong')
      // another window was first: what it made is what there is
      if ((e as { status?: number }).status !== 409) return
      const d = await call<Draft>('GET', `/api/drafts/${id}`).catch(() => null)
      if (!d?.plan.craft) return
      revision.current = d.revision
      past.current = future.current = []
      pick(null)
      setCraft((sent.current = now.current.craft = d.plan.craft))
      setSaved(true)
    }
  }))
  const flushing = useRef(flush)
  flushing.current = flush
  useEffect(() => {
    if (saver) saver.current = { flush: async () => (await flushing.current(), revision.current) }
    const leave = () => {
      // one that is on its way is held already, and what comes after it can't wait for the answer
      const { craft: next } = now.current
      if (next && next !== sent.current) hold(`/api/drafts/${id}`, revision.current, { craft: next })
      void flushing.current(true)
    }
    addEventListener('pagehide', leave)
    return () => { removeEventListener('pagehide', leave); void flushing.current() }
  }, [id, saver])
  const change = (next: Craft) => {
    if (!now.current.craft) return
    past.current = [...past.current.slice(-80), now.current.craft]
    future.current = []
    setCraft((now.current.craft = next))
  }
  const back = (from: typeof past, to: typeof past) => {
    const c = from.current.pop()
    if (!c || !now.current.craft) return
    to.current.push(now.current.craft)
    pick(null)
    setCraft((now.current.craft = c))
  }
  const ready = !!craft
  // the pointer works on the lot itself
  useEffect(() => {
    if (!ready) return
    return stack.current?.craft(id, {
      craft: () => now.current.craft!, tool: () => now.current.tool, floor: () => now.current.floor, finish: () => now.current.finish, tall: () => (now.current.cut ? 4.3 : 8), picked: () => now.current.picked,
      pick: (hit) => (pick(hit), (now.current.picked = hit)), put: change, say: setSay,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, ready])
  useEffect(() => stack.current?.crafted({ craft: craft ?? undefined, floor, cut }), [craft, floor, cut, stack])
  useEffect(() => stack.current?.crafted({}), [tool, picked, stack])
  useEffect(() => {
    if (!craft || craft === sent.current) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- from now on there is something to save
    setSaved(false)
    onSaving?.('saving')
    const t = setTimeout(() => void flushing.current(), 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craft, id])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return
      const k = e.key.toLowerCase()
      if (e.ctrlKey || e.metaKey) {
        if (k === 'z') (e.shiftKey ? back(future, past) : back(past, future)), e.preventDefault()
        if (k === 'y') back(future, past), e.preventDefault()
        return
      }
      if (e.key === 'Escape') return void (setTool({ do: 'hand' }), pick(null))
      const t = ({ 1: { do: 'hand' }, 2: { do: 'room' }, 3: { do: 'wall' }, 4: { do: 'hole', kind: 'door' }, 5: { do: 'hole', kind: 'window' }, 6: { do: 'hammer' } } as Record<string, Tool>)[k]
      if (t) take(t)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const take = (t: Tool) => (setTool(t), pick(null))
  const button = (t: Tool, name: string) => <button key={name} aria-pressed={same(tool, t)} onClick={() => take(same(tool, t) ? { do: 'hand' } : t)}>{name}</button>
  const paint = (part: 'wall' | 'roof' | 'trim' | 'door', list: string[], name: string) => craft && (
    <div className="paints" role="group" aria-label={name}>
      <span>{name}</span>
      {list.map((c) => <button key={c} aria-label={c} aria-pressed={craft.colors[part] === c} style={{ background: c }} onClick={() => change({ ...craft, colors: { ...craft.colors, [part]: c } })} />)}
      <input type="color" aria-label={`Any color for ${name.toLowerCase()}`} value={craft.colors[part]} onChange={(e) => change({ ...craft, colors: { ...craft.colors, [part]: e.target.value } })} />
    </div>
  )
  const shown = CATALOGUE.filter((m) => (find ? m.name.toLowerCase().includes(find.toLowerCase()) : m.group === group))
  const which = picked?.what === 'things' ? picked.index : -1
  const it = craft?.things[which]
  return (
    <aside className="crafting">
      {head}
      <p role="status">{wrong ? <span className="wrong">{wrong}</span> : !craft ? 'Getting the plans…' : (say ?? (saved ? 'Right-drag turns the view, W A S D moves it.' : 'Saving…'))}</p>
      {craft && (
        <>
          <div className="row">
            <button disabled={!past.current.length} onClick={() => back(past, future)}>Undo</button>
            <button disabled={!future.current.length} onClick={() => back(future, past)}>Redo</button>
          </div>
          <div className="choice" role="group" aria-label="Floor">
            {([...(craft.base ? (['base'] as const) : []), 'main', 'up'] as Floor[]).map((f) => <button key={f} aria-pressed={f === floor} onClick={() => (setFloor(f), pick(null))}>{{ base: 'Basement', main: 'Ground floor', up: 'Upstairs' }[f]}</button>)}
          </div>
          <label><input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} /> Cut the walls and lift the roof</label>
          {it && picked && (
            <section className="piece">
              <h2>{it.name ?? nameOf(it.kind)}</h2>
              <p>Drag it to move it. R turns it, Delete takes it away.</p>
              <div className="sizes">{(['w', 'd', 'h'] as const).map((k) => <label key={k}>{{ w: 'Width', d: 'Depth', h: 'Height' }[k]}<input type="number" step={0.25} min={0.25} max={24} value={it[k]} onChange={(e) => +e.target.value >= 0.1 && +e.target.value <= 24 && change({ ...craft, things: craft.things.map((t, i) => (i === which ? { ...t, [k]: +e.target.value } : t)) })} /></label>)}</div>
              {isBed(it.kind) && <p>Plant it by hand: walk up to it in the game.</p>}
            </section>
          )}
          {picked && !it && <div className="row"><button onClick={() => (change(knock(craft, picked)), pick(null))}>Knock this down</button></div>}
          <h2>Build</h2>
          <div className="tools">
            {button({ do: 'hand' }, 'Pick up')}
            {button({ do: 'room' }, 'Room')}
            {button({ do: 'wall' }, 'Wall')}
            {button({ do: 'floor' }, 'Floor')}
            {(Object.keys(HOLES) as Hole[]).map((k) => button({ do: 'hole', kind: k }, HOLES[k].name))}
            {!craft.base && button({ do: 'stairs' }, 'Stairs')}
            {button({ do: 'hammer' }, 'Sledgehammer')}
          </div>
          <label>
            New floors are
            <select value={finish} onChange={(e) => setFinish(e.target.value)}>{Object.entries(FINISHES).filter(([k]) => k in FLOORS_IN).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select>
          </label>
          <h2>Outside</h2>
          <div className="tools">
            {button({ do: 'plant', kind: 'tree' }, 'Tree')}
            {button({ do: 'plant', kind: 'spruce' }, 'Spruce')}
            {button({ do: 'plant', kind: 'bush' }, 'Bush')}
            {button({ do: 'fence' }, 'Fence')}
            {button({ do: 'deck' }, 'Deck')}
          </div>
          <h2>Look</h2>
          <label>
            Roof
            <select value={craft.roof} onChange={(e) => change({ ...craft, roof: e.target.value as Craft['roof'] })}>
              <option value="gable">Gabled</option><option value="hip">Hipped</option><option value="flat">Flat</option><option value="none">None yet</option>
            </select>
          </label>
          {paint('wall', WALLS, 'Walls')}
          {paint('roof', ROOFS, 'Roof')}
          {paint('door', DOORS, 'Doors')}
          <h2>Furniture</h2>
          <input type="search" placeholder="Search" aria-label="Search the furniture" value={find} onChange={(e) => setFind(e.target.value)} />
          {!find && <select aria-label="Kind of furniture" value={group} onChange={(e) => setGroup(e.target.value)}>{GROUPS.map((g) => <option key={g}>{g}</option>)}</select>}
          <div className="tools">{shown.map((m) => button({ do: 'thing', kind: m.kind, w: m.size[0], d: m.size[1], h: m.size[2], up: m.up ?? 0 }, m.name))}</div>
          <MyThings add={(m) => take({ do: 'thing', kind: m.kind, w: m.size[0], d: m.size[1], h: m.size[2], up: m.up ?? 0, name: m.name })} />
          <h2>Start over</h2>
          <button onBlur={() => setSure(false)} onClick={() => (sure ? (change({ ...craft, base: undefined, walls: [], openings: [], rooms: [], things: [], stairs: [], solids: [], decks: [], fences: [] }), setSure(false)) : setSure(true))}>{sure ? 'Really knock it all down?' : 'Knock it all down'}</button>
        </>
      )}
    </aside>
  )
}
