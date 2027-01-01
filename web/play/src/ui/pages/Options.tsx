/** Everything about the game that can be set, from the title screen and while playing. */
import { type ReactNode, useEffect, useState } from 'react'
import { Edition } from '@/ui/Edition'
import { BeltPlaces } from '@/ui/hud/Belt'
import { Bindings } from './Bindings'
import { onStepBack } from '@/state/game'
import { PadPage } from './PadPage'
import { Icon, type Picture } from '@/ui/icons'
import { PANELS } from '@/ui/panels'
import { whole } from '@/engine/input/keys'
import { STATIONS } from '@/engine/sound/radio'
import { putBack, startOver } from '@/state/reset'
import { type Look, USUAL, useWishes, wish } from '@/engine/base/wishes'

export function Pick<V extends string | number>({ name, value, all, set }: { name: string; value: V; all: readonly (readonly [V, string])[]; set: (v: V) => void }) {
  return (
    <div className="choice" role="group" aria-label={name}>
      {all.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => set(v)}>{text}</button>
      ))}
    </div>
  )
}
const LOOKS = [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']] as const
/** The colors of the menus: light, dark, or whatever the system says. */
export function LookPick() {
  const { look } = useWishes()
  return <Pick<Look> name="Light or dark" value={look} all={LOOKS} set={(l) => wish({ look: l })} />
}

export const Row = ({ name, say, children }: { name: string; say?: string; children: ReactNode }) => (
  <div className="option">
    <div>
      <b>{name}</b>
      {say && <span>{say}</span>}
    </div>
    {children}
  </div>
)
type Numbers = 'volume' | 'music' | 'mouse' | 'view' | 'tall'
type Flags = 'spot' | 'sound' | 'upside' | 'nod' | 'boil' | 'dots' | 'metric' | 'sharp'

const height = (feet: number, metric: boolean) => {
  const inches = Math.round(feet * 12)
  return metric ? `${Math.round(feet * 30.48)} cm` : `${Math.floor(inches / 12)}′${inches % 12}″`
}

/** For trying things out: everything back in its place, or the whole game from the start. */
function Resets() {
  const [doing, setDoing] = useState<'sure' | 'busy' | null>(null)
  const [wrong, setWrong] = useState('')
  const run = (what: () => Promise<void>) => {
    setDoing('busy')
    what().catch((e: Error) => (setWrong(e.message), setDoing(null)))
  }
  return (
    <>
      <Row name="Put everything back" say="The cars, the ship, the doors and you go back to where they start. You keep all you have.">
        <button type="button" disabled={doing === 'busy'} onClick={() => run(putBack)}>Put back</button>
      </Row>
      <Row name="Start the game over" say={doing === 'sure' ? 'This can’t be undone: the story, money, bag, storage, lab, garden, saved places and finds are gone for good.' : 'From the first morning on. Your houses, layouts, lots, outposts and settings stay.'}>
        <div className="row">
          {doing === 'sure' && <button type="button" onClick={() => setDoing(null)}>Keep playing</button>}
          <button type="button" className={doing === 'sure' ? 'danger' : undefined} disabled={doing === 'busy'} onClick={() => (doing === 'sure' ? run(startOver) : setDoing('sure'))}>{doing === 'sure' ? 'Yes, start over' : 'Start over'}</button>
        </div>
      </Row>
      {wrong && <p role="alert">{wrong}</p>}
    </>
  )
}

type Section = (typeof PANELS)['settings'][number]
const SECTIONS: [Section, string, string, Picture][] = [
  ['controls', 'Keys and mouse', 'Every key and what it does, yours to change, and the mouse', 'keyboard'],
  ['controller', 'Controller', 'Its buttons, how fast it looks around, and whether it shakes', 'keys'],
  ['belt', 'Belt', 'What lies behind the keys from 1 to 0', 'hand'],
  ['display', 'Display', 'Field of view, sharpness, dots and lines', 'screen'],
  ['sound', 'Sound', 'How loud, and what the car radio plays', 'sound'],
  ['sky', 'Sky and weather', 'The hour, the clouds, light or dark menus', 'sun'],
  ['playing', 'Playing', 'Miles or kilometers, coordinates, how tall you are', 'you'],
  ['start-over', 'Start over', 'Put things back, or begin from the first morning', 'back'],
]
/** A list of what there is to set, and a page for each. */
/** onMove: moves to another house, where that can be done from. part and onPart: the page that is open, for whoever keeps it in the address. */
export function Options({ onMove, part: open, onPart }: { onMove?: () => void; part?: string | null; onPart?: (to: Section | null) => void }) {
  const w = useWishes()
  const [own, setOwn] = useState<Section | null>(null)
  const at = onPart ? (SECTIONS.find(([key]) => key === open)?.[0] ?? null) : own
  const setAt = onPart ?? setOwn
  useEffect(() => (at ? onStepBack(() => (setAt(null), true)) : undefined)) // eslint-disable-line react-hooks/exhaustive-deps
  const slide = (key: Numbers, name: string, min: number, max: number, step: number, text: string, off = false) => (
    <label className="slide">
      <input type="range" aria-label={name} aria-valuetext={text} disabled={off} {...{ min, max, step }} value={w[key]} onChange={(e) => wish({ [key]: +e.target.value })} />
      <output>{text}</output>
    </label>
  )
  const flag = (key: Flags, name: string, yes: string, no: string) => <Pick name={name} value={w[key] ? 1 : 0} all={[[1, yes], [0, no]]} set={(v) => wish({ [key]: !!v })} />
  const part = (v: number) => `${Math.round(v * 100)}%`
  if (!at) return (
    <>
    <ul className="sections">
      {SECTIONS.map(([key, name, say, of]) => <li key={key}><button type="button" onClick={() => setAt(key)}><Icon of={of} size={34} /><span><b>{name}</b><small>{say}</small></span></button></li>)}
      {onMove && <li><button type="button" onClick={onMove}><Icon of="home" size={34} /><span><b>Move house</b><small>Another address, or another house on it</small></span></button></li>}
    </ul>
    <Edition />
    </>
  )
  return (
    <div className="options">
      <header><button type="button" onClick={() => setAt(null)}><Icon of="back" />All settings</button><h2>{SECTIONS.find(([key]) => key === at)![1]}</h2></header>
      <div>
        {at === 'controls' && <>
          <Row name="Mouse speed">{slide('mouse', 'Mouse speed', 0.2, 3, 0.1, `${w.mouse.toFixed(1)}×`)}</Row>
          <Row name="Up and down" say="Turned around, like in an airplane.">{flag('upside', 'Up and down', 'Turned around', 'Usual')}</Row>
          <Bindings />
        </>}
        {at === 'controller' && <PadPage />}
        {at === 'belt' && <BeltPlaces />}
        {at === 'display' && <>
          <Row name="Drawing" say="Pick Fast if it stutters.">{flag('sharp', 'Drawing', 'Sharp', 'Fast')}</Row>
          <Row name="Full screen" say="No tabs, no bookmarks, and every key is the game’s. Hold Escape to leave."><button type="button" onClick={() => void whole()}>Switch</button></Row>
          <Row name="Field of view" say="Wider shows more at once.">{slide('view', 'Field of view', 45, 90, 1, `${w.view}°`)}</Row>
          <Row name="Head moves with each step">{flag('nod', 'Head moves with each step', 'On', 'Off')}</Row>
          <Row name="Comic dots" say="Shade in dots, as comic books were printed.">{flag('dots', 'Comic dots', 'On', 'Off')}</Row>
          <Row name="Lines wobble" say="Like a cartoon drawn by hand.">{flag('boil', 'Lines wobble', 'On', 'Off')}</Row>
        </>}
        {at === 'sound' && <>
          <Row name="Sound">{flag('sound', 'Sound', 'On', 'Off')}</Row>
          <Row name="Volume">{slide('volume', 'Volume', 0, 1, 0.05, part(w.volume), !w.sound)}</Row>
          <Row name="Car radio" say="R changes it at the wheel.">
            <select aria-label="Car radio" value={w.station} onChange={(e) => wish({ station: +e.target.value })}>
              <option value={-1}>Off</option>
              {STATIONS.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
            </select>
          </Row>
          <Row name="Radio volume">{slide('music', 'Radio volume', 0, 1, 0.05, part(w.music), !w.sound || w.station < 0)}</Row>
        </>}
        {at === 'sky' && <>
          <Row name="Menus" say="Auto goes with your system."><LookPick /></Row>
        </>}
        {at === 'playing' && <>
          <Row name="Coordinates" say="Under the map. Turn them off before you share your screen from home.">{flag('spot', 'Coordinates', 'Shown', 'Hidden')}</Row>
          <Row name="Speed in">{flag('metric', 'Speed in', 'km/h', 'mph')}</Row>
          <Row name="Your height" say="The house and everything in it is drawn to scale.">{slide('tall', 'Your height', 4, 7, 1 / 12, height(w.tall, w.metric))}</Row>
        </>}
        {at === 'start-over' && <>
          <Row name="Settings" say="Everything on these pages, also the belt."><button type="button" onClick={() => wish({ ...USUAL, god: w.god })}>Back to usual</button></Row>
          <Resets />
        </>}
      </div>
    </div>
  )
}
