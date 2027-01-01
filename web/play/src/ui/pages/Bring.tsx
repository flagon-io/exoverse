/** A model of a real building on its way to everybody: a file, how it stands in its street, and whose work it is. An admin lets it in. */
import { useEffect, useRef, useState } from 'react'
import type { Exploring, Shown } from '@/game/explore'
import type { Where } from '@/rules/base/answers'
import { readGlb } from '@/rules/base/glb'
import { filed, type Gathered, guessed, listed, plate, restood, type Stance, stood, WORKS } from '@/rules/home/outer/bring'
import { asText, type Opened, openModel } from '@/scene/homes/bringing'
import { call, useServer } from '@/state/live'
import { useMe } from '@/state/me'
import { useWishes } from '@/engine/base/wishes'
import { useWork } from '@/ui/door/Parts'
import { SITE } from '@/rules/base/servers'
import { Whose } from '@/ui/editor/Whose'

export type Site = NonNullable<Shown['site']>
/** One that somebody brought, as the server tells them. */
type Mine = { id: string; state: 'waiting' | 'in' | 'back'; name: string; near?: string; at: Where; came: number; why?: string; /** What it goes by, for as long as it stands there. */ work?: string }
type Made = { glb: Uint8Array; size: [number, number, number] }

const LEAST = 6 // feet
const FAR = 80 // and how far it can be moved from the middle of the building
/** As high as the building on the map, if that is known, and without the plate that many come on. */
function first(g: Gathered, high: number): Stance {
  const at: Stance = { high: high >= LEAST * 2 ? high : guessed(g, WORKS), turn: 0, tip: 0, off: 0 }
  const off = plate(stood(g, at))
  return off ? { ...at, high: at.high + off, off } : at
}

export function Bring({ site, explore, onLeave }: { site: Site; explore: () => Exploring | null; onLeave: () => void }) {
  const me = useMe()
  const { metric } = useWishes()
  const { run, busy, said } = useWork()
  const [name, setName] = useState('')
  const [g, setG] = useState<Opened | null>(null)
  const [at, setAt] = useState<Stance | null>(null)
  /** Feet to its right and to its front, and degrees, from how the building of the map lies. */
  const [off, setOff] = useState({ x: 0, z: 0, turn: 0 })
  const [made, setMade] = useState<Made | null>(null)
  const [map, setMap] = useState(false)
  const [reading, setReading] = useState(false)
  const [wrong, setWrong] = useState('')
  const [whose, setWhose] = useState(false)
  const [done, setDone] = useState<'waiting' | 'in' | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const live = useRef(true)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])

  const turn = site.turn + off.turn
  const a = (turn * Math.PI) / 180
  const where: Where = { ...site.at, x: site.at.x + off.x * Math.cos(a) - off.z * Math.sin(a), z: site.at.z + off.x * Math.sin(a) + off.z * Math.cos(a) }
  const read = async (from: () => Promise<Opened>, then: (o: Opened) => Stance, called = '') => {
    setReading(true), setWrong('')
    try {
      const o = await from()
      if (live.current) setAt(then(o)), setG(o)
    } catch (e) { setWrong(`${called}${(e as Error).message}.`) }
    setReading(false)
  }
  const pick = (file?: File) => file && void read(() => openModel(file, WORKS), (o) => first(o, site.high), `${file.name}: `)
  const keep = (n: number, kept: boolean) => g && at && void read(() => g.again(kept ? g.out.filter((i) => i !== n) : [...g.out, n]), (o) => restood(at, g, o, WORKS))
  // a slider that is pulled asks again and again: only where it rests counts
  useEffect(() => {
    if (!g || !at) return
    const wait = setTimeout(() => { const s = stood(g, at); setMade({ glb: filed(s, g), size: [s.wide, s.high, s.deep] }) }, 120)
    return () => clearTimeout(wait)
  }, [g, at])
  const { e, s, x, z } = where
  useEffect(() => {
    if (made && !done) explore()?.tryOn(map ? null : { at: { e, s, x, z }, turn, size: made.size, parts: readGlb(made.glb) })
  }, [made, map, done, explore, e, s, x, z, turn])
  useEffect(() => () => explore()?.tryOn(null), [explore])

  const change = (to: Partial<Stance>) => setAt((o) => o && { ...o, ...to })
  const feet = (n: number) => (metric ? `${Math.round(n * 0.3048)} m` : `${Math.round(n)} ft`)
  const say = ([w, h, d]: readonly number[]) => `${feet(w)} wide, ${feet(d)} deep, ${feet(h)} high`
  const high = at ? at.high - at.off : 0
  const unit = metric ? 0.3048 : 1
  const no = !made ? 'Choose a file' : made.glb.length > WORKS.bytes ? 'It is still too large. Leave out some of its parts' : Math.max(made.size[0], made.size[2]) > WORKS.wide ? 'It is too wide. Make it smaller' : name.trim().length < 2 ? 'What is the building called?' : ''

  if (done) return (
    <section className="about bringing" aria-live="polite">
      <h2>{name}</h2>
      <p>{done === 'in' ? 'It stands there now, for everybody.' : 'Thank you. It waits for an admin to look at it, and you hear about it here, under “Buildings you brought”.'}</p>
      <button className="primary" onClick={onLeave}>Done</button>
    </section>
  )
  if (whose) return (
    <section className="about bringing">
      <Whose name={name} was={{}} me={me?.name ?? ''} busy={busy} shared onLeave={() => setWhose(false)} onDone={(credit) => void run(async () => {
        const { state } = await call<{ state: 'waiting' | 'in' }>('POST', '/api/brought', { name: name.trim(), at: where, turn, glb: asText(made!.glb), credit })
        explore()?.tryOn(null)
        setDone(state)
        if (state === 'in') explore()?.anew()
      })} />
      {said}
    </section>
  )
  return (
    <section className="about bringing">
      <h2>Bring a model</h2>
      <p>{site.high > 0 ? `The map says ${say([site.wide, site.high, site.deep])}.` : 'The map doesn’t know how high it is.'}</p>
      <label>Its name<input type="text" value={name} maxLength={80} autoComplete="off" placeholder="What people call it" onChange={(e) => setName(e.target.value)} /></label>
      <button type="button" disabled={reading} onClick={() => file.current?.click()}>{g ? 'Another file' : 'Choose a GLB file'}</button>
      <input ref={file} type="file" hidden accept=".glb,model/gltf-binary" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      {reading && <p role="status">Reading it…</p>}
      {wrong && <p role="alert" className="wrong">{wrong}</p>}
      {g && at && <>
        <label className="slide">Height<output>{feet(high)}</output><input type="range" aria-label="Height" min={LEAST * unit} max={Math.max(site.high * 2, high * 1.5, 60) * unit} step={metric ? 0.1 : 0.5} value={high * unit} onChange={(e) => change({ high: +e.target.value / unit + at.off })} /></label>
        <label className="slide">Turn<output>{off.turn}°</output><input type="range" aria-label="Turn" min={-45} max={45} step={0.5} value={off.turn} onChange={(e) => setOff({ ...off, turn: +e.target.value })} /></label>
        <label className="slide">Left and right<output>{feet(off.x)}</output><input type="range" aria-label="Left and right" min={-FAR} max={FAR} step={0.5} value={off.x} onChange={(e) => setOff({ ...off, x: +e.target.value })} /></label>
        <label className="slide">Back and forth<output>{feet(off.z)}</output><input type="range" aria-label="Back and forth" min={-FAR} max={FAR} step={0.5} value={off.z} onChange={(e) => setOff({ ...off, z: +e.target.value })} /></label>
        <label className="slide">Cut off at the foot<output>{at.off.toFixed(1)} ft</output><input type="range" aria-label="Cut off at the foot" min={0} max={Math.max(1, Math.min(60, at.high * 0.3))} step={0.1} value={at.off} onChange={(e) => change({ off: +e.target.value })} /></label>
        <div className="row">
          <button type="button" onClick={() => change({ turn: (at.turn + 90) % 360 })}>Quarter turn</button>
          <button type="button" onClick={() => change({ tip: ((at.tip + 1) % 4) as Stance['tip'], off: 0 })}>Tip it over</button>
        </div>
        <button type="button" aria-pressed={map} onClick={() => setMap(!map)}>{map ? 'Show the model' : 'Show what the map has'}</button>
        {made && <p className="small">Yours is {say(made.size)}.</p>}
        {g.parts.length > 1 && <details>
          <summary>{g.parts.length} parts{g.out.length > 0 && `, ${g.out.length} left out`}</summary>
          {listed(g).map((p) => <label key={p.n} className="check"><input type="checkbox" checked={p.kept} disabled={reading || (p.kept && g.out.length === g.parts.length - 1)} onChange={(e) => keep(p.n, e.target.checked)} />{p.name}</label>)}
        </details>}
      </>}
      <div className="row">
        <button className="primary" disabled={!!no || reading} onClick={() => setWhose(true)}>Go on</button>
        <button onClick={onLeave}>Never mind</button>
      </div>
      {g && no && made && <p className="small" role="status">{no}.</p>}
      <p className="small">Only buildings that anybody can see from the street, and no homes. <a href={`${SITE}/docs/bring-a-building`} target="_blank" rel="noreferrer">How it works</a></p>
    </section>
  )
}

const STATES = { waiting: 'Waits for an admin', in: 'It stands there', back: 'Sent back' }
/** What somebody brought, and what came of it. */
export function Brought({ onGo }: { onGo: (to: Where, name: string) => void }) {
  const { data } = useServer<Mine[]>('/api/brought', 'brought')
  const { run, busy, said } = useWork()
  const [gone, setGone] = useState<string[]>([])
  const [wide] = useState(() => innerWidth > 760) // on a phone the list would lie over the map
  const all = (data ?? []).filter((b) => !gone.includes(b.id))
  if (!all.length) return null
  return (
    <details className="brought" open={wide && all.some((b) => b.state !== 'in')}>
      <summary>Buildings you brought</summary>
      <ul>{all.map((b) => (
        <li key={b.id}>
          <button onClick={() => onGo(b.at, b.name)}>{b.name}<small>{b.state === 'in' && !b.work ? 'It was taken away again' : STATES[b.state]}{b.why && `: ${b.why}`}</small></button>
          {b.state !== 'in' && <button className="away" disabled={busy} aria-label={b.state === 'waiting' ? `Take back ${b.name}` : `Take ${b.name} off the list`} onClick={() => void run(async () => { await call('DELETE', `/api/brought/${b.id}`); setGone((o) => [...o, b.id]) })}>✕</button>}
        </li>
      ))}</ul>
      {said}
    </details>
  )
}
