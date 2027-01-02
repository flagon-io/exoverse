/** What is on the screen while someone plays. */
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import type { Point } from '@/rules/home/plan'
import { coming, tellComing } from '@/rules/things/shop'
import { type Aim, playing, press, setHud, useHud, voyaging } from '@/state/game'
import { tellTime } from '@/state/moored'
import { NewAchievements } from '@/ui/pages/Achievements'
import { Voices } from '@/ui/hud/Voices'
import { away, degrees, Pause, type Ways } from '@/ui/pages/Pause'
import { Icon, skyOf, Sticker } from './icons'
import { usePurse } from '@/state/purse'
import { clock, useStory } from '@/state/story'
import { useMap } from './useMap'
import { Chat } from '@/ui/hud/Chat'
import { shut } from '@/state/speech'
import { Heard } from './Heard'
import { Cap } from '@/ui/hud/Said'
import { Fellows } from '@/ui/hud/Fellows'
import { Belt, LetterCard, TalkBox, TitleCard, Tracker } from '@/ui/hud/Belt'
import { useWishes } from '@/engine/base/wishes'
import { pushed, STANDING, type Thumb, thumbOn, WALKS } from '@/rules/base/thumb'
import { useAsked, useWay } from '@/engine/input/thumbs'
import { TillView } from '@/ui/hud/AtTill'
import { useTill } from '@/state/till'

export function HudView(ways: Ways) {
  const { talk, film, asks, letter, over, driving, caught, coming, spot, job, pad, notes, caption, big, air, lot, place, reading, space, flight } = useHud()
  const { cash } = usePurse()
  const { metric, spot: exact } = useWishes()
  const sells = !!useTill().open
  // nobody writes while a page is open
  useEffect(() => { if (over) shut() }, [over])
  const mini = useMap(() => {
    const me = playing()!.me()
    return { x: me.x, z: me.z, scale: me.driving ? 0.16 : 0.27, turn: me.yaw }
  }, 2)
  return (
    <div className="hud" data-till={sells || undefined} data-film={film !== null || undefined} data-reading={reading || undefined}>
      {!over && (
        <>
          <Compass />
          {space && (
            <div className="left">
              <output className="job space">
                <b>{space.title}</b>
                <span>{space.say}</span>
                {space.sure && <small>{space.sure}</small>}
                {space.sun && <SmallSun {...space.sun} />}
              </output>
              {!job && <Tracker out />}
            </div>
          )}
          {space?.hint && !talk && !sells && <p className="hint"><Heard>{space.hint}</Heard></p>}
          <div className="plate">
            {!space && (
              <button className="mini" aria-label="Open the map" onClick={() => setHud({ over: 'map' })}>
                <canvas ref={mini} />
              </button>
            )}
            <b className="chip cash"><Sticker of="coin" size={30} color="#ffd16b" />${cash.toLocaleString('en-US')}</b>
            {spot && !space && <span className="spot">{spot.street && <b>{spot.street}</b>}{spot.cross && <i>& {spot.cross}</i>}{spot.town && <span>{spot.town}</span>}{exact && <small>{spot.at}</small>}</span>}
            {air && <span><Icon of={skyOf(air.sky, air.night)} size={24} />{air.time}{air.temperature !== null && `, ${degrees(air.temperature, metric)}`}</span>}
            {lot && <span>{lot}</span>}
            <Parcels />
            <Fellows />
            {coming && <span className="coming">Your ship: {tellTime(coming.left)} out{coming.feet ? `, ${away(coming.feet, metric)}` : ''}</span>}
          </div>
          {!job && !space && <Tracker out={false} />}
          <TitleCard wait={!!place || !!big} />
          {job && (
            <output className="job">
              <b>{job.title}</b>
              <span>{job.say}</span>
            </output>
          )}
          {big && <div key={big} className="big">{big}</div>}
          {place && (
            <div key={place.name} className="place" role="status">
              <b>{place.name}</b>
              <span>{place.say}</span>
            </div>
          )}
          {flight && (
            <output className="speed">
              <b>{Math.round(flight.fast * (metric ? 1.609 : 1)).toLocaleString('en-US')}</b> {metric ? 'km/h' : 'mph'}, {metric ? `${Math.round(flight.high * 0.3048).toLocaleString('en-US')} m` : `${flight.high.toLocaleString('en-US')} ft`} up
            </output>
          )}
          {driving !== null && (
            <output className="speed">
              <b>{Math.round(driving * (metric ? 1.609 : 1))}</b> {metric ? 'km/h' : 'mph'}
              {driving < 5 && <small><Cap of="KeyX" /> Get out</small>}
            </output>
          )}
          {!caught && !pad && !space && !sells && <p className="start">Click to look around with the mouse. <kbd>Esc</kbd> to pause and decide where to go.</p>}
          {sells && !letter && <TillView />}
          {asks && <div className="choices">{asks.map((a) => <button key={a.code} {...hold(a.code)}><Cap of={a.code} />{a.name}</button>)}</div>}
          {film !== null && !asks && <p className="passes" {...hold('Space')}><span className="keyed"><Heard>Hold Space to skip</Heard></span><span className="thumbed">Hold here to skip</span><i style={{ scale: `${film} 1` }} /></p>}
          {letter ? <LetterCard /> : talk ? <TalkBox /> : <Belt />}
          <Touch />
        </>
      )}
      {!over && <Chat again={ways.again} />}
      <div role="status">{caption && <p key={caption.id} className="caption"><Heard>{caption.text}</Heard></p>}</div>
      <div className="notes" role="status">{notes.map((n) => <p key={n.key ?? n.id}><Heard>{n.text}</Heard></p>)}</div>
      <NewAchievements />
      <Voices />
      {over && <Pause tab={over} {...ways} />}
    </div>
  )
}
/** What is on its way from the Heap, for as long as it is: how many, and about how long. */
function Parcels() {
  const story = useStory()
  const { bringing } = useHud()
  const [, again] = useState(0)
  const way = coming(story, clock(), bringing?.late)
  const on = !!way || !!bringing
  useEffect(() => { if (!on) return; const id = setInterval(() => again((n) => n + 1), 1000); return () => clearInterval(id) }, [on])
  return on && <span className="parcels" role="status"><Icon of="jobs" size={24} /><span>{bringing?.door ? 'Gus is at your door' : way && tellComing(way)}</span></span>
}
/** What a ship on sunlight has left of it: the farther out, the fewer rays, and a word for it. */
function SmallSun({ rays, say }: { rays: number; say: string }) {
  const [many, r] = [[0, 4, 6, 8, 10, 12][rays], [5, 5.5, 6.5, 7.5, 8.5, 9][rays]]
  return (
    <span className="sun" data-rays={rays}>
      <svg viewBox="-20 -20 40 40" aria-hidden>
        <path d={Array.from({ length: many }, (_, i) => { const a = (i / many) * Math.PI * 2; const [x, y] = [Math.cos(a), Math.sin(a)]; return `M${x * (r + 3.5)} ${y * (r + 3.5)}L${x * (r + 8)} ${y * (r + 8)}` }).join('')} />
        <circle r={r} />
      </svg>
      {say}
    </span>
  )
}
const LINE = 'rgb(18 16 31 / 0.75)'
const NAMES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
/** A strip of the horizon with the points of the compass, and where one is going. */
function Compass() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { metric } = useWishes()
  useEffect(() => {
    let count = 0
    let id = requestAnimationFrame(function draw() {
      id = requestAnimationFrame(draw)
      const el = canvas.current
      const out = voyaging()
      const game = out ? null : playing()
      const me = out ? out.strip() : game?.strip()
      const c = el?.getContext('2d')
      if (!el || !c || count++ % 2) return
      const [w, h, ratio] = [el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, 2)]
      if (el.width !== Math.round(w * ratio)) [el.width, el.height] = [Math.round(w * ratio), Math.round(h * ratio)]
      const style = getComputedStyle(el)
      const [ink, main, up, font] = [style.color, '#ff9a55', '#6cc4f7', style.fontFamily]
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.clearRect(0, 0, w, h)
      if (!me) return
      const facing = -me.yaw
      const wide = (Math.PI * 2) / 3 // how much of the horizon fits
      /** Where on the strip something in a direction lies, or null when it is behind. */
      const on = (a: number) => {
        const d = Math.atan2(Math.sin(a - facing), Math.cos(a - facing))
        return Math.abs(d) > wide / 2 ? null : w / 2 + (d / wide) * w
      }
      c.textAlign = 'center'
      c.lineCap = c.lineJoin = 'round'
      /** Everything here has a dark line around it, to be seen before any sky. */
      const inked = (path: Path2D, wide: number, color: string) => {
        Object.assign(c, { strokeStyle: LINE, lineWidth: wide + 3 })
        c.stroke(path)
        Object.assign(c, { strokeStyle: color, lineWidth: wide })
        c.stroke(path)
      }
      const write = (text: string, x: number, y: number, size: number, color: string) => {
        c.font = `700 ${size}px ${font}`
        Object.assign(c, { strokeStyle: LINE, lineWidth: 4, fillStyle: color })
        c.strokeText(text, x, y)
        c.fillText(text, x, y)
      }
      const north = me.north
      const ticks = new Path2D('M4 25H' + (w - 4))
      const names: [string, number, boolean][] = []
      for (let i = 0; i < 24; i++) {
        const x = on(north + (i / 24) * Math.PI * 2)
        if (x === null) continue
        ticks.moveTo(x, 25)
        ticks.lineTo(x, i % 6 ? 20 : 16)
        if (i % 3 === 0) names.push([NAMES[i / 3], x, i % 6 === 0])
      }
      inked(ticks, 1.5, ink)
      for (const [name, x, great] of names) write(name, x, great ? 17 : 15, great ? 21 : 14, ink)
      const mark = (at: Point | null, color: string, name = '') => {
        if (!at) return
        const [dx, dz] = [at[0] - me.x, at[1] - me.z]
        const a = Math.atan2(dx, -dz)
        // behind one, it waits at the edge on the side that is quicker
        const side = Math.sin(a - facing) > 0 ? w - 12 : 12
        const x = Math.max(12, Math.min(w - 12, on(a) ?? side))
        // behind one they all wait at the same edge, and there the first one wins
        if (tips.some((t) => Math.abs(t - x) < 12)) return
        tips.push(x)
        const tip = new Path2D(`M${x} 27L${x + 8} 40H${x - 8}Z`)
        inked(tip, 0.5, color)
        c.fillStyle = color
        c.fill(tip)
        c.textAlign = x < 40 ? 'left' : x > w - 40 ? 'right' : 'center'
        const said = away(Math.hypot(dx, dz), metric)
        // two that lie the same way would print one number over the other
        if (!told.some((t) => Math.abs(t - x) < 62)) write(said, x < 40 ? 2 : x > w - 40 ? w - 2 : x, 56, 16, color), told.push(x)
        // its name under it, where no other one is
        if (name && !taken.some((t) => Math.abs(t - x) < 130)) write(name, x < 40 ? 2 : x > w - 40 ? w - 2 : x, 73, 15, ink), taken.push(x)
        c.textAlign = 'center'
      }
      const [taken, told, tips]: [number[], number[], number[]] = [[], [], []]
      const others = () => { for (const m of me.marks) if (Math.hypot(m.at[0] - me.x, m.at[1] - me.z) > (m.least ?? 0)) mark(m.at, m.color, m.name) }
      if (!game) return others()
      // on another floor is further away than it looks from above
      const over = (o: Aim) => (o[2] === undefined || me.y === undefined ? 0 : o[2] - me.y)
      const far = (o: Aim) => Math.hypot(o[0] - me.x, o[1] - me.z) + (Math.abs(over(o)) > 5 ? 15 : 0)
      // the closest of the main story, and the closest of what can wait, in the colors that the list has
      const wants = game.wants().sort((a, b) => far(a) - far(b))
      for (const [near, color] of [[wants.find((o) => !o[3]), '#8dfc5a'], [wants.find((o) => o[3]), '#7cc8ff']] as const) if (near && far(near) > 9) mark([near[0], near[1]], color, far(near) < 100 && over(near) > 5 ? 'Upstairs' : far(near) < 100 && over(near) < -5 ? 'Downstairs' : '')
      mark(game.pin(), up)
      mark(game.target(), main)
      others()
    })
    return () => cancelAnimationFrame(id)
  }, [metric])
  return <canvas className="compass" ref={canvas} aria-hidden />
}

const hold = (code: string) => ({
  onPointerDown: (e: PointerEvent) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    press(code, true)
  },
  onPointerUp: () => press(code, false),
  onPointerCancel: () => press(code, false),
})
/** For thumbs. The left half of the screen walks, the rest of it looks around. Over the usual ones stands what a hint asks for right now. */
function Touch() {
  const way = useWay()
  const asked = useAsked(way)
  return (
    <div className="touch">
      <Stick />
      {asked.length > 0 && <div className="asked">{asked.map((k) => <button key={k.code} {...hold(k.code)}>{k.name}</button>)}</div>}
      <button onClick={() => setHud({ over: 'map' })}>Menu</button>
      {STANDING[way].map((k) => <button key={k.code} {...hold(k.code)}>{k.name}</button>)}
    </div>
  )
}
/** Where the walking thumb goes: a ring in the corner, which comes to wherever that thumb is put down. It only shows what game/play.ts reckons with. */
function Stick() {
  const ring = useRef<HTMLElement>(null)
  useEffect(() => {
    let of: Thumb | null = null
    const lean = (x: number, y: number) => {
      ring.current?.style.setProperty('--lean', `${x}px ${y}px`)
      if (of) ring.current?.style.setProperty('translate', `calc(${of.x}px - 50%) calc(${of.y}px - 50%)`)
      else ring.current?.style.removeProperty('translate')
    }
    const down = (e: globalThis.PointerEvent) => {
      if ((of && !e.isPrimary) || e.pointerType !== 'touch' || !(e.target instanceof HTMLCanvasElement) || e.clientX >= innerWidth * WALKS) return
      of = thumbOn(e.pointerId, e.clientX, e.clientY)
      lean(0, 0)
      if (ring.current) ring.current.dataset.on = ''
    }
    const move = (e: globalThis.PointerEvent) => {
      if (of?.id !== e.pointerId) return
      pushed(of, e.clientX, e.clientY)
      lean(e.clientX - of.x, e.clientY - of.y)
    }
    const up = (e: globalThis.PointerEvent) => {
      if (of?.id !== e.pointerId) return
      of = null
      lean(0, 0)
      delete ring.current?.dataset.on
    }
    const all = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const
    for (const [name, f] of all) addEventListener(name, f, { capture: true, passive: true })
    return () => { for (const [name, f] of all) removeEventListener(name, f, true) }
  }, [])
  return <i ref={ring} className="stick" aria-hidden><b /></i>
}

