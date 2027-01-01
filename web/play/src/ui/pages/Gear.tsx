/** What one has on and with one: oneself in the middle, a place on either side for each thing, and next to that what the picked one can do, what makes it better, and what else goes there. */
import { type CSSProperties, useMemo, useState } from 'react'
import { after, GEAR_PLACES, knownOf, onAt, type Place, type PlaceId, placeOf, stepsOf, TOOLED, type Units, WORN } from '@/rules/things/gear'
import { ALL_BOUGHT, BOUTIQUE, SLOTS, type Slot } from '@/rules/things/boutiques'
import { forSale, isReady, WARES } from '@/rules/story/money'
import { type Made, owned, PARTS, type Story } from '@/rules/story/story'
import { PLAIN } from '@/rules/people/looks'
import { packOf } from '@/rules/things/pack'
import { strapOn } from '@/scene/things/pack'
import { IDLE, wornOf } from '@/scene/things/wares'
import type { Person } from '@/scene/people/person'
import { BeltPlaces, COLORS, Cost, Tank, Whose } from '@/ui/hud/Belt'
import { Icon, type Picture, Sticker } from '@/ui/icons'
import { useWishes } from '@/engine/base/wishes'
import { note } from '@/state/game'
import { useMe } from '@/state/me'
import { buy } from '@/state/purse'
import { useStory } from '@/state/story'
import { flick, Photo, usePictures } from './Shopkeep'
import { type Dress, Figure } from './Wardrobe'

const FACE: Record<PlaceId, [Picture, string]> = { head: ['hat', '#ffd16b'], back: ['shirt', '#ff9a5c'], steps: ['hand', '#9fe8ff'], gadget: ['bag', '#b98cff'], pet: ['friend', '#8dfc5a'], pack: ['jetpack', '#ff6a55'], cutter: ['cutter', '#8dfc5a'], gun: ['portalgun', '#ffb04d'], blaster: ['blaster', '#ff785c'], ship: ['ship', '#c9d2e2'] }
/** Everything that hangs on whoever stands in the middle. */
function dress(s: Story): Dress {
  const ids = onAt(s, ['head', 'back'])
  const { flames, fins } = packOf(s)
  return {
    key: [...ids, s.jetpack && `${flames} ${fins}`].join(),
    on(who: Person) {
      const pack = s.jetpack ? strapOn(who, { flames, fins }) : null
      const all = ids.flatMap((id) => {
        const is = wornOf(id)
        if (!is) return []
        const back = BOUTIQUE[id].slot === 'back'
        if (back && pack && id !== 'scarf') is.root.position.z = 0.52
        ;(back ? who.back : who.head).add(is.root)
        return [is]
      })
      return { tick: (t) => all.forEach((o) => o.tick(t, IDLE)), dispose() { all.forEach((o) => o.dispose()); pack?.dispose() } }
    },
  }
}
function useUnits(): Units {
  const { metric } = useWishes()
  return useMemo(() => ({
    feet: (n) => (metric ? `${Math.round(n * 0.3048).toLocaleString('en-US')} m` : `${n.toLocaleString('en-US')} ft`),
    speed: (n) => (metric ? `${Math.round(n * 1.0973)} km/h` : `${Math.round(n * 0.6818)} mph`),
  }), [metric])
}

export function Gear() {
  const s = useStory()
  const me = useMe()
  const [at, pick] = useState<PlaceId>(() => (s.jetpack ? 'pack' : s.kit.includes('cutter') ? 'cutter' : 'head'))
  const worn = (id: PlaceId) => onAt(s, placeOf(id).slots ?? [])
  const picture = usePictures(WORN.flatMap((id) => worn(id).slice(0, 1)))
  const cell = (id: PlaceId) => {
    const { name, has } = placeOf(id)
    const [on, all] = stepsOf(s, id)
    const [of, color] = FACE[id]
    const mine = has(s)
    const top = WORN.includes(id) ? worn(id) : []
    return (
      <button key={id} type="button" className={mine ? undefined : 'bare'} aria-pressed={at === id} onClick={() => pick(id)}>
        <i className="pic">{top[0] ? <Photo src={picture(top[0])} /> : mine ? <Sticker of={of} size={54} color={color} /> : <Icon of={of} size={30} />}</i>
        <b>{name}</b>
        <span>{top.length ? BOUTIQUE[top[0]].name + (top.length > 1 ? `, and ${top.length - 1} more` : '') : mine ? (all > 0 ? <Pips {...{ on, all }} /> : 'Yours') : WORN.includes(id) ? 'Nothing on' : 'Not yet'}</span>
      </button>
    )
  }
  return (
    <div className="kitted">
      <div className="around">
        <div role="group" aria-label="What you wear">{WORN.map(cell)}</div>
        <Figure looks={me?.looks ?? PLAIN} near="all" dress={dress(s)} turn={at === 'pack' || at === 'back' ? 2.6 : 0} />
        <div role="group" aria-label="What you work with">{TOOLED.map(cell)}</div>
      </div>
      <Detail key={at} id={at} />
      <section className="onbelt"><h3>On your belt</h3><BeltPlaces /></section>
    </div>
  )
}
const Pips = ({ on, all }: { on: number; all: number }) => <em className="pips" role="img" aria-label={`${on} of ${all} improvements`}>{Array.from({ length: all }, (_, i) => <i key={i} className={i < on ? 'on' : undefined} />)}</em>

function Detail({ id }: { id: PlaceId }) {
  const s = useStory()
  const units = useUnits()
  const p: Place = GEAR_PLACES[id]
  const mine = p.has(s)
  /** The piece that somebody looks at: what it would change shows on the bars. */
  const [look, setLook] = useState<Made | null>(null)
  const now = p.stats?.(s, units) ?? []
  const then = look && !s.kit.includes(look) ? p.stats?.(after(s, look), units) : null
  const slots = (p.slots ?? []).filter((k) => ALL_BOUGHT.some((b) => s.bought.includes(b) && BOUTIQUE[b].slot === k))
  return (
    <section className="detail" aria-live="polite">
      <header><Sticker of={FACE[id][0]} size={64} color={mine || slots.length ? FACE[id][1] : '#8a8fa8'} /><div><h2>{p.name}</h2><p>{mine || slots.length ? p.say : p.bare}</p></div></header>
      {mine && now.length > 0 && (
        <dl className="stats">
          {now.map((t, i) => {
            const more = then?.[i]
            const up = more && more.k > t.k
            return <div key={t.name} data-up={up || undefined}><dt>{t.name}</dt><dd>{up ? more.say : t.say}</dd><i style={{ '--k': t.k, '--to': up ? more.k : t.k } as CSSProperties} /></div>
          })}
        </dl>
      )}
      {id === 'gun' && mine && <><Tank /><Whose /></>}
      {mine && p.ups && <ul className="ups">{p.ups.flat().map((k) => <Piece key={k} k={k} s={s} onLook={(on) => setLook(on ? k : null)} />)}</ul>}
      {slots.map((k) => <Wearing key={k} k={k} s={s} />)}
    </section>
  )
}
/** One thing to screw on: whether it is on, or where one gets it and for what. */
function Piece({ k, s, onLook }: { k: Made; s: Story; onLook: (on: boolean) => void }) {
  const { name, say, cost, after } = PARTS[k]
  // what has to be known before isn’t always something that one screws on
  const first = after && after in PARTS ? (after as Made) : undefined
  const on = s.kit.includes(k)
  // somebody who has the first of two knows that there may be a second, and no more than that
  if (!knownOf(s, k)) return <li className="far"><Icon of="lock" size={26} /><div><b>{first && knownOf(s, first) ? 'And after that' : 'Something else fits here'}</b><p>{first && knownOf(s, first) ? 'There is a better one. One after the other.' : 'You haven’t come across it yet.'}</p></div></li>
  const sold = isReady(k as never) ? (k as keyof typeof WARES) : null
  return (
    <li className={on ? 'on' : undefined} onPointerEnter={() => onLook(true)} onPointerLeave={() => onLook(false)} onFocus={() => onLook(true)} onBlur={() => onLook(false)}>
      <i className="dot" style={{ background: COLORS[k] }} aria-hidden />
      <div><b>{name}{on && <Icon of="done" size={18} />}</b><p>{say.replace(/^For the (jetpack|ship)\. /, '')}</p>{!on && <><Cost cost={cost} have={owned(s)} /><small>{PARTS[k].hers ? 'Tilda makes it' : 'At the workbench in your lab'}</small></>}</div>
      {!on && sold && forSale(s, sold) && <button disabled={s.cash < WARES[sold]} onClick={() => buy(sold) && note(`${name}: on it`, 'jetpack')}>{s.cash < WARES[sold] ? <><s>${WARES[sold].toLocaleString('en-US')}</s><small>${(WARES[sold] - s.cash).toLocaleString('en-US')} to go</small></> : <>Buy it<small>${WARES[sold].toLocaleString('en-US')}</small></>}</button>}
    </li>
  )
}
/** What one has bought for a place, to put on and to take off. */
function Wearing({ k, s }: { k: Slot; s: Story }) {
  const mine = ALL_BOUGHT.filter((id) => s.bought.includes(id) && BOUTIQUE[id].slot === k)
  const picture = usePictures(mine)
  const { name, many } = SLOTS[k]
  return (
    <div className="wearing-at" role="group" aria-label={name}>
      <h3>{name}{!many && mine.length > 1 && <small>one at a time</small>}</h3>
      <ul>{mine.map((id) => <li key={id}><button type="button" aria-pressed={s.on.includes(id)} title={`${BOUTIQUE[id].use}.`} onClick={() => flick(id, !s.on.includes(id))}><Photo src={picture(id)} /><span>{BOUTIQUE[id].name}</span><em>{s.on.includes(id) ? 'On' : 'Put on'}</em></button></li>)}</ul>
    </div>
  )
}
