/** One's lab in the Editor. It is furnished with the same tools as a home. It has no lot, no roof and no walls to build, and what the story needs stays in it. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { carried } from '@/rules/home/backed'
import { raise } from '@/rules/home/house'
import { CATALOGUE, changes, EMPTY, type Item, type Model, nameOf, outlineOf, restore, type Rules, rulesOf } from '@/rules/home/layout'
import { floorAt, HALL, LAB, NICHE, roomOutline, ROOMS, STAGE, STATIONS } from '@/rules/lab/labplan'
import { keeps, labWrong, labWrongs, laid } from '@/rules/lab/labwork'
import type { Layout } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import { arrange } from '@/game/build/arrange'
import { Build, Layouts } from './Build'
import type { Drafting } from '@/game/build/drafting'
import { GoodsBar, useGoods } from './Goods'
import { Icon } from '@/ui/icons'
import { putIntoLab, useLab } from '@/state/labstore'
import { layoutsIn } from '@/state/layouts'

/** What is said of everything at once, as soon as one can't get to something. */
const CUT_OFF = 'Nobody gets past it'
const GROUP = 'For the lab'
const model = (kind: string, w: number, d: number, h: number): Model => ({ kind, name: nameOf(kind), group: GROUP, size: [w, d, h] })
/** Nothing grows without a sky, and a locker is what the wall of drawers is there for. */
const SHELVES: Model[] = [model('labplant', 3, 3, 7.4), model('labdesk', 6.6, 3, 5.6), model('labboard', 10, 2.4, 8.6), model('labcrates', 5, 4, 5.4), ...CATALOGUE.filter((m) => m.kind !== 'garden' && m.kind !== 'locker')]
const FOR = { shelves: SHELVES, keeps, single: (key: string) => (Object.values(STATIONS) as string[]).includes(key) && key !== STATIONS.board }

const line = (q: Point[]) => q.map((p) => p.map((n) => n.toFixed(1)).join()).join(' ')
const PAINT: Record<string, string> = { labgate: '#3f9dff', labbench: '#ff9d3d', labdrawers: '#4f6d9a', labfinds: '#4f6d9a', labmachine: '#5b6bb5', labtubes: '#5b6bb5', labtank: '#5fd0c5', labplant: '#7fbf5a', sofa: '#8d8fa8', armchair: '#5fae8a', rug: '#f3c9a0' }
/** The lab from above, for its card: as light as a drawing, with everything where it stands. */
export function LabMap({ of }: { of: Layout | null }) {
  return (
    <svg className="labmap" viewBox="-76 -54 152 98" aria-hidden="true">
      {[...ROOMS.map(roomOutline), [[-NICHE.half, -34], [-NICHE.half, NICHE.to], [NICHE.half, NICHE.to], [NICHE.half, -34]] as Point[]].map((q, i) => <polygon key={i} className="floor" points={line(q)} />)}
      <circle className="floor" r={HALL.r} />
      <circle className="step" cx={STAGE.x} cy={STAGE.z - 3} r={STAGE.r} />
      {laid(of).toSorted((a, b) => a.y + a.h - b.y - b.h).map((i) => <polygon key={i.key} fill={PAINT[i.kind] ?? '#d9a15a'} points={line(outlineOf(i))} />)}
    </svg>
  )
}

/** The same text for the same changes, whatever order they come in. */
const flat = (l: Layout | null) => JSON.stringify(l, (_, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).toSorted(([a], [b]) => (a < b ? -1 : 1))) : v))

export function LabBoard({ stage, onBack }: { stage: Drafting; onBack: () => void }) {
  const lab = useLab()
  const keeper = useMemo(() => layoutsIn('lab'), [])
  const store = keeper.use()
  const goods = useGoods('lab')
  const house = useMemo(() => raise(LAB, 'draft.'), [])
  const rules = useMemo((): Rules => {
    const plain = rulesOf(house)
    const floor = (x: number, z: number) => (Math.hypot(x, z) < HALL.r || (Math.abs(x) < NICHE.half && z < 0) || plain.floorAt('main', x, z) !== undefined ? floorAt(x, z) : undefined)
    return {
      ...plain,
      floorAt: (layer, x, z) => (layer === 'main' ? floor(x, z) : undefined),
      slide: (i, x, z) => { const to = floor(x, z); return to === undefined ? i : { ...i, x, z, y: to + (i.y - (floor(i.x, i.z) ?? i.y)) } },
      problem: (i, all) => labWrong([...all.filter((o) => o.key !== i.key), i], i),
    }
  }, [house])
  const layout = store.all.find((l) => l.id === store.active)?.data
  const items = useMemo(() => rules.furnish(layout ?? EMPTY), [rules, layout])
  const wrongs = useMemo(() => labWrongs(layout ?? null), [layout])
  const [selected, select] = useState<string | null>(null)
  const [cut, setCut] = useState(true)
  const [made, setMade] = useState(false)
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState(false)
  const latest = useRef({ items, selected })
  latest.current = { items, selected }

  // ---------- the board ----------
  const easel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const out = stage.into(easel.current!)
    return () => { out(); stage.close() }
  }, [stage])
  useLayoutEffect(() => stage.show({ building: false, near: true, floor: 'main', cut }), [stage, cut])
  useEffect(() => {
    let over = false
    stage.open(LAB, latest.current.items, true).then((is) => !over && is && setMade(true), (e: Error) => over || setWrong(e.message))
    return () => void (over = true)
  }, [stage])
  useEffect(() => { if (made) stage.furnish(items, true) }, [stage, made, items])
  useEffect(() => {
    const it = items.find((i) => i.key === selected)
    stage.mark(it ?? null, !!it && !!rules.problem(it, items))
  }, [stage, made, items, selected, rules])
  const change = async (item: Item) => { if (store.active || (await keeper.make(false))) keeper.edit((l) => carried(items.find((i) => i.key === item.key), item, items).reduce((o, i) => rules.put(o, i), l)) }
  const changing = useRef(change)
  changing.current = change
  useEffect(() => {
    const model = stage.model()
    if (!made || !model) return
    return arrange(stage.bench, model, { items: () => latest.current.items, selected: () => latest.current.selected, select, put: (i) => void changing.current(i), rules, house })
  }, [stage, made, rules, house])

  // ---------- putting it there ----------
  const mine = layout && changes(layout) > 0 ? layout : null
  const same = flat(mine) === flat(lab)
  const put = async () => {
    setBusy(true)
    setWrong('')
    await putIntoLab(mine).catch((e: Error) => setWrong(e.message))
    setBusy(false)
  }
  // whatever stands in the way is said first. With that gone one may get to all the rest again
  const near = wrongs.filter((w) => w.why !== CUT_OFF)
  const first = (near.length ? near : wrongs).slice(0, 4)
  const called = (key: string) => { const i = laid(EMPTY).find((o) => o.key === key) ?? items.find((o) => o.key === key); return i ? i.name ?? nameOf(i.kind) : 'Something' }
  return (
    <div className="workshop">
      <div className="easel" ref={easel} data-point>
        {!made && <span className="nothing waits" role="status"><span className="sr">Putting it on the board…</span></span>}
        <div className="zoom">
          <button aria-label="Zoom in" onClick={() => stage.zoom(0.75)}>+</button>
          <button aria-label="Zoom out" onClick={() => stage.zoom(1.33)}>−</button>
          <button aria-label="Turn it" onClick={() => stage.turn(45, 0)}><Icon of="turn" /></button>
          <button onClick={() => stage.fit()}>All of it</button>
        </div>
      </div>
      <aside>
        <button className="backto" onClick={onBack}><Icon of="back" />All homes</button>
        <h1>Your lab</h1>
        <p role="status" className="saved">{wrong ? <span className="wrong">{wrong}</span> : store.saving ? 'Saving…' : same ? 'This is how it stands.' : 'Saved. It is not in your lab yet.'}</p>
        {wrongs.length > 0 && <div className="toobig" role="alert"><p><b>To put right first:</b></p>{first.map((w) => <p key={w.key + w.why}>{called(w.key)}: {w.why}. {items.some((i) => i.key === w.key) ? <button onClick={() => select(w.key)}>Show it</button> : <button onClick={() => keeper.edit((l) => restore(l, w.key))}>Bring it back</button>}</p>)}</div>}
        <GoodsBar goods={goods} items={items} before="Before it can go into the lab" />
        {!same && <button className="primary wide" disabled={busy || wrongs.length > 0 || goods.owes(items).total > 0} onClick={() => void put()}>{busy ? 'Moving things…' : 'Put it into the lab'}</button>}
        <Layouts store={store} keeper={keeper} asIs="As it came" />
        <Build {...{ store, keeper, rules, house, items, cut, setCut, selected, select, change }} floors={['main']} floor="main" setFloor={() => {}} middle={stage.middle} lab={FOR} goods={goods} />
      </aside>
    </div>
  )
}
