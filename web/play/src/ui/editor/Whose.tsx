/** Whose work a home is, asked before a file comes in. What the file says stands there already, and only has to be confirmed. */
import { useState } from 'react'
import { type Credit as Of, FREE, lacks, OWN, PERMITTED, programs } from '@/rules/home/credit'
import { Credit } from '@/ui/Credit'

export function Whose({ name, was, me, busy, shared, onDone, onLeave }: { name: string; was: Of; me: string; busy: boolean; /** It is for everybody, so it needs a license that lets us pass it on. */ shared?: boolean; onDone: (c: Of) => void; onLeave: () => void }) {
  const [own, setOwn] = useState(was.what === undefined)
  const [c, setC] = useState({ what: was.what ?? '', by: was.by ?? me, at: was.at ?? '', license: was.license ?? '', changed: was.changed ?? '' })
  const [used, setUsed] = useState(was.with?.join(', ') ?? '')
  const set = (k: keyof typeof c) => (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value })
  const all: readonly string[] = shared ? (own ? OWN.slice(1) : FREE) : own ? OWN : [...FREE, PERMITTED]
  const license = all.includes(c.license) ? c.license : own ? (shared ? 'CC BY 4.0' : OWN[0]) : ''
  const [withThese, by] = [programs(used), c.by.trim()]
  const said: Of = {
    ...(!own && { what: c.what.trim() }), by, license, ...(!own && c.at.trim() && { at: c.at.trim() }), ...(c.changed.trim() && !own && { changed: c.changed.trim() }),
    ...(withThese.length && { with: withThese }), ...(was.accuracy && { accuracy: was.accuracy }),
  }
  const wrong = lacks(said)
  return (
    <form className="whose" aria-label={`Whose work is ${name}?`} onSubmit={(e) => { e.preventDefault(); if (!wrong) onDone(said) }}>
      <h2>Whose work is “{name}”?</h2>
      <div className="two" role="group" aria-label="Whose work it is">
        <button type="button" aria-pressed={own} onClick={() => { setOwn(true); if (!c.by) setC({ ...c, by: me }) }}>My own</button>
        <button type="button" aria-pressed={!own} onClick={() => { setOwn(false); if (c.by === me) setC({ ...c, by: '' }) }}>Somebody else’s</button>
      </div>
      {!own && <label>What it is called<input type="text" value={c.what} maxLength={80} autoComplete="off" placeholder="As its author calls it" onChange={set('what')} /></label>}
      <label>{own ? 'Your name, as others will read it' : 'Who made it'}<input type="text" value={c.by} maxLength={80} autoComplete="off" onChange={set('by')} /></label>
      {!own && <label>Where it is from<input type="text" inputMode="url" value={c.at} maxLength={300} autoComplete="off" placeholder="https://" onChange={set('at')} /></label>}
      <label>{own && !shared ? 'May others use it?' : 'License'}
        <select value={license} onChange={set('license')}>
          {!own && <option value="" disabled>As it says on that page</option>}
          {all.map((l) => <option key={l} value={l}>{own && l === OWN[0] ? 'No, only on my lots' : own && !shared ? `Yes, ${l}` : l === PERMITTED ? 'I asked, and may use it' : l}</option>)}
        </select>
      </label>
      {!own && <label>What you changed<input type="text" value={c.changed} maxLength={200} autoComplete="off" placeholder="Nothing, if nothing" onChange={set('changed')} /></label>}
      <label>Made with<input type="text" value={used} maxLength={120} autoComplete="off" placeholder="Blender, Claude, by hand" onChange={(e) => setUsed(e.target.value)} /></label>
      <p className="hint">{shared ? 'Everybody reads this at the building. Send only what you may pass on: licenses that forbid changes or any use for money don’t work here, and nothing out of Google, Apple or Bing does.' : own ? 'Is it your real home? Then don’t name its street anywhere here.' : 'Licenses that forbid changes, or any use for money, don’t work here.'}</p>
      {by && <div className="sample"><small>Its card will say</small><Credit of={{ credit: said }} /></div>}
      <div className="acts">
        <button className="primary" disabled={busy || !!wrong}>{shared ? 'Send it' : 'Bring it in'}</button>
        <button type="button" onClick={onLeave}>{shared ? 'Back' : 'Leave it out'}</button>
        {wrong && <span role="status">{wrong}</span>}
      </div>
    </form>
  )
}
