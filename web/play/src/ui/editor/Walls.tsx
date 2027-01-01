/** Working on the walls of a home: what the hand does is in builder.ts, and here is everything that is said, chosen and typed about it. */
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { allAround, apply, edgesOn, type Face, facesOf, facing, feet, HOLES, type Hole, keepsWalks, marks, type Op, THICK } from '@/rules/home/building'
import { areaOf, within } from '@/rules/base/cells'
import type { Building, Form, OnRoof, Opening, Porch, Roof, Skin, Trim } from '@/rules/home/form'
import { floorOf, form as compile, linesOn, placing, roomsOn } from '@/rules/home/forming'
import type { House } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import { doorNames } from '@/rules/home/doornames'
import { type Floor, FLOORS, NAMES, type Point } from '@/rules/home/plan'
import { DEEPEST, PORCHES, WIDEST } from '@/rules/home/porches'
import { ROOM_ON } from '@/rules/home/roofs'
import { SKINS } from '@/rules/home/skins'
import { HIGH, keepsLevel, type Kind, KINDS as MORE, like, meantStairs, middleOf, noLevel, over, standsWrong, stairsWrong, WIDTHS } from '@/rules/home/storeys'
import { EDGES, type Edging, exits, longOf, MADE, type Made, pretended, rounded, toStreet, type Walk } from '@/rules/home/walks'
import { type Builder, builder, type Picked, remove, spun, still, type Tool, ways, whereIs } from '@/game/build/builder'
import { DOORS, FINISHES, ROOFS, WALLS } from './Craft'
import type { Drafting } from '@/game/build/drafting'
import { Colored, Length } from '@/ui/Fields'
import { useStored } from '@/engine/base/hooks'
import { Info } from '@/ui/Info'
import type { Sight } from '@/scene/homes/mockup'
import { laidOn, turned } from '@/scene/homes/roofing'
import { TraceHeld, TraceTools, useTracing } from './Trace'
import { TINTS } from '@/scene/homes/walks'
import { AboutYard, type FenceStyle, YardTools } from './Yard'
import { inYard, yardTool } from '@/game/build/yarding'

/** A home as it is, and every step on the way there and back. */
export type Book = { now: Form; past: Form[]; future: Form[]; revision: number }
type Props = { /** Which home it is. */ id: string; book: Book; stage: Drafting; head: ReactNode; items: (h: House) => Item[]; onChange: (f: Form) => void; /** Whether anything stands somewhere else than on the plan. */ rearranged: boolean; /** The lot it stands on, or would; null if nobody knows. */ lot: import('@/rules/home/plan').Point[] | null }
export type Doing = Op extends infer O ? (O extends Op ? Omit<O, 'of'> : never) : never

const same = (a: Tool, b: Tool) => a.do === b.do && (a as { hole?: Hole }).hole === (b as { hole?: Hole }).hole && (a as { on?: string }).on === (b as { on?: string }).on && (a as { how?: string }).how === (b as { how?: string }).how && (a as { kind?: Kind }).kind === (b as { kind?: Kind }).kind && !(a as { bend?: string }).bend === !(b as { bend?: string }).bend
const KEYS: Record<string, Tool> = { 1: { do: 'hand' }, 2: { do: 'wall' }, 3: { do: 'room' }, 4: { do: 'hole', hole: 'door' }, 5: { do: 'hole', hole: 'window' }, 6: { do: 'hammer' }, 7: { do: 'walk' }, 8: { do: 'part' }, 9: { do: 'on', on: 'dormer' }, 0: { do: 'on', on: 'skylight' }, t: { do: 'stairs' }, p: { do: 'paint' }, f: { do: 'fence' }, g: { do: 'gate' } }
const onRoofs = (t: Tool) => t.do === 'part' || t.do === 'on'

export function Walls({ id, book, stage, head, items, onChange, rearranged, lot }: Props) {
  const [home, setHome] = useState(book.now)
  const [tool, setTool] = useState<Tool>(book.now.buildings.some((b) => b.walls.length) ? { do: 'hand' } : { do: 'room' }) // on an empty lot the first room comes first
  const [picked, pick] = useState<Picked | null>(null)
  const [walls, setWalls] = useStored<Sight['walls']>('editor:walls', 'cut')
  const floors = FLOORS.filter((f) => home.buildings.some((b) => b.levels.some((l) => floorOf(b, l.id) === f))).toReversed() // the highest first, as in the other tabs
  const [wantedFloor, setFloor] = useState<Floor>('main')
  const floor = floors.includes(wantedFloor) ? wantedFloor : (floors.at(-1) ?? 'main')
  const [together, setTogether] = useStored('editor:together', true)
  const [alone, setAlone] = useState(false)
  const [finish, setFinish] = useStored('editor:finish', 'plank')
  const [thick, setThick] = useStored('editor:thick', THICK)
  const [skin, setSkin] = useStored<Skin | null>('editor:skin', { made: 'brick' })
  const [round, setRound] = useStored('editor:round', false)
  const [fence, setFence] = useStored<FenceStyle>('editor:fence', { kind: 'picket' })
  const [say, setSay] = useState<string | null>(null)
  const [near, setNear] = useState(false)
  // the roof makes way for whoever works under it, and comes back by itself
  const roofy = onRoofs(tool) || (!!picked && ('roof' in picked || 'on' in picked))
  const under = !roofy && (near || tool.do === 'wall' || tool.do === 'room' || tool.do === 'split' || tool.do === 'stairs' || tool.do === 'trace' || (tool.do === 'copy' && !!tool.room) || (!!picked && ('room' in picked || 'stairs' in picked)))
  const seen: Sight['walls'] = walls === 'roof' && under ? 'cut' : walls
  const problems = useMemo(() => compile(home).problems, [home])
  const hand = useRef<Builder | null>(null)
  const now = useRef({ home, tool, picked, sight: { floor, walls: seen }, how: { alone, single: !together }, finish, thick, roller: { to: skin, round }, items, rearranged, fence, lot })
  now.current = { home, tool, picked, sight: { floor, walls: seen }, how: { alone, single: !together }, finish, thick, roller: { to: skin, round }, items, rearranged, fence, lot }

  const turnTo = (f: Form) => {
    book.now = now.current.home = f
    if (!still(f, now.current.picked)) pick((now.current.picked = null))
    setHome(f)
    onChange(f)
  }
  const put = (to: Form) => {
    if (to === book.now) return
    const f = keepsWalks(book.now, to)
    book.past.push(book.now)
    book.future = []
    turnTo(f)
  }
  const back = (from: 'past' | 'future') => {
    const f = book[from].pop()
    if (!f) return
    book[from === 'past' ? 'future' : 'past'].push(book.now)
    hand.current?.forget()
    turnTo(f)
  }
  const take = (t: Tool) => { setTool(t); if (yardTool(t)) setFloor('main'); if (t.do !== 'hand') pick(null); if (onRoofs(t)) setWalls('roof') }
  const doing = useRef({ put, back, take })
  doing.current = { put, back, take }

  useEffect(() => {
    const own = builder(stage.bench, stage.site, {
      form: () => now.current.home, tool: () => now.current.tool, sight: () => now.current.sight, picked: () => now.current.picked, how: () => now.current.how, finish: () => now.current.finish, thick: () => now.current.thick, roller: () => now.current.roller, fence: () => now.current.fence, lot: () => now.current.home.site.lot ?? now.current.lot, items: (h) => now.current.items(h),
      pick: (p) => pick((now.current.picked = p)), put: (f) => doing.current.put(f), say: setSay, near: setNear, take: (t) => doing.current.take(t), rearranged: () => now.current.rearranged, rest: (hand) => (hand ? setTool({ do: 'hand' }) : now.current.picked ? pick(null) : setTool({ do: 'hand' })),
    })
    hand.current = own
    own.changed()
    stage.hide(true)
    if (process.env.NODE_ENV !== 'production') Object.assign(window, { building: { now, builder: own, bench: stage.bench } })
    return () => { stage.hide(false); own.stop(); hand.current = null; if (process.env.NODE_ENV !== 'production') Object.assign(window, { building: null }) }
  }, [stage])
  const deep = Math.min(0, ...home.buildings.flatMap((b) => b.levels.map((l) => l.floor)))
  useEffect(() => { stage.show({ floor, deep }) }, [stage, floor, deep])
  // a panel that was scrolled down comes back to what was picked, but never the page with the house on it
  useEffect(() => { if ((picked || tool.do === 'paint' || tool.do === 'copy') && matchMedia('(min-width: 761px)').matches) document.querySelector('.crafting .held')?.scrollIntoView({ block: 'nearest' }) }, [picked, tool.do])
  useEffect(() => hand.current?.changed(), [home, tool, picked, floor, seen, alone, together, finish, thick, skin, round, fence, lot])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return
      const k = e.key.toLowerCase()
      if (e.ctrlKey || e.metaKey) {
        if (k !== 'z' && k !== 'y') return
        e.preventDefault()
        return doing.current.back(k === 'y' || e.shiftKey ? 'future' : 'past')
      }
      // while a wall is drawn a number is its length
      if (KEYS[k] && !e.defaultPrevented) doing.current.take(KEYS[k])
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  const button = (t: Tool, name: string, key?: string) => <button key={name} aria-pressed={same(tool, t)} aria-keyshortcuts={key} onClick={() => take(same(tool, t) ? { do: 'hand' } : t)}>{name}{key && <kbd>{key}</kbd>}</button>
  const all = () => stage.fit(compile(home).plan)
  const does = (b: Building, op: Doing) => put(apply(home, { of: b.id, ...op } as Op))
  const colors = home.colors ?? { wall: '#e9dfcb', roof: '#3d3d42', trim: '#fffaf0', door: '#5a3526' }
  const paint = (part: 'wall' | 'roof' | 'trim' | 'door', list: string[], name: string) => (
    <div className="paints" role="group" aria-label={name}>
      <span>{name}</span>
      {list.map((c) => <button key={c} aria-label={c} aria-pressed={colors[part] === c} style={{ background: c }} onClick={() => does(home.buildings[0], { do: 'set_colors', to: { ...colors, [part]: c } })} />)}
      <Colored name={`Any color for ${name.toLowerCase()}`} value={colors[part]} onSet={(c) => does(home.buildings[0], { do: 'set_colors', to: { ...colors, [part]: c } })} />
    </div>
  )
  const twin: Twinned = (b, room) => ({
    copy: () => take({ do: 'copy', of: b.id, ...(room && { room }), flip: false, turn: 0 }),
    mirror: (k) => hand.current?.mirror(k, room ? { of: b.id, room } : { of: b.id, building: true }),
  })
  // the building that is worked on, and its storey on the floor that is shown
  const own = home.buildings.find((b) => b.id === picked?.of) ?? home.buildings[0]
  const level = own.levels.find((l) => floorOf(own, l.id) === floor)
  const tracing = useTracing({ stage, home: id, floor, high: level?.floor ?? 0, mid: heartOf(home), tool, take, open: seen !== 'roof' })
  const full = noLevel(home, own.id, 'above')
  const add = (where: 'above' | 'below', copy = false) => { does(own, { do: 'add_level', where, copy }); pick(null); setFloor(where === 'above' ? 'up' : 'base') }
  const touch = matchMedia('(pointer: coarse)').matches
  /** What a tool says that has no panel of its own. */
  const brief = !!say && !picked && !['hand', 'copy', 'stairs', 'building', 'wall', 'fence', 'paint'].includes(tool.do)
  const roofs = home.buildings.flatMap((b) => b.roofs.map((r) => ({ b, r })))
  return (
    <aside className="crafting">
      {head}
      <p role="status">{!home.buildings.some((b) => b.walls.length) && tool.do === 'room' && !say?.includes('′') ? `Nothing stands here yet. ${touch ? 'Drag a finger' : 'Hold the button and drag'} across the grass to draw the first room. The side near you faces the street. Or trace a floor plan, further down.` : say ?? (tool.do === 'hand' ? 'Take hold of a wall, a corner, a door or a window, and drag it.' : ' ')}</p>
      <div className="row">
        <button disabled={!book.past.length} onClick={() => back('past')}>Undo</button>
        <button disabled={!book.future.length} onClick={() => back('future')}>Redo</button>
        <Info about="building">
          <p>Whatever is attached follows: rooms, doors, furniture at the wall, the floor above, the porch and the roof. Nothing is lost, for every step can be undone.</p>
          {touch ? <>
          <p>Drag the grass to turn the view, with two fingers to move it or come closer. Tap something to take hold of it, and drag it. What it can do is in the panel.</p>
          <p>With the roof on, tap it. Its knobs make it steeper, let it hang over further, raise it or turn it. It gets out of the way by itself when you come close or work on a room.</p>
          <p>A wall or a fence goes corner by corner. Tap the last corner again to end it. A fence goes through no wall and past every door, with a gate at a walk and a gap at the driveway.</p>
          <p>Lengths are read as people write them: 12′ 6″, 12.5 or 3.8 m.</p>
          </> : <>
          <p><b>Alt</b> stops things from falling into place. <b>Shift</b> moves only the piece you hold: a wall leaves a step behind, and a corner needn’t stay square.</p>
          <p>Drag the grass to turn the view, right-drag or <b>W A S D</b> to move it. <b>[</b> and <b>]</b> go through all there is, the arrows move it, <b>Delete</b> takes it away.</p>
          <p>With the roof on, click it to take hold of it. Its knobs make it steeper, let it hang over further, raise it or turn it, and so do the arrows and <b>R</b>. It gets out of the way by itself when you come close or work on a room.</p>
          <p>Stairs fall into place against the walls. <b>R</b> turns them, and buildings too. A building that is picked goes along with any part of it you drag.</p>
          <p><b>C</b> copies the room or building that is picked, with all that is in it. While you carry it, <b>R</b> turns it and <b>M</b> flips it. <b>M</b> on one that stands changes its left and right, <b>Shift M</b> its front and back.</p>
          <p>A fence goes corner by corner, by itself through no wall and past every door. Where a walk goes through it gets a gate, and a gap at the driveway. Push a stretch and the ones beside it follow; with <b>Shift</b> it bends there. <b>R</b> makes a gate open the other way.</p>
          <p>Lengths are read as people write them: 12′ 6″, 12.5 or 3.8 m. While you draw a wall or a fence, just type how long it should be.</p>
          </>}
        </Info>
      </div>
      {floors.length > 1 && <div className="choice" role="group" aria-label="Floor">{floors.map((f) => <button key={f} aria-pressed={f === floor} onClick={() => { setFloor(f); pick(null) }}>{NAMES[f]}</button>)}</div>}
      <div className="choice" role="group" aria-label="How the walls are shown">
        {([['cut', 'Cut walls'], ['up', 'Whole walls'], ['roof', 'With roof']] as const).map(([k, name]) => <button key={k} aria-pressed={walls === k} onClick={() => { setWalls(k); if (k === 'roof' && near) all() }}>{name}</button>)}
      </div>
      {walls === 'roof' && under && <p>The roof makes way while you work under it.</p>}
      {home.model && <p className="hint">This is the house inside your model. New doors and windows go through it, and rooms have to stay within it.</p>}
      <div className="row"><button onClick={() => stage.fit(compile(home).plan, true)}>From above</button><button onClick={all}>At an angle</button></div>
      {problems.length > 0 && (
        <div className="toobig" role="group" aria-label="To put right">
          <p><b>To put right before anybody can live in it</b></p>
          {problems.map((p, i) => {
            const w = whereIs(home, p.at)
            const b = home.buildings.find((o) => o.id === w?.of)
            const f = b && w ? floorOf(b, w.level) : null
            return <button key={i} className="textish" onClick={() => { if (f) setFloor(f); setTool({ do: 'hand' }); if (w?.pick && ('roof' in w.pick || 'on' in w.pick)) setWalls('roof'); pick(w?.pick ?? null) }}>{b?.rooms.find((r) => r.id === p.at)?.name && `${b.rooms.find((r) => r.id === p.at)!.name}: `}{p.say}{f && `, ${NAMES[f].toLowerCase()}`}</button>
          })}
        </div>
      )}
      {picked && still(home, picked) && <About key={JSON.stringify(picked)} {...{ home, picked, does, twin, take }} lot={home.site.lot ?? lot} gone={() => { pick(null); put(remove(home, picked)) }} />}
      {tool.do === 'copy' && <section className="piece held">
        <h2>Copy {tool.room ? (home.buildings.find((b) => b.id === tool.of)?.rooms.find((r) => r.id === tool.room)?.name ?? 'the room') : `the ${called_(home.buildings.find((b) => b.id === tool.of))}`}</h2>
        <p>{say ?? (tool.room ? 'It comes with its doors, windows, paint and furniture. Put it at another room, and they share the wall.' : 'It comes with everything in it.')}</p>
        <div className="row"><button onClick={() => setTool({ ...tool, turn: (tool.turn + 90) % 360 })}>Turn it</button><button aria-pressed={tool.flip} onClick={() => setTool({ ...tool, flip: !tool.flip })}>Flip it</button><button onClick={() => setTool({ do: 'hand' })}>Never mind</button></div>
      </section>}
      {(tool.do === 'stairs' || tool.do === 'building') && <section className="piece held">
        <h2>{tool.do === 'stairs' ? (tool.bend ? 'Stairs around a corner' : 'Stairs') : MORE[tool.kind].name}</h2>
        <p>{say}</p>
        {tool.do === 'stairs' && floors.length === 1 && !full && <button className="primary wide" onClick={() => { does(own, { do: 'add_level', where: 'above', copy: false }); setFloor('main') }}>Add a floor above</button>}
        <div className="row"><button onClick={() => hand.current?.spin()}>Turn {tool.do === 'stairs' ? 'them' : 'it'}</button>{tool.do === 'stairs' && tool.bend && <button onClick={() => setTool({ do: 'stairs', bend: tool.bend === 'left' ? 'right' : 'left' })}>The other way around</button>}<button onClick={() => setTool({ do: 'hand' })}>Never mind</button></div>
      </section>}
      {(tool.do === 'wall' || tool.do === 'fence') && <section className="piece held">
        <h2>{tool.do === 'wall' ? 'Walls' : 'Fence'}</h2>
        <p>{say}</p>
        <div className="row"><button onClick={() => setTool({ do: 'hand' })}>That’s all of it</button></div>
      </section>}
      <TraceHeld t={tracing} />
      {brief && <section className="piece held brief"><p>{say}</p></section>}
      {tool.do === 'paint' && <section className="piece held">
        <h2>Paint a wall</h2>
        <p>It paints the side of a wall that you see, up to the next corner.</p>
        <Coat skin={skin} set={setSkin} />
        <label><input type="checkbox" checked={round} onChange={(e) => setRound(e.target.checked)} /> The whole room at once, or the whole outside</label>
      </section>}

      <h2>Build</h2>
      <div className="tools">
        {button({ do: 'hand' }, 'Move', '1')}
        {button({ do: 'hammer' }, 'Knock down', '6')}
        {button({ do: 'wall' }, 'Wall', '2')}
        {button({ do: 'room' }, 'Room', '3')}
        {button({ do: 'split' }, 'Divide a wall')}
        {button({ do: 'walk' }, 'Walk to a door', '7')}
        {button({ do: 'paint' }, 'Paint a wall', 'P')}
        {(Object.keys(HOLES) as Hole[]).map((h) => button({ do: 'hole', hole: h }, HOLES[h].name, { door: '4', window: '5' }[h as string]))}
      </div>
      {(tool.do === 'wall' || tool.do === 'room') && <div className="sizes">
        <Length name="Thickness" value={thick} least={0.1} most={4} onSet={setThick} />
        <label>New floors<select value={finish} onChange={(e) => setFinish(e.target.value)}>{Object.entries(FINISHES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>
      </div>}
      {floors.length > 1 && <label><input type="checkbox" checked={together} onChange={(e) => setTogether(e.target.checked)} /> Outer walls go together on all floors</label>}
      <label><input type="checkbox" checked={alone} onChange={(e) => setAlone(e.target.checked)} /> Move only the piece I hold</label>

      {tool.do === 'walk' && <>
        <p>{home.site.walks ? 'Every walk goes along with the door it starts at.' : 'These came by themselves. Change one, and all of them are yours.'}</p>
        {home.site.walks && <button onClick={() => { pick(null); does(home.buildings[0], { do: 'usual_walks' }) }}>Back to the ones it has by itself</button>}
      </>}

      <TraceTools t={tracing} />

      <h2>Floors and stairs</h2>
      <div className="tools">
        {button({ do: 'stairs' }, 'Stairs', 'T')}
        {button({ do: 'stairs', bend: 'right' }, 'Around a corner')}
        <button disabled={!!full} onClick={() => add('above')}>Add a floor</button>
        <button disabled={!!full} onClick={() => add('above', true)}>Copy this floor up</button>
        <button disabled={!!noLevel(home, own.id, 'below')} onClick={() => add('below')}>Dig a basement</button>
      </div>
      {full && <p>{full}.</p>}
      {level && <>
        <div className="sizes two">
          <label>{home.buildings.length > 1 ? `Floor of the ${(own.name ?? 'house').toLowerCase()}` : 'This floor'}<input type="text" key={level.id + level.name} defaultValue={level.name ?? NAMES[floor]} maxLength={40} onBlur={(e) => { const name = e.target.value.trim(); if (name && name !== (level.name ?? NAMES[floor])) does(own, { do: 'set_level', level: level.id, to: { name } }) }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
          <Length name="Ceiling" value={level.height} least={HIGH[0]} most={HIGH[1]} onSet={(height) => does(own, { do: 'set_level', level: level.id, to: { height } })} />
        </div>
        {!keepsLevel(own, level.id) && <div className="row"><button onClick={() => { pick(null); does(own, { do: 'remove_level', level: level.id }); setFloor('main') }}>Take this floor away</button></div>}
      </>}

      <h2>More buildings</h2>
      <div className="tools">
        {(Object.keys(MORE) as Kind[]).map((kind) => button({ do: 'building', kind }, MORE[kind].name))}
      </div>
      {home.buildings[0].walls.length > 0 && <Twin name={called_(home.buildings[0])} {...twin(home.buildings[0])} />}
      {home.buildings.length > 1 && <div className="tools" role="group" aria-label="Buildings on the lot">
        {home.buildings.slice(1).map((b) => <button key={b.id} aria-pressed={!!picked && 'building' in picked && picked.of === b.id} onClick={() => { setTool({ do: 'hand' }); setFloor('main'); pick({ of: b.id, building: true }) }}>Move the {(b.name ?? b.id).toLowerCase()}</button>)}
      </div>}

      <YardTools {...{ home, tool, button, fence, setFence, put }} lot={home.site.lot ?? lot} pick={(p) => { setTool({ do: 'hand' }); setFloor('main'); pick(p) }} />

      <h2>Roof</h2>
      <div className="tools">
        {button({ do: 'part' }, 'Roof for a part', '8')}
        {button({ do: 'on', on: 'dormer' }, 'Dormer', '9')}
        {button({ do: 'on', on: 'skylight' }, 'Skylight', '0')}
      </div>
      {roofs.length > 0 && <div className="tools">
        {roofs.map(({ b, r }) => { const p: Picked = { of: b.id, roof: r.id }; return <button key={b.id + r.id} aria-pressed={!!picked && 'roof' in picked && picked.of === b.id && picked.roof === r.id} onClick={() => { setTool({ do: 'hand' }); setWalls('roof'); pick(p) }}>{called(home, b, r)}</button> })}
      </div>}
      <h2>Paint</h2>
      {paint('wall', WALLS, 'Outside walls')}
      {paint('roof', ROOFS, 'Roof')}
      {paint('trim', TRIMS, 'Frames and boards')}
      {paint('door', DOORS, 'Doors')}
      <h2>Boards on the outside</h2>
      <Boards trim={own.trim ?? {}} set={(to) => does(own, { do: 'set_trim', to })} />
    </aside>
  )
}
/** The middle of the house on its lot, or of the lot while nothing stands there. */
function heartOf(f: Form): Point {
  const b = f.buildings[0]
  const all = b?.walls.length ? Object.values(b.corners).map(placing(b).put) : (f.site.lot ?? [])
  const mid = (k: 0 | 1) => (Math.min(...all.map((p) => p[k])) + Math.max(...all.map((p) => p[k]))) / 2
  return all.length ? [mid(0), mid(1)] : [0, 0]
}
type Twinned = (b: Building, room?: string) => { copy: () => void; mirror: (k: 0 | 1) => void }
const called_ = (b?: Building) => (b?.name ?? 'house').toLowerCase()
/** The same once more, or the other way around. */
function Twin({ name, copy, mirror }: { name?: string } & ReturnType<Twinned>) {
  return <div className="row" role="group" aria-label="Copy and mirror"><button aria-keyshortcuts="C" onClick={copy}>Copy {name ? `the ${name}` : 'it'}</button><button aria-keyshortcuts="M" onClick={() => mirror(0)}>Swap left and right</button><button aria-keyshortcuts="Shift+M" onClick={() => mirror(1)}>Swap front and back</button></div>
}
/** What a side of a wall is made of and painted. null: like the rest. */
function Coat({ skin, set }: { skin: Skin | null; set: (to: Skin | null) => void }) {
  const usual = (skin?.made && SKINS[skin.made].color) ?? '#ffffff'
  return (
    <>
      <div className="sizes"><label>Made of<select value={skin?.made ?? ''} onChange={(e) => set(e.target.value ? { ...skin, made: e.target.value as NonNullable<Skin['made']> } : skin?.color ? { color: skin.color } : null)}>
        <option value="">Like the rest</option>{Object.entries(SKINS).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}
      </select></label></div>
      <div className="paints" role="group" aria-label="Its color">
        <span>Its color</span>
        <button aria-label="The usual one" aria-pressed={!skin?.color} className="bare" onClick={() => set(skin?.made ? { made: skin.made } : null)} />
        {COATS.map((c) => <button key={c} aria-label={c} aria-pressed={skin?.color === c} style={{ background: c }} onClick={() => set({ ...skin, color: c })} />)}
        <Colored name="Any color for it" value={skin?.color ?? usual} onSet={(c) => set({ ...skin, color: c })} />
      </div>
    </>
  )
}
/** Both sides of a wall that is picked. */
function Sides({ b, at, level, does }: { b: Building; at: Face['at']; level: Building['levels'][number]; does: (b: Building, op: Doing) => void }) {
  const both = facesOf(b, level).filter((s) => s.at.wall === at.wall && s.at.i === at.i)
  const [side, setSide] = useState<Face['side']>(() => (both.find((s) => !s.room) ?? both[0]).side)
  const now = both.find((s) => s.side === side)!
  const name = (s: (typeof both)[number]) => (s.room ? (b.rooms.find((r) => r.id === s.room)?.name ?? 'Room') : 'Outside')
  const skin = b.walls.find((w) => w.id === at.wall)![side] ?? null
  const coat = (to: Skin | null, sides: Face[] = [{ at, side }]) => does(b, { do: 'paint_wall', sides, to })
  return (
    <div role="group" aria-label="Its two sides">
      <h3>On its sides</h3>
      <div className="choice">{both.map((s) => <button key={s.side} aria-pressed={s.side === side} onClick={() => setSide(s.side)}>{name(s)}{both.every((o) => name(o) === name(s)) && ` ${s.side}`}</button>)}</div>
      <Coat skin={skin} set={(to) => coat(to)} />
      <div className="row"><button onClick={() => coat(skin, allAround(b, { at, side }))}>{now.room ? 'All around this room' : 'All of the outside'}</button></div>
    </div>
  )
}
const COATS = ['#fffaf0', '#efe3c8', '#e6c797', '#b4d0dc', '#3f69a8', '#b9d3a4', '#5f8f45', '#e8a48c', '#a65443', '#6d58a0', '#2f3440']
const TRIMS = ['#fffaf0', '#ffffff', '#f4e6ca', '#dcc6a4', '#7d6455', '#2f3440']
/** What is on the walls of a building. */
function Boards({ trim, set }: { trim: Trim; set: (to: Trim) => void }) {
  const check = (k: 'corners' | 'foot' | 'band', name: string) => <label><input type="checkbox" checked={!!trim[k]} onChange={(e) => set({ [k]: e.target.checked })} /> {name}</label>
  return (
    <>
      <label>Windows and doors<select value={trim.windows ?? ''} onChange={(e) => set({ windows: (e.target.value || undefined) as Trim['windows'] })}><option value="">Plain</option><option value="boards">Framed</option><option value="shutters">Framed, with shutters</option></select></label>
      {check('corners', 'At the corners')}
      {check('band', 'Between the floors')}
      {check('foot', 'A foot of stone')}
    </>
  )
}
/** What stands in front of a door. */
function Before({ b, o, does }: { b: Building; o: Opening; does: (b: Building, op: Doing) => void }) {
  const s = facing(b, o)
  if (!s) return null
  const p = o.porch
  const set = (to: Extract<Op, { do: 'set_porch' }>['to']) => does(b, { do: 'set_porch', opening: o.id, to })
  const roof = p && (p.roof ?? !!PORCHES[p.kind].roof)
  const high = (b.levels.find((l) => l.id === b.walls.find((w) => w.id === o.wall)!.level)?.floor ?? 0) - 0.05
  return (
    <div role="group" aria-label="In front of it">
      <h3>In front of it</h3>
      <div className="choice">
        {([null, ...Object.keys(PORCHES)] as (Porch['kind'] | null)[]).map((k) => <button key={k ?? 'none'} aria-pressed={(p?.kind ?? null) === k} onClick={() => k !== (p?.kind ?? null) && set(k && { kind: k })}>{k ? PORCHES[k].name : 'Nothing'}</button>)}
      </div>
      {p && <>
        <div className="sizes">
          <Length name="Its width" value={s.u1 - s.u0} least={o.width} most={Math.min(WIDEST, s.left + s.right_)} onSet={(width) => set({ width })} />
          <Length name="How far out" value={s.deep} least={DEEPEST[0]} most={DEEPEST[1]} onSet={(depth) => set({ depth })} />
          <label>Made of<select value={p.made ?? PORCHES[p.kind].made} onChange={(e) => set({ made: e.target.value as Porch['made'] })}><option value="wood">Wood</option><option value="stone">Stone</option><option value="brick">Brick</option></select></label>
          {p.kind !== 'step' && <label>Steps go<select value={p.down ?? 'front'} onChange={(e) => set({ down: e.target.value as Porch['down'] })}><option value="front">Forward</option><option value="left">To the left</option><option value="right">To the right</option></select></label>}
          {roof && <label>Its roof<select value={p.top ?? ''} onChange={(e) => set({ top: (e.target.value || null) as Porch['top'] | null })}><option value="">As it fits</option><option value="gable">Gabled</option><option value="shed">Lean-to</option></select></label>}
        </div>
        {p.kind !== 'step' && <label><input type="checkbox" checked={p.rails ?? (p.kind === 'porch' || high > 2)} onChange={(e) => set({ rails: e.target.checked })} /> Railings</label>}
        {p.kind !== 'step' && <label><input type="checkbox" checked={!!roof} onChange={(e) => set({ roof: e.target.checked })} /> A roof on posts</label>}
      </>}
    </div>
  )
}
const KINDS: Record<Roof['kind'], string> = { gable: 'Gabled', hip: 'Hipped', shed: 'Lean-to', flat: 'Flat', none: 'No roof', faces: 'Drawn by hand' }
const COVERED: Record<NonNullable<Roof['made']>, string> = { shingles: 'Shingles', tiles: 'Tiles', metal: 'Metal', planks: 'Planks' }
/** What to call a roof: its kind, and where it is if there are more like it. */
function called(home: Form, b: Building, r: Roof) {
  const all = home.buildings.flatMap((o) => o.roofs.map((e) => ({ o, e })))
  const same = all.filter(({ e }) => e.kind === r.kind)
  return `${KINDS[r.kind]}${same.length > 1 ? ` ${same.findIndex(({ o, e }) => o === b && e === r) + 1}` : ''}`
}
/** A roof that is picked. */
function Over({ home, b, r, does, out }: { home: Form; b: Building; r: Roof; does: (b: Building, op: Doing) => void; out: ReactNode }) {
  const set = (to: Extract<Op, { do: 'set_roof' }>['to']) => does(b, { do: 'set_roof', roof: r.id, to })
  if (r.kind === 'faces') return <section className="piece held"><h2>Roof</h2><p>This one was drawn by hand. It stays as it is when walls move.</p><div className="row"><button onClick={() => set({ follow: true })}>Give it one that follows</button>{out}</div></section>
  const laid = laidOn(b).get(r.id)
  const sloped = r.kind !== 'flat' && r.kind !== 'none'
  const turn = turned(b, r.id)
  const whole = !r.corners
  return (
    <section className="piece held">
      <h2>{called(home, b, r)}</h2>
      <p>{r.kind === 'none' ? 'Nothing is over this part.' : whole ? 'It goes over everything that has no roof of its own, wherever the walls go.' : 'It belongs to one part of the house, and goes with its walls.'}{laid?.least !== undefined && sloped && ` It is less steep than you asked for, ${+laid.least.toFixed(1)} in 12, so that it stays under the storey above.`}</p>
      <div className="sizes">
        <label>Kind<select value={r.kind} onChange={(e) => set({ kind: e.target.value as 'hip' })}>{(['gable', 'hip', 'shed', 'flat', 'none'] as const).map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}</select></label>
        {sloped && <label>Pitch, in 12<input type="number" min={1} max={24} step={0.5} value={r.pitch ?? 0} onChange={(e) => +e.target.value >= 1 && +e.target.value <= 24 && set({ pitch: +e.target.value })} /></label>}
        {r.kind !== 'none' && <Length name="Overhang" value={Math.max(...[r.eave ?? 0].flat())} most={6} onSet={(eave) => set({ eave })} />}
        {r.kind !== 'none' && <Length name="Raised by" value={r.up && r.up > 0.1 ? r.up : 0} most={12} onSet={(up) => set({ up: up || null })} />}
        {r.kind !== 'none' && <label>Made of<select value={r.made ?? ''} onChange={(e) => set({ made: (e.target.value || null) as Roof['made'] | null })}><option value="">Like the house</option>{Object.entries(COVERED).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>}
        {r.kind === 'shed' && <label>Slopes to the<select value={r.falls ?? ''} onChange={(e) => set({ falls: (e.target.value || null) as Roof['falls'] | null })}><option value="">Away by itself</option>{(['back', 'right', 'front', 'left'] as const).map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}</select></label>}
      </div>
      {r.kind !== 'none' && <>
        <div className="paints" role="group" aria-label="Color of this roof">
          <span>Color of this roof</span>
          {ROOFS.map((c) => <button key={c} aria-label={c} aria-pressed={r.color === c} style={{ background: c }} onClick={() => set({ color: r.color === c ? null : c })} />)}
          <Colored name="Any color for this roof" value={r.color ?? home.colors?.roof ?? '#3d3d42'} onSet={(color) => set({ color })} />
        </div>
        {sloped && <label><input type="checkbox" checked={!!r.gutters} onChange={(e) => set({ gutters: e.target.checked })} /> Gutters along the eaves</label>}
      </>}
      <div className="row">
        {turn && <button onClick={() => { const { of: _, ...op } = turn; does(b, op as Doing) }}>{r.kind === 'shed' ? 'Slope another way' : 'Turn the ridge'}</button>}
        {r.color && <button onClick={() => set({ color: null })}>Color of the house</button>}
        {r.kind !== 'none' && (whole ? out : <button onClick={() => does(b, { do: 'remove_roof', roof: r.id })}>Join the house roof</button>)}
      </div>
    </section>
  )
}
/** A dormer or a skylight that is picked. */
function Standing({ b, o, does, out }: { b: Building; o: OnRoof; does: (b: Building, op: Doing) => void; out: ReactNode }) {
  const set = (to: Partial<Omit<OnRoof, 'id' | 'kind'>>) => does(b, { do: 'set_on', on: o.id, to })
  const most = ROOM_ON[o.kind]
  return (
    <section className="piece held">
      <h2>{o.kind === 'dormer' ? 'Dormer' : 'Skylight'}</h2>
      <p>Drag it anywhere on the roof. It goes with the walls under it.</p>
      <div className="sizes">
        <Length name="Width" value={o.width} least={most.width[0]} most={most.width[1]} onSet={(width) => set({ width })} />
        <Length name={o.kind === 'dormer' ? 'Height of its front' : 'Length'} value={o.high} least={most.high[0]} most={most.high[1]} onSet={(high) => set({ high })} />
        {o.kind === 'dormer' && <label>Its roof<select value={o.top ?? 'gable'} onChange={(e) => set({ top: e.target.value as 'shed' })}><option value="gable">Gabled</option><option value="shed">Sloping forward</option></select></label>}
      </div>
      <div className="row"><button onClick={() => does(b, { do: 'add_on', roof: b.roofs.find((r) => r.on?.includes(o))!.id, on: { kind: o.kind, at: beside(b, o), width: o.width, high: o.high, ...(o.top && { top: o.top }) } })}>Another one beside it</button>{out}</div>
    </section>
  )
}
/** The next free spot in its row. */
function beside(b: Building, o: OnRoof): OnRoof['at'] {
  const roof = b.roofs.find((r) => r.on?.includes(o))!
  const plane = laidOn(b).get(roof.id)?.faces.find(([q]) => within(q, o.at))?.[1]
  const k = plane && Math.abs(plane[1]) > Math.abs(plane[2]) ? 1 : 0
  const step = o.width + (o.kind === 'dormer' ? 3 : 1.5)
  const tries = [1, -1, 2, -2, 3, -3, 4, -4].map((n): OnRoof['at'] => (k ? [o.at[0], o.at[1] + n * step] : [o.at[0] + n * step, o.at[1]]))
  const rings = laidOn(b).get(roof.id)?.rings ?? []
  return tries.find((p) => !roof.on!.some((e) => Math.hypot(e.at[0] - p[0], e.at[1] - p[1]) < step - 0.1) && rings.some((q) => [-1, 1].every((s) => within(q, k ? [p[0], p[1] + (s * step) / 2] : [p[0] + (s * step) / 2, p[1]])))) ?? tries[0]
}
/** A walk that is picked. */
function Way({ home, b, w, does, out }: { home: Form; b: Building; w: Walk; does: (b: Building, op: Doing) => void; out: ReactNode }) {
  const set = (to: Partial<Omit<Walk, 'id'>>) => does(b, { do: 'set_walk', walk: w.id, to })
  const long = longOf(rounded(w.path, w.round ?? 0).line)
  const door = typeof w.from === 'object' && 'door' in w.from ? w.from.door : null
  /** The shortest way from its door around everything that stands there. */
  const find = () => {
    const { plan } = compile(home)
    const e = exits(plan).find((o) => o.name === door)
    const way = e && toStreet(plan, e.at, e.out, pretended(plan), w.width)
    if (way) set({ path: way.path, to: 'street' })
  }
  return (
    <section className="piece held">
      <h2>{door ? `Walk to the ${(doorNames(compile(home).plan).get(door) ?? door).toLowerCase()}` : 'Walk'}</h2>
      <p>{feet(long)} long{w.to === 'street' && ', up to the street wherever that is'}. Drag it anywhere to bend it, or its edge to make it wider.</p>
      <div className="sizes">
        <label>Made of<select value={w.made} onChange={(e) => set({ made: e.target.value as Made, color: undefined })}>{Object.entries(MADE).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>
        {w.made !== 'stones' && <label>Edging<select value={w.edge ?? (w.made === 'gravel' ? 'steel' : 'none')} onChange={(e) => set({ edge: e.target.value as Edging })}>{Object.entries(EDGES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>}
        <Length name="Width" value={w.width} least={1} most={16} onSet={(width) => set({ width })} />
        <label>Corners<select value={!w.round ? 0 : w.round < 4 ? 2.5 : w.round < 8 ? 5 : 10} onChange={(e) => set({ round: +e.target.value })}><option value={0}>Mitered</option><option value={2.5}>Eased</option><option value={5}>Round</option><option value={10}>Wide curves</option></select></label>
        <label>Color<Colored name="Color of this walk" value={w.color ?? TINTS[w.made]} onSet={(color) => set({ color })} /></label>
      </div>
      <div className="row">{door && <button onClick={find}>Find the shortest way</button>}{out}</div>
    </section>
  )
}
/** Stairs that are picked. */
function Climb({ home, b, id, does, out }: { home: Form; b: Building; id: string; does: (b: Building, op: Doing) => void; out: ReactNode }) {
  const s = b.stairs.find((o) => o.id === id)!
  const [why, setWhy] = useState<string | null>(null)
  const now = s.to === s.level ? null : stairsWrong(b, s, id)
  const next = over(b, s.level)
  const set = (to: Extract<Op, { do: 'set_stairs' }>['to']) => {
    const op = { do: 'set_stairs', stairs: id, to } as const
    const then = apply(home, { of: b.id, ...op }).buildings.find((o) => o.id === b.id)!
    const no = stairsWrong(then, then.stairs.find((o) => o.id === id)!, id)
    // what was wrong before may be put right in steps
    setWhy(no && !now ? no : null)
    if (!no || now) does(b, op)
  }
  const [after, setAfter] = useState<number | null>(null)
  const landed = () => { if (after !== null && s.bend && after !== s.bend.after) set({ bend: { to: s.bend.to, after } }); setAfter(null) }
  /** Where they stand there may be no room for it, and right beside it there is. */
  const bend = (to: 'left' | 'right' | null) => {
    if ((s.bend?.to ?? null) === to) return
    const at = meantStairs(b, s.level, middleOf(s), null, { ...like(s), bend: to ? { to, after: s.bend?.after ?? Math.ceil(s.steps / 2) } : undefined }, id)
    const same = meantStairs(b, s.level, middleOf(s), s.turn, { ...like(s), bend: to ? { to, after: s.bend?.after ?? Math.ceil(s.steps / 2) } : undefined }, id)
    const best = same && !same.wrong ? same : at
    if (!best || best.wrong) return setWhy(best?.wrong ?? 'There is no room for that here')
    does(b, { do: 'set_stairs', stairs: id, to: { bend: best.stairs.bend ?? null, turn: best.stairs.turn, at: middleOf(best.stairs) } })
    setWhy(null)
  }
  const turn = () => {
    const to = spun(home, b, id)
    if (typeof to === 'string') return setWhy(to)
    const o = to.buildings.find((e) => e.id === b.id)!.stairs.find((e) => e.id === id)!
    does(b, { do: 'set_stairs', stairs: id, to: { turn: o.turn, at: middleOf(o) } })
    setWhy(null)
  }
  return (
    <section className="piece held">
      <h2>Stairs</h2>
      <div className="choice" role="group" aria-label="Which way they go">
        {([[null, 'Straight'], ['left', 'To the left'], ['right', 'To the right']] as const).map(([to, name]) => <button key={name} aria-pressed={(s.bend?.to ?? null) === to} onClick={() => bend(to)}>{name}</button>)}
      </div>
      <p>{s.steps} steps{next && `, up to ${(next.name ?? 'the next floor').toLowerCase()}`}. The opening above goes along with them.</p>
      {(why ?? now) && <p role="alert"><b>{why ?? now}.</b></p>}
      <div className="sizes">
        <Length name="Width" value={s.width} least={WIDTHS[0]} most={WIDTHS[1]} onSet={(width) => set({ width })} />
        <Length name="Length" value={s.length} least={s.steps * 0.6} most={s.steps * 1.4} onSet={(length) => set({ length })} />
      </div>
      {s.bend && <label>Steps before the landing<input type="range" min={1} max={s.steps - 1} value={after ?? s.bend.after} aria-valuetext={`${after ?? s.bend.after} of ${s.steps}`} onChange={(e) => setAfter(+e.target.value)} onPointerUp={landed} onKeyUp={landed} onBlur={landed} /></label>}
      <div className="row"><button onClick={turn}>Turn them</button>{out}</div>
    </section>
  )
}
/** A whole building that is picked. */
function Whole({ home, b, does, out, twin }: { twin: ReactNode; home: Form; b: Building; does: (b: Building, op: Doing) => void; out: ReactNode }) {
  const [why, setWhy] = useState<string | null>(null)
  const turn = (by: number) => {
    const op = { do: 'set_building', to: { turn: b.turn + by } } as const
    const no = standsWrong(apply(home, { of: b.id, ...op }), b.id)
    setWhy(no)
    if (!no) does(b, op)
  }
  const wrong = why ?? standsWrong(home, b.id)
  return (
    <section className="piece held">
      <h2>{b.name ?? 'Building'}</h2>
      <p>Drag it anywhere on the lot, with everything in it. Click a part of it to change only that.</p>
      {wrong && <p role="alert"><b>{wrong}.</b></p>}
      <label>Name<input type="text" defaultValue={b.name ?? ''} maxLength={40} onBlur={(e) => { const name = e.target.value.trim(); if (name && name !== b.name) does(b, { do: 'set_building', to: { name } }) }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      <div className="row"><button onClick={() => turn(90)}>Turn it</button><button onClick={() => turn(15)}>A little</button>{out}</div>
      {twin}
    </section>
  )
}
/** What is picked, with everything about it that can be typed. */
function About({ home, picked, does, gone, twin, take, lot }: { take: (t: Tool) => void; lot: import('@/rules/home/plan').Point[] | null; twin: Twinned; home: Form; picked: Picked; does: (b: Building, op: Doing) => void; gone: () => void }) {
  const b = home.buildings.find((o) => o.id === picked.of)!
  const out = <button onClick={gone}>Take it away</button>
  if (inYard(picked)) return <AboutYard {...{ home, picked, take, out, lot }} does={(op) => does(b, op)} />
  if ('opening' in picked) {
    const o = b.openings.find((e) => e.id === picked.opening)!
    const w = b.walls.find((e) => e.id === o.wall)!
    const set = (to: Extract<Op, { do: 'set_opening' }>['to']) => does(b, { do: 'set_opening', opening: o.id, to })
    const m = marks(b, w.path)
    const i = Math.max(0, m.findLastIndex((n) => n <= o.at))
    const left = o.at - o.width / 2 - m[i]
    const hole: Hole = o.kind === 'door' ? ((o.doors?.length ?? 1) > 1 ? 'double' : 'door') : o.kind === 'window' ? 'window' : o.kind
    const called = o.doors && doorNames(compile(home).plan)
    return (
      <section className="piece held">
        <h2>{(o.doors?.[0] && (called?.get(o.doors[0].name) ?? o.doors[0].name)) ?? HOLES[hole].name}</h2>
        <div className="sizes">
          <label>Kind<select value={hole} onChange={(e) => set({ hole: e.target.value as Hole })}>{(Object.keys(HOLES) as Hole[]).filter((h) => h !== 'wide').map((h) => <option key={h} value={h}>{HOLES[h].name}</option>)}</select></label>
          <Length name="Width" value={o.width} least={1} most={40} onSet={(width) => set({ width })} />
          <Length name="From the corner" value={left} onSet={(n) => does(b, { do: 'move_opening', opening: o.id, wall: w.id, from: m[i] + n + o.width / 2 })} />
          {o.kind === 'window' && <Length name="Above the floor" value={o.sill ?? b.usual.sill} most={(o.head ?? b.usual.head) - 0.5} onSet={(sill) => set({ sill })} />}
          <Length name="Up to" value={o.head ?? (o.kind === 'window' || o.kind === 'slider' ? b.usual.head : b.usual.door)} least={(o.sill ?? 0) + 0.5} most={b.levels.find((l) => l.id === w.level)!.height} onSet={(head) => set({ head })} />
        </div>
        <Before {...{ b, o, does }} />
        <div className="row">{o.doors && <><button onClick={() => set({ hinge: true })}>Hinge on the other side</button><button onClick={() => set({ swing: true })}>Open the other way</button><button aria-pressed={!!o.doors[0]?.jammed} onClick={() => set({ jammed: !o.doors![0]?.jammed })}>Jammed</button></>}{out}</div>
      </section>
    )
  }
  if ('room' in picked) {
    const r = b.rooms.find((e) => e.id === picked.room)!
    const level = b.levels.find((l) => l.id === r.level)!
    const cell = roomsOn(b, level).rooms.find((s) => s.room.id === r.id)?.cell
    const set = (to: Extract<Op, { do: 'set_room' }>['to']) => does(b, { do: 'set_room', room: r.id, to })
    const [xs, zs] = [cell?.outline.map((p) => p[0]) ?? [0], cell?.outline.map((p) => p[1]) ?? [0]]
    const size = [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)]
    /** The wall at its right, or at its front, goes until it is that wide. */
    const resize = (k: 0 | 1, n: number) => {
      const most = Math.max(...(k ? zs : xs))
      const e = edgesOn(b, level.id).find((o) => [o.a, o.b].every((c) => Math.abs(b.corners[c][k] - most) < 0.02 && cell!.outline.some((p, i) => { const q = cell!.outline[(i + 1) % cell!.outline.length]; const [s, t, v] = [p[1 - k], q[1 - k], b.corners[c][1 - k]]; return Math.abs(p[k] - most) < 0.02 && Math.abs(q[k] - most) < 0.02 && v > Math.min(s, t) - 0.02 && v < Math.max(s, t) + 0.02 })))
      if (e) does(b, { do: 'move_wall', at: { wall: e.of, i: e.i }, by: k ? [0, n - size[1]] : [n - size[0], 0] })
    }
    return (
      <section className="piece held">
        <h2>{r.name ?? 'Room'}</h2>
        {cell && <p>{Math.round(areaOf(cell.outline) - cell.holes.reduce((s, h) => s + Math.abs(areaOf(h)), 0))} square feet. Drag it to move it.</p>}
        <label>Name<input type="text" defaultValue={r.name ?? ''} maxLength={60} onBlur={(e) => { const name = e.target.value.trim(); if (name && name !== r.name) set({ name }) }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
        <div className="sizes">
          {cell && <><Length name="Width" value={size[0]} least={2} onSet={(n) => resize(0, n)} /><Length name="Depth" value={size[1]} least={2} onSet={(n) => resize(1, n)} /></>}
          <Length name="Ceiling" value={r.height ?? level.height} least={6} most={40} onSet={(height) => set({ height })} />
          <Length name="Floor, up or down" value={r.floor ?? 0} least={-6} most={6} onSet={(n) => set({ floor: n })} />
          <label>Floor of<select value={r.finish ?? ''} onChange={(e) => set({ finish: e.target.value })}>{!r.finish && <option value="">Nothing yet</option>}{Object.entries(FINISHES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}{r.finish && !(r.finish in FINISHES) && <option value={r.finish}>As it was</option>}</select></label>
        </div>
        <div className="paints" role="group" aria-label="Walls of this room">
          <span>Walls of this room</span>
          {WALLS.map((c) => <button key={c} aria-label={c} aria-pressed={r.paint === c} style={{ background: c }} onClick={() => set({ paint: r.paint === c ? null : c })} />)}
          <Colored name="Any color for this room" value={r.paint ?? '#ffffff'} onSet={(c) => set({ paint: c })} />
        </div>
        <div className="row">{r.paint && <button onClick={() => set({ paint: null })}>Like the rest</button>}{out}</div>
        {cell && !r.outline && <Twin {...twin(b, r.id)} />}
      </section>
    )
  }
  if ('corner' in picked) {
    const ends = b.levels.flatMap((l) => edgesOn(b, l.id)).filter((e) => e.a === picked.corner || e.b === picked.corner)
    return <section className="piece held"><h2>Corner</h2><p>{ends.length > 1 ? `${ends.length} walls meet here. Drag it to move them. With “Move only the piece I hold” it needn’t stay square.` : 'A wall ends here. Drag it to where it should end.'}</p><div className="row">{out}</div></section>
  }
  if ('roof' in picked) return <Over {...{ home, b, does, out }} r={b.roofs.find((r) => r.id === picked.roof)!} />
  if ('on' in picked) return <Standing {...{ b, does, out }} o={b.roofs.flatMap((r) => r.on ?? []).find((o) => o.id === picked.on)!} />
  if ('stairs' in picked) return <Climb {...{ home, b, does, out }} id={picked.stairs} />
  if ('building' in picked) return <Whole {...{ home, b, does, out }} twin={<Twin {...twin(b)} />} />
  if ('walk' in picked) return <Way {...{ home, does, out }} b={b} w={ways(home).find((o) => o.id === picked.walk)!} />
  const w = b.walls.find((e) => e.id === picked.wall.wall)
  const at = picked.wall
  const path = (w ?? b.lines.find((e) => e.id === at.wall)!).path
  const [p, q] = [b.corners[path[at.i]], b.corners[path[at.i + 1]]]
  const long = Math.hypot(q[0] - p[0], q[1] - p[1])
  const set = (to: Extract<Op, { do: 'set_wall' }>['to']) => does(b, { do: 'set_wall', at, to })
  const level = b.levels.find((l) => l.id === (w?.level ?? b.lines.find((e) => e.id === at.wall)!.level))!
  const between = linesOn(b, level.id).length > 0
  return (
    <section className="piece held">
      <h2>{w ? (w.high ? 'Half wall' : 'Wall') : 'Open edge'}</h2>
      {!w && <p>Two rooms meet here without a wall.</p>}
      <div className="sizes">
        <Length name="Length" value={long} least={1} onSet={(n) => does(b, { do: 'move_corner', corner: path[at.i + 1], to: [q[0] + ((q[0] - p[0]) / long) * (n - long), q[1] + ((q[1] - p[1]) / long) * (n - long)] })} />
        {w && <Length name="Thickness" value={w.thick} least={0.1} most={4} onSet={(n) => set({ thick: n })} />}
        {w && <Length name="Height" value={w.high ?? level.height} least={0.5} most={level.height} onSet={(n) => set({ high: n > level.height - 0.05 ? null : n })} />}
      </div>
      <div className="row">
        {w && (w.high ? <button onClick={() => set({ high: null })}>Up to the ceiling</button> : <button onClick={() => set({ high: 3.5 })}>Half wall</button>)}
        {w ? between && <button onClick={() => set({ open: true })}>Leave it open</button> : <button onClick={() => set({ open: false })}>Put a wall here</button>}
        {out}
      </div>
      {w && <Sides {...{ b, at, level, does }} />}
    </section>
  )
}
