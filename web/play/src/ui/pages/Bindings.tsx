/** Which key does what, and a way to change it: click a key, press another. */
import { useEffect, useState } from 'react'
import { ACTS, alsoOn, capOf, keyFor, whyNot } from '@/rules/base/binds'
import { pickKey, rebind, useBinds, usualKeys } from '@/engine/input/binds'

export function Bindings() {
  const binds = useBinds()
  const [picking, pick] = useState<string | null>(null)
  const [said, say] = useState('')
  useEffect(() => {
    if (!picking) return
    return pickKey((code) => {
      if (code === 'Escape') return pick(null)
      const no = whyNot(code)
      if (no) return say(no)
      const other = alsoOn(binds, picking, code)
      rebind(picking, code)
      say(other ? `Swapped. “${other.does.split(/[.,]/)[0]}” is on ${capOf(keyFor(binds, picking))} now` : '')
      pick(null)
    })
  }, [picking, binds])
  const changed = Object.keys(binds).length
  return (
    <section className="binds">
      <header>
        <div><h3>Keys</h3><p role="status">{picking ? 'Press the key you want, or Escape to leave it' : said || 'Click a key to change it. Two that collide swap places.'}</p></div>
        <button type="button" disabled={!changed} onClick={() => (usualKeys(), say('All of them are back to usual'))}>Back to usual</button>
      </header>
      <div className="groups">
        {ACTS.map((g) => (
          <div key={g.name}>
            <h4>{g.name}</h4>
            <ul>{g.acts.map((a) => (
              <li key={a.key}>
                <span>{a.does}</span>
                <button type="button" aria-label={`${a.does}: ${capOf(keyFor(binds, a.key))}. Change it`} aria-pressed={picking === a.key} data-changed={!!binds[a.key]} onClick={() => (say(''), pick(picking === a.key ? null : a.key))}><kbd>{picking === a.key ? '…' : capOf(keyFor(binds, a.key))}</kbd></button>
              </li>
            ))}</ul>
          </div>
        ))}
        <div>
          <h4>Always the same</h4>
          <ul>
            <li><span>Pause, and out of everything</span><kbd>Esc</kbd></li>
            <li><span>What is on your belt. The wheel turns through it</span><kbd>1 to 0</kbd></li>
            <li><span>Look, and use</span><kbd>Mouse</kbd></li>
            <li><span>Rush, or land, while you fly</span><kbd>{capOf(keyFor(binds, 'KeyW'))} or {capOf(keyFor(binds, 'Space'))} twice</kbd></li>
          </ul>
        </div>
      </div>
    </section>
  )
}
