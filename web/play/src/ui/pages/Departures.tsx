/** The board at the blue door of a Bureau: every one of them leads under the capitol, and the one there leads back. */
import { cityOf } from '@/rules/places/capitol'
import { useEffect, useState } from 'react'
import type { Post, Sight } from '@/rules/base/answers'
import { turned } from '@/rules/home/house'
import { landing, tour } from '@/rules/story/stops'
import { flies, past, wants } from '@/rules/story/story'
import { bureauHere, toCapitol, toShelves } from '@/game/places/bureaus'
import { playing, setHud } from '@/state/game'
import { Sticker } from '@/ui/icons'
import { call } from '@/state/live'
import { travel } from '@/game/portal'
import { Nothing } from '@/ui/Nothing'
import { startAt } from '@/engine/base/start'
import { stopHere } from '@/game/stops'
import { deed, useStory } from '@/state/story'
import { endless } from '@/rules/lab/mine'

const WRONG = 'The door only hums. Try it again in a minute.'
/** What the story takes one to see, on earth: the blue door under the capitol goes there, and it never costs anything. One in a town only goes one step up. */
function Tour({ again }: { again: () => void }) {
  const told = useStory()
  const all = tour(told)
  const at = stopHere()
  const [spots, setSpots] = useState<Sight[] | null>(null)
  const [wrong, setWrong] = useState('')
  useEffect(() => {
    let gone = false
    call<Sight[]>('GET', '/api/world/sights').then((s) => !gone && setSpots(s), (e: Error) => !gone && setWrong(e.message || WRONG))
    return () => void (gone = true)
  }, [])
  if (!all.length) return null
  const go = (stop: (typeof all)[number]['stop']) => {
    const s = spots!.find((o) => o.id === stop.on.mark)!
    const there = () => { const on = stopHere()?.on; return !!on && 'mark' in on && on.mark === stop.on.mark }
    setHud({ over: null })
    const old = playing()
    const { land, look } = landing(told, stop)
    const [x, z] = turned(s.at.x, s.at.z, s.turn, land)
    const yaw = Math.atan2(land[0] - look[0], land[1] - look[1]) - (s.turn * Math.PI) / 180
    // nobody comes out before what they came for is there
    const arrival = () => { const a = playing() === old ? null : playing()?.arrival(); return a && a.share >= 1 && !there() ? { share: 0.95, say: 'Unfolding the view', safe: true } : (a ?? null) }
    travel({ name: stop.name, tint: '#3f9dff', go: () => (startAt({ ...s.at, x, z }, yaw), again()), arrival, land: () => playing()?.land() })
  }
  return (
    <>
      <h2>The tour</h2>
      <ul>
        {all.map(({ stop, now }) => (
          <li key={stop.quest}>
            <span><b>{stop.name}</b><small>{stop.say}</small></span>
            <em>{now ? 'You are expected' : 'Again, for the view'}</em>
            <button className={now ? 'primary' : undefined} disabled={!spots || stop.name === at?.name} onClick={() => go(stop)}>{stop.name === at?.name ? 'You are here' : 'Step through'}</button>
          </li>
        ))}
      </ul>
      {wrong && <p role="alert">{wrong}</p>}
    </>
  )
}
export function Departures({ again }: { again: () => void }) {
  const here = bureauHere()
  const told = useStory()
  const { stamps, tank } = told
  const own = flies(told)
  const free = !own || endless(told) || wants(told, 'capital')
  const [to, setTo] = useState<Post[] | null>(null)
  const [wrong, setWrong] = useState('')
  const hub = !!here?.capital?.here
  const charges = tank.charge ?? 0
  useEffect(() => {
    if (!here) return
    let gone = false
    const been = stamps.filter((id) => id !== here.id).slice(-40)
    const ask = hub ? (been.length ? call<Post[]>('GET', `/api/world/bureaus?of=${been.join()}`) : Promise.resolve([])) : here.capital ? call<Post>('GET', `/api/world/bureaus/capital?of=${here.id}`).then((p) => [p]) : Promise.resolve([])
    ask.then((all) => !gone && setTo(all), (e: Error) => !gone && setWrong(e.message || WRONG))
    return () => void (gone = true)
  }, [here, hub, stamps])
  if (!here && stopHere()) return <div className="board"><header><Sticker of="portal" size={64} color="#3f9dff" /><p>The tour is on the house. The way home is in the menu, as always.</p></header><Tour again={again} /></div>
  if (!here) return <Nothing of="portal" color="#3f9dff" name="No door here" say="Departures are on a wall next to one." />
  const go = (p: Post, name: string) => {
    if (!hub && !deed({ do: 'door' })) return
    setHud({ over: null })
    if (p.capital?.here) return toCapitol(p.capital.region, `The capitol, ${cityOf(p.capital.region, p.capital.city)}`)
    const old = playing()
    // one comes out at the front, a few steps from the door
    const [x, z] = turned(p.at.x, p.at.z, p.turn, [0, 21])
    travel({ name, tint: '#3f9dff', go: () => (startAt({ ...p.at, x, z }, (-p.turn * Math.PI) / 180), again()), arrival: () => (playing() === old ? null : (playing()?.arrival() ?? null)), land: () => playing()?.land() })
  }
  // from the capital only to those of its own state or country
  const all = to?.filter((p) => !hub || (p.capital?.region === here.capital?.region && !p.capital?.here))
  return (
    <div className="board">
      <header>
        <Sticker of="portal" size={64} color="#3f9dff" />
        <p>{hub ? `This is under the capitol of ${here.capital!.name}. From here a door goes back to every Bureau of the region that you have a stamp from.` : `Every blue door leads to one place: the basement of your capitol. ${own ? 'The way there takes a charge, the way back is free.' : 'Visitors without a ship travel free. Nobody has ever had to use that rule before.'}`}</p>
      </header>
      <ul>
        {all?.map((p) => {
          const name = hub ? (p.next?.name ?? 'A Bureau by the road') : (p.capital ? cityOf(p.capital.region, p.capital.city) : 'The capital')
          return (
            <li key={p.id}>
              <span><b>{name}</b><small>{hub ? 'The Bureau next to it has stamped your hand' : `Under the capitol of ${p.capital?.name ?? 'the region'}`}</small></span>
              <em>{hub || free ? 'Free' : '1 charge'}</em>
              <button className="primary" disabled={!hub && !charges && !free} onClick={() => go(p, name)}>Step through</button>
            </li>
          )
        })}
        {past(told, 'lost') && <li><span><b>The Lost and Found</b><small>Lost property, behind every Bureau</small></span><em>Free</em><button onClick={() => { setHud({ over: null }); toShelves() }}>Step through</button></li>}
      </ul>
      {!all && !wrong && here.capital && <p role="status">The door is warming up.</p>}
      {wrong && <p role="alert">{wrong}</p>}
      {!here.capital && <p>This door has not made up its mind yet. No capital answers it.</p>}
      {hub && all?.length === 0 && <p>You have no stamp from anywhere else in the region yet.</p>}
      {!hub && <p className="have">{!own ? 'The Office pays, until you have a ship of your own.' : wants(told, 'capital') ? 'The first time is free.' : free ? 'Your mine pays for it.' : charges ? `You have ${charges} ${charges === 1 ? 'charge' : 'charges'}.` : 'You have no charge left. Press some out of moon metal at your workbench.'}</p>}
      {hub && <Tour again={again} />}
    </div>
  )
}
