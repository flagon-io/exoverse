/** What is said, chosen and typed about fences, plants and beds in the Editor. What the hand does with them is in yarding.ts. */
import { type ReactNode, useState } from 'react'
import { apply, feet, type Op } from '@/rules/home/building'
import { cornersAt, type Fence, type FenceKind, FENCES, HIGHEST, LOWEST } from '@/rules/home/fencing'
import type { Form } from '@/rules/home/form'
import type { Point } from '@/rules/home/plan'
import { BEDS, type BedKind, gateRoom, lotLine, noFence, PLANTS, withGate } from '@/rules/home/yard'
import type { Tool } from '@/game/build/builder'
import { Colored, Length } from '@/ui/Fields'
import type { Doing } from './Walls'
import { fenceOf, plantName, wrongIn, type Yards } from '@/game/build/yarding'

export type FenceStyle = Pick<Fence, 'kind' | 'high' | 'color'>
const COATS = ['#fbf8f0', '#b98a5e', '#7d6455', '#5f8f45', '#3f69a8', '#34343c']
const LEAFY = ['#4fa05a', '#7bbf4a', '#2f7d5a', '#8a9a3c']

/** What a fence is like: one that is there, or the next one. */
function Style({ is, set }: { is: FenceStyle; set: (to: { kind?: FenceKind; high?: number | null; color?: string | null }) => void }) {
  const usual = FENCES[is.kind]
  return (
    <>
      <div className="sizes">
        <label>Kind<select value={is.kind} onChange={(e) => set({ kind: e.target.value as FenceKind, high: null, color: null })}>{Object.entries(FENCES).map(([k, o]) => <option key={k} value={k}>{o.name}</option>)}</select></label>
        <Length name="Height" value={is.high ?? usual.high} least={LOWEST} most={HIGHEST} onSet={(high) => set({ high })} />
      </div>
      <div className="paints" role="group" aria-label="Its color">
        <span>Its color</span>
        <button aria-label="The usual one" aria-pressed={!is.color} style={{ background: usual.color }} onClick={() => set({ color: null })} />
        {(is.kind === 'hedge' ? LEAFY : COATS).filter((c) => c !== usual.color).map((c) => <button key={c} aria-label={c} aria-pressed={is.color === c} style={{ background: c }} onClick={() => set({ color: c })} />)}
        <Colored name="Any color for it" value={is.color ?? usual.color} onSet={(color) => set({ color })} />
      </div>
    </>
  )
}

type Tools = { home: Form; lot: Point[] | null; tool: Tool; button: (t: Tool, name: string, key?: string) => ReactNode; fence: FenceStyle; setFence: (to: FenceStyle) => void; put: (f: Form) => void; pick: (p: Yards) => void }
export function YardTools({ home, lot, tool, button, fence, setFence, put, pick }: Tools) {
  const [why, setWhy] = useState<string | null>(null)
  /** Along the lot, with a gate beside the house. */
  const line = (back: boolean) => {
    const of = home.buildings[0].id
    const path = lotLine(home, lot, back)
    if (!path) return setWhy('There is no room for it beside the house')
    let next = apply(home, { of, do: 'add_fence', fence: { ...fence, path } })
    const made = next.site.fencing!.at(-1)!
    const no = noFence(home, made, lot)
    if (no) return setWhy(no)
    const gate = back && withGate(home, made).gates?.find((g) => !made.gates?.some((o) => o.id === g.id))
    if (gate) next = apply(next, { of, do: 'add_gate', fence: made.id, at: gate.at, width: gate.width })
    setWhy(null)
    put(next)
    pick({ of, fence: made.id })
  }
  return (
    <>
      <h2>Fences and plants</h2>
      <div className="tools">
        {button({ do: 'fence' }, 'Fence or hedge', 'F')}
        {button({ do: 'gate' }, 'Gate', 'G')}
        <button disabled={!lot} onClick={() => line(true)}>Around the back</button>
        <button disabled={!lot} onClick={() => line(false)}>All the way around</button>
        {(Object.keys(PLANTS) as (keyof typeof PLANTS)[]).map((kind) => button({ do: 'plant', kind }, PLANTS[kind].name))}
        {(Object.keys(BEDS) as BedKind[]).map((kind) => button({ do: 'bed', kind }, BEDS[kind].name))}
      </div>
      {!lot && <p>Along the lot works on land whose edges the map knows. Elsewhere, draw it yourself.</p>}
      {why && <p role="alert"><b>{why}.</b></p>}
      {tool.do === 'fence' && <Style is={fence} set={(to) => setFence(Object.fromEntries(Object.entries({ ...fence, ...to }).filter(([, v]) => v !== null && v !== undefined)) as FenceStyle)} />}
    </>
  )
}

type About = { home: Form; picked: Yards; lot: Point[] | null; does: (op: Doing) => void; take: (t: Tool) => void; out: ReactNode }
/** What is picked out there. */
export function AboutYard({ home, picked, lot, does, take, out }: About) {
  const [why, setWhy] = useState<string | null>(null)
  /** Does it, unless it would stand wrong then and doesn't now. */
  const go = (op: Doing) => {
    const next = apply(home, { of: picked.of, ...op } as Op)
    const no = wrongIn(home, next, picked, lot)
    const stays = no && no !== wrongIn(home, home, picked, lot)
    setWhy(stays ? no : null)
    if (!stays) does(op)
  }
  const wrong = why && <p role="alert"><b>{why}.</b></p>
  if ('plant' in picked) {
    const p = home.site.plants[picked.plant]
    const most = p.kind === 'street' ? 18 : PLANTS[p.kind].most
    const set = (to: Extract<Op, { do: 'set_plant' }>['to']) => go({ do: 'set_plant', plant: picked.plant, to })
    return (
      <section className="piece held">
        <h2>{plantName(p)}</h2>
        <p>Drag it anywhere on the lot.</p>
        {wrong}
        <div className="sizes">
          {p.kind !== 'street' && <label>Kind<select value={p.kind} onChange={(e) => { const kind = e.target.value as keyof typeof PLANTS; set({ kind, radius: PLANTS[kind].radius }) }}>{Object.entries(PLANTS).map(([k, o]) => <option key={k} value={k}>{o.name}</option>)}</select></label>}
          <Length name="Width" value={p.radius * 2} least={1.5} most={most * 2} onSet={(n) => set({ radius: n / 2 })} />
        </div>
        <div className="row">{p.kind !== 'street' && <button onClick={() => take({ do: 'plant', kind: p.kind as keyof typeof PLANTS })}>More like it</button>}{out}</div>
      </section>
    )
  }
  if ('bed' in picked) {
    const t = home.things[picked.bed]
    const kind = t.kind as BedKind
    const { name, least, most } = BEDS[kind]
    const set = (to: Extract<Op, { do: 'set_bed' }>['to']) => go({ do: 'set_bed', bed: picked.bed, to })
    return (
      <section className="piece held">
        <h2>{name}</h2>
        <p>{kind === 'garden' ? 'This is where things are planted, watered and picked. ' : 'Flowers with a stone edge. '}Drag it, or one of its sides.</p>
        {wrong}
        <div className="sizes">
          <Length name="Width" value={t.size[0]} least={least} most={most} onSet={(n) => set({ size: [n, t.size[1]] })} />
          <Length name="Depth" value={t.size[1]} least={least} most={most} onSet={(n) => set({ size: [t.size[0], n] })} />
        </div>
        <div className="row"><button aria-keyshortcuts="R" onClick={() => set({ turn: (t.turn + 90) % 360 })}>Turn it</button><button onClick={() => take({ do: 'bed', kind })}>Another one</button>{out}</div>
      </section>
    )
  }
  const o = fenceOf(home, picked)!
  const g = o.gates?.find((e) => e.id === picked.gate)
  if (g) {
    const set = (to: Extract<Op, { do: 'set_gate' }>['to']) => {
      if (gateRoom(o, g.at, to.width ?? g.width, g.id) === null) return setWhy('There is no room for that on this stretch')
      go({ do: 'set_gate', fence: o.id, gate: g.id, to })
    }
    return (
      <section className="piece held">
        <h2>{g.gap ? 'Gap in the fence' : 'Gate'}</h2>
        <p>Drag it along the fence.</p>
        {wrong}
        <div className="sizes"><Length name="Width" value={g.width} least={2} most={g.gap ? 40 : 12} onSet={(width) => set({ width })} /></div>
        <label><input type="checkbox" checked={!!g.gap} onChange={(e) => set({ gap: e.target.checked, ...(!e.target.checked && g.width > 12 && { width: 12 }) })} /> Only a gap, with nothing in it</label>
        <div className="row">{!g.gap && <button aria-keyshortcuts="R" onClick={() => set({ swing: g.swing === 'left' ? 'right' : 'left' })}>Open the other way</button>}{out}</div>
      </section>
    )
  }
  return (
    <section className="piece held">
      <h2>{picked.point !== undefined ? 'Corner of a fence' : o.kind === 'hedge' ? 'Hedge' : 'Fence'}</h2>
      <p>{feet(cornersAt(o.path).at(-1)!)} long. Push a stretch, or pull a corner. With Shift it bends where you hold it.</p>
      {wrong}
      {picked.point === undefined && <Style is={o} set={(to) => go({ do: 'set_fence', fence: o.id, to })} />}
      <div className="row"><button aria-keyshortcuts="G" onClick={() => take({ do: 'gate' })}>Put a gate in it</button><button onClick={() => take({ do: 'gate', gap: true })}>Leave a gap</button>{out}</div>
    </section>
  )
}
