import { type ReactNode, useState } from 'react'
import { Card } from '@/ui/Card'
import { bulbs, type Color, controls, css, dim, status, tint, toggle, useDevices } from '@/rules/home/devices'
import { DEVICES } from '@/rules/home/plan'

const WHITES: [string, number][] = [['Candle', 2000], ['Warm', 2700], ['Neutral', 4000], ['Daylight', 6500]]
const HUES: [string, number][] = [['Red', 0], ['Orange', 28], ['Yellow', 52], ['Green', 125], ['Cyan', 185], ['Blue', 225], ['Purple', 270], ['Pink', 325]]
const same = (a?: Color, b?: Color) => JSON.stringify(a) === JSON.stringify(b)

/** Everything a device can do, on one card. The plan, the house and the list all open this one. A switch has the card of the lights it works. */
export function Controls({ id, onClose }: { id: string; onClose: () => void }) {
  const lights = DEVICES.find((d) => d.id === id)?.works
  const [at, setAt] = useState(0)
  if (!lights?.length) return <One id={id} onClose={onClose} />
  return <One key={lights[at]} id={lights[at]} onClose={onClose}>
    {lights.length > 1 && <div className="choice" role="group" aria-label="Which light">
      {lights.map((l, i) => <button key={l} aria-pressed={i === at} onClick={() => setAt(i)}>{DEVICES.find((d) => d.id === l)?.name ?? l}</button>)}
    </div>}
  </One>
}
function One({ id, onClose, children }: { id: string; onClose: () => void; children?: ReactNode }) {
  const states = useDevices()
  const [one, setOne] = useState<string | null>(null) // a single bulb of the light, instead of all of them
  const whole = DEVICES.find((d) => d.id === id)
  if (!whole) return null
  const device = DEVICES.find((d) => d.id === one && d.group === id) ?? whole
  const s = states[device.id]
  const has = controls(device)
  const members = bulbs(id)
  const hue = s?.color && 'hue' in s.color ? s.color.hue : 0
  return (
    <Card name={whole.name} onClose={onClose}>
      <header>
        <div>
          <h2>{whole.name}</h2>
          <p>
            {whole.room}
            {status(device, s) && `, ${status(device, s)}`}
          </p>
        </div>
        <button aria-label="Close" onClick={onClose}>
          ×
        </button>
      </header>
      {children}
      {members.length > 1 && (
        <div className="choice" role="group" aria-label="Which bulb">
          <button aria-pressed={device === whole} onClick={() => setOne(null)}>All</button>
          {members.map((b, i) => (
            <button key={b} aria-pressed={device.id === b} aria-label={`Bulb ${i + 1}`} onClick={() => setOne(b)}>
              {i + 1}
            </button>
          ))}
        </div>
      )}
      {has.includes('power') && s && (
        <button className="power" aria-pressed={!!s.on} onClick={() => toggle(device.id)}>
          {device.kind === 'cover' ? (s.on ? 'Close' : 'Open') : s.on ? 'Turn off' : 'Turn on'}
        </button>
      )}
      {has.includes('level') && (
        <label>
          Brightness
          <input type="range" min={1} max={100} value={s?.level ?? 100} onChange={(e) => dim(device.id, +e.target.value)} />
        </label>
      )}
      {has.includes('color') && (
        <>
          <div className="swatches" role="group" aria-label="Color">
            {[...WHITES.map(([name, kelvin]): [string, Color] => [name, { kelvin }]), ...HUES.map(([name, h]): [string, Color] => [name, { hue: h, saturation: 100 }])].map(([name, color]) => (
              <button key={name} title={name} aria-label={name} aria-pressed={!!s?.on && same(s.color, color)} style={{ background: css(color) }} onClick={() => tint(device.id, color)} />
            ))}
          </div>
          <label>
            Hue
            <input className="hue" type="range" min={0} max={359} value={hue} onChange={(e) => tint(device.id, { hue: +e.target.value, saturation: 100 })} />
          </label>
        </>
      )}
      <dl>
        {whole.note && <Fact name="What" value={whole.note} />}
      </dl>
    </Card>
  )
}
const Fact = ({ name, value }: { name: string; value: string }) => (
  <div>
    <dt>{name}</dt>
    <dd>{value}</dd>
  </div>
)
