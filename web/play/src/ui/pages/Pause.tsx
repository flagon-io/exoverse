/** The pause screen: slabs over the game that waits. A map to decide where to go, and everything else on its tabs. */
import { Edition } from '@/ui/Edition'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { type Ride, RIDES } from '@/rules/things/vehicles'
import { Atlas } from './Atlas'
import { Beyond } from './Beyond'
import { Counter } from './Counter'
import { Lever } from './Lever'
import { Departures } from './Departures'
import { type JobKind, note, playing, resume, setHud, type Tab, useHud, voyaging } from '@/state/game'
import { Bed } from './Bed'
import { Wardrobe } from './Wardrobe'
import { Options } from './Options'
import { startAt } from '@/engine/base/start'
import { travel } from '@/game/portal'
import { Showroom } from './Showroom'
import { StarChart } from './StarChart'
import { WhereTo } from './WhereTo'
import type { Ware } from '@/rules/story/money'
import { buy, usePurse } from '@/state/purse'
import { Icon, Sticker, type Picture } from '@/ui/icons'
import { Shared } from '@/ui/Shared'
import { Logo } from '@/ui/Logo'
import { FlagPage } from '@/ui/flags'
import { Notebook } from './Notebook'
import { Achievements } from './Achievements'
import { FieldGuide } from './FieldGuide'
import { Comics } from './Comics'
import { knows } from '@/rules/story/story'
import { STORES } from '@/rules/things/boutiques'
import { Boutique } from './Shopkeep'
import { BagPage, BenchPage, StoragePage } from '@/ui/hud/Belt'
import { StoryPage } from './Quests'
import { Palette } from './Palette'
import { Social } from './Social'
import { Players } from './Players'
import { Gear } from './Gear'
import { Cap } from '@/ui/hud/Said'
import { EAST } from '@/rules/base/pad'
import { story, useStory } from '@/state/story'
import { IdeaPage } from '@/ui/ideas'

export { away } from '@/rules/earth/atlas'
// to get to any page from the console
if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') Object.assign(window, { page_: (over: Tab | null, more: Partial<ReturnType<typeof useHud>> = {}) => setHud({ over, ...more }) })
export type Ways = { onLeave: () => void; again: () => void }
/** The pages, and what one finds there. */
const TABS: [Tab, string, string][] = [
  ['story', 'Quests', 'The whole story, what is done and what is left.'], ['notebook', 'Notebook', 'What people have noticed, and what you make of it.'], ['guide', 'Field Guide', 'Who else there is, as far as you have found out.'], ['feats', 'Achievements', 'What you have got up to, story or not.'], ['gear', 'Gear', 'What you have on, and what it can do.'], ['bag', 'Bag', 'What you carry, and what it is good for.'], ['map', 'Map', 'The whole earth. Zoom out, and it doesn’t end there.'], ['jobs', 'Jobs', 'Honest work for honest money.'], ['garage', 'Garage', 'Things that go.'],
]
/** Pages of things in the house, which say what they are instead of the tabs. */
const THINGS: Partial<Record<Tab, [string, string]>> = { counter: ['The counter', 'What is not from here, sold here.'], departures: ['Departures', 'Mind the edge.'], lever: ['The lever', 'One jerk for every floor of government.'], storage: ['Your storage', 'It holds more than it should.'], bench: ['Your workbench', 'Mind your fingers. You have ten, for now.'], taps: ['The taps', 'One color at a time. Or not.'], flag: ['Your flag', 'Nobody asked for one. That makes it art.'] }
/** Pages that one gets to from the menu only. */
const ALONE: Partial<Record<Tab, [string]>> = { you: ['Your character'], settings: ['Settings'], ideas: ['Mailbox'], comics: ['Comics'], social: ['Social'], players: ['Players'] }
const OFF_EARTH: Tab[] = ['story', 'notebook', 'guide', 'feats', 'gear', 'bag', 'map', 'stars']

/** What Escape brings up, over the game that waits: back into it, what belongs to the game that is on, what the menu at home has as well, and the ways out. */
function Menu({ onLeave, again }: { onLeave: () => void; again: () => void }) {
  /** The way out of whatever one has got into: from anywhere, at any time, and nothing is lost or won by it. */
  const home = () => {
    setHud({ over: null })
    if (voyaging()) return voyaging()!.goHome()
    const old = playing()
    travel({ name: 'Home', go: () => (startAt('home'), again()), arrival: () => (playing() === old ? null : (playing()?.arrival() ?? null)), land: () => playing()?.land() })
  }
  const go = (over: Tab) => () => setHud({ over })
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [])
  return (
    <div className="esc" role="dialog" aria-label="Paused">
      <Logo />
      <nav>
        <button ref={first} className="primary" onClick={resume}>Keep playing</button>
        <button onClick={go('story')}><Icon of="story" />Quests</button>
        <button onClick={go(voyaging() ? 'stars' : 'map')}><Icon of="map" />Map</button>
        <button onClick={go('gear')}><Icon of="jetpack" />Gear</button>
        <button onClick={go('bag')}><Icon of="bag" />Bag</button>
        <hr />
        <Shared onOpen={(page) => setHud({ over: page })} />
        <hr />
        <button onClick={home} title="For when it has all gone wrong"><Icon of="home" />Go home</button>
        <button onClick={onLeave}><Icon of="back" />Main menu</button>
      </nav>
      <Edition />
    </div>
  )
}
export function Pause({ tab: asked, onLeave, again }: Ways & { tab: Tab }) {
  const { space, store, whom } = useHud()
  const { cash } = usePurse()
  useStory()
  const tab = asked
  // the ground and the sky are one map
  const lit = tab === 'stars' ? 'map' : tab
  const shell = useRef<HTMLDivElement>(null)
  useEffect(() => { if (tab !== 'menu') shell.current?.focus({ preventScroll: true }), shell.current?.querySelector('.tabs [aria-selected=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }) }, [tab])
  if (tab === 'garden') return <Bed />
  if (tab === 'menu') return <Menu onLeave={onLeave} again={again} />
  const alone = tab === 'boutique' && store ? [STORES[store].name] : (THINGS[tab] ?? ALONE[tab])
  return (
    <div className="shade" onPointerDown={(e) => e.target === e.currentTarget && resume()}>
      <div className="window" data-page={tab} role="dialog" aria-label={alone?.[0] ?? TABS.find(([key]) => key === lit)?.[1]} tabIndex={-1} ref={shell}>
        <header className="bar">
          <button className="back" aria-label="Back to the menu" onClick={() => setHud({ over: 'menu' })}><Icon of="back" /></button>
          <div className="tabs" role={alone ? undefined : 'tablist'}>
            {alone ? <h2>{alone[0]}</h2> : TABS.filter(([key]) => key !== 'guide' || knows(story())).filter(([key]) => (!space || OFF_EARTH.includes(key))).map(([key, name]) => (
              <button key={key} role="tab" aria-selected={lit === key} onClick={() => setHud({ over: key === 'map' && space ? 'stars' : key })}>{name}</button>
            ))}
          </div>
          <span className="chip cash"><Sticker of="coin" size={26} color="#ffd16b" />${cash.toLocaleString('en-US')}</span>
          <button className="back" aria-label="Back into the game" onClick={resume}><Cap of="Escape" button={EAST} /></button>
        </header>
        {(tab === 'map' || tab === 'stars') && <WhereTo />}
        <section>
          {tab === 'story' && <StoryPage />}
          {tab === 'bag' && <BagPage />}
          {tab === 'gear' && <Gear />}
          {tab === 'notebook' && <Notebook />}
          {tab === 'guide' && <FieldGuide />}
          {tab === 'feats' && <Achievements />}
          {tab === 'comics' && <Comics />}
          {tab === 'social' && <Social again={again} />}
          {tab === 'players' && <Players whom={whom} again={again} />}
          {tab === 'storage' && <StoragePage />}
          {tab === 'bench' && <BenchPage />}
          {tab === 'taps' && <Palette />}
          {tab === 'counter' && <Counter />}
          {tab === 'boutique' && store && <Boutique key={store} store={store} />}
          {tab === 'lever' && <Lever />}
          {tab === 'departures' && <Departures again={again} />}
          {tab === 'flag' && <FlagPage />}
          {tab === 'ideas' && <IdeaPage />}
          {tab === 'map' && (space ? <Beyond /> : <Atlas again={again} onLeave={onLeave} />)}
          {tab === 'stars' && <StarChart />}
          {tab === 'jobs' && <Jobs />}
          {tab === 'garage' && <Garage />}
          {tab === 'you' && <Wardrobe onDone={() => setHud({ over: 'menu' })} />}
          {tab === 'settings' && <Options />}
        </section>
      </div>
    </div>
  )
}
export const degrees = (f: number, metric = false) => (metric ? `${Math.round((f - 32) / 1.8)}°C` : `${f}°F`)

// ---------- jobs ----------
const JOBS: [JobKind, string, string, string, Picture, string][] = [
  ['parcels', 'Parcels', 'Five front doors, against the clock.', '$15 a door', 'jobs', '#ffb26b'],
  ['taxi', 'Taxi', 'Pick people up where they wave. Quick and gentle earns tips.', 'Fare, and tips', 'taxi', '#ffd16b'],
]
function Jobs() {
  const { job } = useHud()
  const [wrong, setWrong] = useState('')
  return (
    <div className="jobs">
      {job && !job.over && (
        <div className="on panel">
          <h2>{job.title}</h2>
          <p>{job.say}</p>
          <button onClick={() => (playing()?.stopJob(), playing()?.resume())}>Stop the job</button>
        </div>
      )}
      <ul>
        {JOBS.map(([kind, name, say, pay, picture, color]) => (
          <li key={kind} className="poster" style={{ '--page': color } as CSSProperties}>
            <div><Sticker of={picture} size={128} color={color} /></div>
            <h2>{name}</h2>
            <p>{say}</p>
            <b className="chip cash"><Sticker of="coin" size={24} color="#ffd16b" />{pay}</b>
            <button
              className="primary"
              disabled={!!job && !job.over}
              onClick={() => {
                const no = playing()?.startJob(kind)
                if (no) return setWrong(no)
                playing()?.resume()
              }}
            >
              Take it
            </button>
          </li>
        ))}
      </ul>
      {wrong && <p role="alert" className="wrong">{wrong}</p>}
    </div>
  )
}

// ---------- the garage ----------
const SHOP = (Object.entries(RIDES) as [Ride, (typeof RIDES)[Ride]][]).filter(([, r]) => r.price).sort((a, b) => a[1].price - b[1].price)
/** What one owns and what there is to buy. */
export function Garage() {
  const { cash, rides, feats } = usePurse()
  const get = (what: Ware, text: string) => buy(what) && (note(text), true)
  const call = (kind: Ride) => {
    playing()?.bring(kind)
    note(`${RIDES[kind].name} on the street`)
    playing()?.resume()
  }
  const [seen, setSeen] = useState<Ride>('sport')
  const price = (cost: number) => (cash < cost ? <><s>${cost.toLocaleString('en-US')}</s><small>${(cost - cash).toLocaleString('en-US')} to go</small></> : <>Buy<small>${cost.toLocaleString('en-US')}</small></>)
  return (
    <div className="garage">
      <div>
        <p>Work and jobs bring in money. So does whatever you grow, find and sell.</p>
        <ul>
          {SHOP.map(([kind, r]) => (
            <li key={kind} aria-current={seen === kind} onPointerEnter={() => setSeen(kind)} onFocus={() => setSeen(kind)}>
              <div>
                <b>{r.name}</b>
                <span>{r.say} Up to {Math.round(r.top * 0.6818)} mph.</span>
              </div>
              {rides.includes(kind) ? (
                <button onClick={() => call(kind)}>Bring it here</button>
              ) : (
                <button disabled={cash < r.price} onClick={() => get(kind, `${r.name}: yours`) && call(kind)}>{price(r.price)}</button>
              )}
            </li>
          ))}
        </ul>
        {Object.keys(feats).length > 0 && (
          <dl>
            {FEATS.map(([key, name, say]) => feats[key] !== undefined && (
              <div key={key}>
                <dt>{name}</dt>
                <dd>{say ? say(feats[key]) : feats[key]}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <figure>
        <Showroom kind={seen} />
        <figcaption>
          <h2>{RIDES[seen].name}</h2>
          {([['Speed', RIDES[seen].top / 275], ['Pull', RIDES[seen].pull / 34], ['Grip', RIDES[seen].grip / 11], ['Turning', RIDES[seen].lock / 1.5]] as const).map(([name, k]) => (
            <div key={name}>{name}<i role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(k * 100)}><i style={{ width: `${k * 100}%` }} /></i></div>
          ))}
        </figcaption>
      </figure>
    </div>
  )
}
const FEATS: [string, string, ((n: number) => string)?][] = [
  ['fares', 'People brought where they were going'],
  ['close', 'Close calls'],
  ['knocked', 'Things knocked over'],
  ['fetched', 'Balls fetched by the dog'],
  ['songs', 'Songs the sky liked'],
  ['darts', 'Best three darts'],
  ['bowling', 'Best game of bowling'],
]


// ---------- controls ----------

