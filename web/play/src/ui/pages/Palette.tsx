'use client'
/** What one sees in the round glass at the taps of the lab: which of them are open, what they make, and everything that one has made so far. It fills the portal gun, and runs into the ring. */
import { DROPS, type Drop, hasDrop, KEPT, markOf, mixes, SHADES } from '@/rules/things/palette'
import { fill, load, useGlass } from '@/state/palette'
import { take } from '@/game/hands/tools'
import { playing, setHud } from '@/state/game'
import { useStory } from '@/state/story'

const Tube = ({ of, on, have }: { of: Drop; on: boolean; have: boolean }) => (
  <svg viewBox="0 0 60 104" aria-hidden strokeLinejoin="round" stroke="#14121f" strokeWidth="3.4">
    <path d="M18 12h24v50H18z" fill="#262a45" />
    {have && <><path d={on ? 'M19.7 24h20.6v36.3H19.7z' : 'M19.7 17h20.6v43.3H19.7z'} fill={SHADES[of].color} stroke="none" /><path d={on ? 'M19.7 24h20.6v4H19.7z' : 'M19.7 17h20.6v4H19.7z'} fill="#fff" fillOpacity="0.55" stroke="none" /></>}
    <path d="M24 18v34" stroke="#fff" strokeOpacity={have ? 0.75 : 0.2} strokeLinecap="round" />
    <path d="M18 12h24v50H18z" fill="none" />
    <path d="M14 5h32v8H14zM14 61h32v8H14z" fill="#e0a549" />
    <path d="M25 69h10v12H25z" fill="#aeb9c9" />
    {on && <path d="M26.5 88h7v16h-7z" fill={SHADES[of].color} />}
    <g transform={on ? 'rotate(62 30 80)' : undefined}><path d="M20 77h20v8H20z" fill="#5f6a8a" /><path d="M40 78h9v6h-9z" fill="#aeb9c9" /><circle cx="51" cy="81" r="5.4" fill={have ? SHADES[of].color : '#5f6a8a'} /></g>
  </svg>
)
export function Palette() {
  const s = useStory()
  const of = useGlass().filter((d) => hasDrop(s, d))
  const id = mixes(s, of)
  const back = () => { setHud({ over: null }); playing()?.resume() }
  const it = id && SHADES[id]
  const known = !!id && s.been.includes(markOf(id))
  const made = KEPT.filter((k) => s.been.includes(markOf(k)))
  return (
    <div className="palette">
      <div className="jars" role="group" aria-label="The taps">
        {DROPS.map((d) => {
          const [have, on] = [hasDrop(s, d), of.includes(d)]
          return (
            <button key={d} aria-pressed={on} disabled={!have} onClick={() => fill(on ? of.filter((o) => o !== d) : [...of, d])}>
              <Tube of={d} on={on} have={have} />
              <span>{have ? SHADES[d].name : 'Empty'}</span>
            </button>
          )
        })}
      </div>
      <div className="panel" aria-live="polite">
        <p className="sum">{of.length ? of.map((d) => SHADES[d].name).join(' + ') : 'All taps are off'}</p>
        <h2 style={it ? { color: `light-dark(color-mix(in srgb, ${it.color} 60%, #14121f), ${it.color})` } : undefined}>{!it ? 'Nothing' : known || of.length === 1 ? it.name : 'Something new'}</h2>
        <p>{!it ? 'Turn one on, and see what it does. Then turn on two.' : known ? `${it.verb}. ${it.does}.` : 'You have never seen what that does. There is one way to find out.'}</p>
        <div className="row">
          <button className="primary" disabled={!id} onClick={() => { if (id) load(id); take('portalgun'); back() }}>Fill your gun</button>
          <button disabled={!of.length} onClick={() => fill([])}>Turn them all off</button>
        </div>
      </div>
      {!!made.length && <><h3>What you have made</h3><ul>{made.map((k) => <li key={k}><i style={{ background: SHADES[k].color }} /><span>{SHADES[k].name}</span></li>)}</ul></>}
    </div>
  )
}
