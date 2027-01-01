'use client'
/** A model of ours on its way into the world: a file, how it stands, where, and whose work it is. Without a file only the rest of it changes. */
import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { type Credit, FREE, lacks, OWN, PERMITTED, programs } from '@/rules/home/credit'
import { filed, type Gathered, guessed, listed, plate, restood, type Stance, stood, WORKS } from '@/rules/home/outer/bring'
import { asText, type Opened, openModel } from '@/scene/homes/bringing'
import { call, type Work } from '~/lib/api'
import { facing, faces, measures, spotIn, weight } from '~/lib/say'
import { readBrought, shapeOf } from '~/lib/works'
import { Trouble } from './parts'
import Stand from './Stand'

const LEAST = 6 // feet
/** As it probably stood where it was made, without the plate that many come on. */
function first(g: Gathered): Stance {
  const at: Stance = { high: guessed(g, WORKS), turn: 0, tip: 0, off: 0 }
  const off = plate(stood(g, at))
  return off ? { ...at, off } : at
}
type Made = { glb: Uint8Array; size: [number, number, number]; faces: number }

export default function Bring({ of, onDone, onLeave }: { /** What it is about. Nothing: one more is added. */ of?: Work; onDone: (id: string) => void; onLeave: () => void }) {
  const added = !of || of.kind === 'added'
  const [name, setName] = useState(of?.name ?? '')
  const [where, setWhere] = useState(of?.at ? `${of.at.lat}, ${of.at.lon}` : '')
  const [turn, setTurn] = useState(String(of?.turn ?? 0))
  const was = of?.credit ?? {}
  const [own, setOwn] = useState(!!was.by && !was.what)
  const [c, setC] = useState({ what: was.what ?? '', by: was.by ?? '', at: was.at ?? '', license: was.license ?? '', changed: was.changed ?? '', with: was.with?.join(', ') ?? '' })
  const set = (k: keyof typeof c) => (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value })
  const [g, setG] = useState<Opened | null>(null)
  const [at, setAt] = useState<Stance | null>(null)
  const [made, setMade] = useState<Made | null>(null)
  const [reading, setReading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pick = async (file?: File) => {
    if (!file) return
    setReading(true), setError(''), setG(null), setMade(null)
    try {
      const o = await openModel(file, WORKS)
      setAt(first(o)), setG(o)
    } catch (e) { setError(`${file.name}: ${(e as Error).message}.`) }
    setReading(false)
  }
  const keep = async (n: number, kept: boolean) => {
    if (!g || !at) return
    setReading(true), setError('')
    try {
      const o = await g.again(kept ? g.out.filter((i) => i !== n) : [...g.out, n])
      setAt(restood(at, g, o, WORKS)), setG(o)
    } catch (e) { setError((e as Error).message) }
    setReading(false)
  }
  // a slider that is pulled asks again and again: only where it rests counts
  useEffect(() => {
    if (!g || !at) return
    const wait = setTimeout(() => {
      const s = stood(g, at)
      setMade({ glb: filed(s, g), size: [s.wide, s.high, s.deep], faces: s.paint.length })
    }, 140)
    return () => clearTimeout(wait)
  }, [g, at])
  const shape = useCallback(async () => (made ? readBrought(made.glb) : shapeOf(of!)), [made, of])
  const change = (to: Partial<Stance>) => setAt((o) => o && { ...o, ...to })

  const used = programs(c.with)
  const credit: Credit = {
    ...(!own && { what: c.what.trim() }), by: c.by.trim(), license: c.license,
    ...(!own && c.at.trim() && { at: c.at.trim() }), ...(!own && c.changed.trim() && { changed: c.changed.trim() }), ...(used.length && { with: used }),
  }
  const spot = spotIn(where)
  const clockwise = Number(turn || 0)
  const wrong = !made && !of?.model ? (reading || g ? 'Reading the model' : 'Choose a file') :
    made && Math.max(made.size[0], made.size[2]) > WORKS.wide ? `It is wider than ${WORKS.wide.toLocaleString('en-US')} feet. Make it smaller` :
    made && made.glb.length > WORKS.bytes ? `It has ${weight(made.glb.length)}, and ${weight(WORKS.bytes)} is the most. Save it with fewer parts` :
    added && name.trim().length < 2 ? 'What is it called on the map?' : added && !spot ? 'Where does it stand?' : added && !(Math.abs(clockwise) <= 360) ? 'The turn goes from 0 to 360' : lacks(credit)
  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (wrong) return
    setBusy(true), setError('')
    try {
      const { id } = await call<{ id: string }>('POST', of ? `/api/works/${of.id.replaceAll(' ', '_')}` : '/api/works', { ...(added && { name: name.trim(), at: spot, turn: clockwise }), ...(made && { glb: asText(made.glb) }), credit })
      onDone(id)
    } catch (e) { setError((e as Error).message), setBusy(false) }
  }
  const high = at ? at.high - at.off : 0
  return (
    <form className="bring" onSubmit={send}>
      {made || of ? <Stand shape={shape} /> : <figure className="board"><div className="viewer" aria-busy={reading} /></figure>}
      <div>
        <fieldset>
          <legend>The model</legend>
          <label>{of?.model ? 'Another file, if it needs one' : 'A GLB file'}<input type="file" accept=".glb,model/gltf-binary" disabled={reading || busy} onChange={(e) => void pick(e.target.files?.[0])} /></label>
          {reading && <p className="hint" role="status">Reading it…</p>}
          {at && g && <>
            <label>Height in feet<input type="number" min={LEAST} max={WORKS.high} step="any" value={+high.toFixed(1)} onChange={(e) => { const n = +e.target.value; if (n >= 1 && n <= WORKS.high) change({ high: n + at.off }) }} /></label>
            <label>Cut off at the foot: {at.off.toFixed(1)} ft<input type="range" min={0} max={Math.max(1, Math.min(60, at.high * 0.3))} step={0.1} value={at.off} onChange={(e) => change({ off: +e.target.value })} /></label>
            <div className="row">
              <button type="button" onClick={() => change({ turn: (at.turn + 270) % 360 })}>Turn left</button>
              <button type="button" onClick={() => change({ turn: (at.turn + 90) % 360 })}>Turn right</button>
              <button type="button" onClick={() => change({ tip: ((at.tip + 1) % 4) as Stance['tip'], off: 0 })}>Tip it over</button>
            </div>
            {made && <p className="hint">{measures(made.size)}. {faces(made.faces)}{g.faces > made.faces ? `, made from ${g.faces.toLocaleString('en-US')}` : ''}. {weight(made.glb.length)}.</p>}
            {g.parts.length > 1 && <details>
              <summary>{g.parts.length} parts{g.out.length > 0 && `, ${g.out.length} left out`}</summary>
              {listed(g).map((p) => <label key={p.n} className="check"><input type="checkbox" checked={p.kept} disabled={reading || busy || (p.kept && g.out.length === g.parts.length - 1)} onChange={(e) => void keep(p.n, e.target.checked)} />{p.name}, {faces(p.faces)}</label>)}
            </details>}
          </>}
        </fieldset>
        {added ? (
          <fieldset>
            <legend>Where it stands</legend>
            <label>Name on the map<input value={name} maxLength={80} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
            <label>Latitude and longitude<input value={where} placeholder="40.7516, -73.9754" autoComplete="off" onChange={(e) => setWhere(e.target.value)} /></label>
            <label>Turned clockwise, in degrees<input type="number" min={-360} max={360} step="any" value={turn} onChange={(e) => setTurn(e.target.value)} /></label>
            <p className="hint">Its front, which faces you first in the picture, looks {facing(clockwise)}. What the map has on that spot makes room.</p>
          </fieldset>
        ) : <p className="hint">It stands where ours stands, and turned the same way.</p>}
        <fieldset>
          <legend>Whose work it is</legend>
          <div className="row" role="group" aria-label="Whose work it is">
            <button type="button" aria-pressed={!own} onClick={() => { setOwn(false); setC({ ...c, license: '' }) }}>Somebody else’s</button>
            <button type="button" aria-pressed={own} onClick={() => { setOwn(true); setC({ ...c, license: OWN[0] }) }}>Ours</button>
          </div>
          {!own && <label>What it is called<input value={c.what} maxLength={80} autoComplete="off" onChange={set('what')} /></label>}
          <label>Who made it<input value={c.by} maxLength={80} autoComplete="off" onChange={set('by')} /></label>
          {!own && <label>The page it is from<input type="url" value={c.at} maxLength={300} autoComplete="off" placeholder="https://" onChange={set('at')} /></label>}
          <label>License<select value={c.license} onChange={set('license')}>
            <option value="" disabled>As it says on that page</option>
            {(own ? OWN : [...FREE, PERMITTED]).map((l) => <option key={l}>{l}</option>)}
          </select></label>
          {!own && <label>What was changed<input value={c.changed} maxLength={200} autoComplete="off" onChange={set('changed')} /></label>}
          <label>Made with<input value={c.with} maxLength={120} autoComplete="off" placeholder="Blender, Claude" onChange={set('with')} /></label>
        </fieldset>
        <Trouble say={error} />
        <div className="row">
          <button className="primary" disabled={busy || !!wrong}>{of ? 'Save' : 'Add it'}</button>
          <button type="button" onClick={onLeave}>Never mind</button>
        </div>
        <p className="hint last" role="status">{wrong && (/\?$/.test(wrong) ? wrong : `${wrong}.`)}</p>
      </div>
    </form>
  )
}
