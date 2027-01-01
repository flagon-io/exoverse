/** The controller: how it looks around, and which of its buttons does what. */
import { useEffect, useState } from 'react'
import { DEEDS, nameOf, SECONDS, STICKS, wireOf } from '@/rules/base/pad'
import { Pick, Row } from './Options'
import { pickWire, rumble, usePad, usualWires, wire, wishPad } from '@/engine/input/pad'
import { Glyph } from '@/ui/hud/Said'

const STICK_NAMES = { lx: 'Left stick, sideways: push it right', ly: 'Left stick, up and down: pull it back', rx: 'Right stick, sideways: push it right', ry: 'Right stick, up and down: pull it back' }
export function PadPage() {
  const { kind, id, known, wishes } = usePad()
  const [picking, pick] = useState<string | null>(null)
  useEffect(() => {
    if (!picking) return
    const stop = pickWire(picking[0] !== 'b', (to) => { wire(picking, to); pick(null) })
    // somebody who has changed their mind has a keyboard, or waits
    const t = setTimeout(() => pick(null), 8000)
    return () => { stop(); clearTimeout(t) }
  }, [picking])
  const slide = (name: string, value: number, min: number, max: number, step: number, text: string, set: (v: number) => void) => (
    <Row name={name}><label className="slide"><input type="range" aria-label={name} aria-valuetext={text} {...{ min, max, step, value }} onChange={(e) => set(+e.target.value)} /><output>{text}</output></label></Row>
  )
  const flag = (name: string, on: boolean, yes: string, no: string, set: (v: boolean) => void) => <Row name={name}><Pick name={name} value={+on} all={[[1, yes], [0, no]]} set={(v) => set(!!v)} /></Row>
  const wires = wishes.wires[id] ?? {}
  const shown = kind ?? 'letters'
  const line = (part: string, does: string, glyph: React.ReactNode) => (
    <li key={part}><span>{does}</span><button type="button" disabled={!kind} aria-label={`${does}. Change it`} aria-pressed={picking === part} data-changed={!!wires[part]} onClick={() => pick(picking === part ? null : part)}>{picking === part ? '…' : glyph}</button></li>
  )
  return (
    <>
      <p role="status">{kind ? `Connected.${known ? '' : ' This browser doesn’t know it, so its buttons are a guess. Put them right below.'}` : 'Nothing is connected. Plug one in, or pair it, and press any button on it.'}</p>
      {slide('Look around', wishes.look, 0.3, 3, 0.1, `${wishes.look.toFixed(1)}×`, (look) => wishPad({ look }))}
      {flag('Up and down', wishes.upside, 'Turned around', 'Usual', (upside) => wishPad({ upside }))}
      {slide('Sticks at rest', wishes.dead, 0.05, 0.4, 0.01, `${Math.round(wishes.dead * 100)}%`, (dead) => wishPad({ dead }))}
      {flag('Shaking', wishes.rumble, 'On', 'Off', (on) => { wishPad({ rumble: on }); if (on) rumble(0.6) })}
      <section className="binds">
        <header>
          <div><h3>Buttons</h3><p role="status">{picking ? (picking[0] === 'b' ? 'Press the button you want for it' : 'Move the stick that way, all of it') : 'Pick one to put it on another button. Two that collide swap places.'}</p></div>
          <button type="button" disabled={!Object.keys(wires).length} onClick={usualWires}>Back to usual</button>
        </header>
        <div className="groups">
          <div><h4>On foot, at the wheel, in the ship</h4><ul>{DEEDS.map(([b, does]) => line(`b${b}`, does, <Glyph button={wireOf(wires, `b${b}`)[0] === 'b' && +wireOf(wires, `b${b}`).slice(1) < 16 ? +wireOf(wires, `b${b}`).slice(1) : b} kind={shown} />))}</ul></div>
          <div><h4>With <Glyph button={4} kind={shown} /> held</h4><ul>{SECONDS.map(([b, does]) => <li key={b}><span>{does}</span><Glyph button={b} kind={shown} /></li>)}</ul></div>
          {!known && kind && <div><h4>Sticks</h4><ul>{STICKS.map((s) => line(s, STICK_NAMES[s], wireOf(wires, s)))}</ul></div>}
          <div><h4>In menus</h4><ul>
            <li><span>Go through it</span><Glyph button={12} kind={shown} /></li><li><span>Yes</span><Glyph button={0} kind={shown} /></li><li><span>Back</span><Glyph button={1} kind={shown} /></li>
            <li><span>Next page</span><Glyph button={5} kind={shown} /></li><li><span>On a map the left stick points, and the triggers bring it closer</span><Glyph button={7} kind={shown} /></li><li><span>The right stick scrolls</span></li>
          </ul></div>
        </div>
      </section>
      <p>{kind ? `The first button is ${nameOf(0, shown)}. ` : ''}Names and addresses still need a keyboard.</p>
    </>
  )
}
