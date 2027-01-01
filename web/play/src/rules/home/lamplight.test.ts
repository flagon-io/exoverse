import { describe,expect,it } from 'vitest'
import { inside } from './house'
import { HOME } from './house'
import { barriers,clear } from './lamplight'
import { DEVICES } from './plan'


describe('lamplight', () => {
  it('hangs every light inside, under its ceiling, and has every switch on a wall', () => {
    for (const d of DEVICES) {
      if (d.kind === 'wallswitch') {
        const [a, b] = [Math.cos(((d.turn - 90) * Math.PI) / 180), Math.sin(((d.turn - 90) * Math.PI) / 180)]
        const [x, z] = [d.at[0] + a * 0.3, d.at[1] + b * 0.3]
        // the shed has walls of its own, which are part of the yard
        if (d.room === 'Outdoors') expect(HOME.BLOCKS.some((k) => k.kind === 'siding' && inside(k.outline, x, z)), d.id).toBe(true)
        else expect(clear(barriers(HOME, d.floor, () => true), d.at[0] - a * 0.1, d.at[1] - b * 0.1, d.at[0] + a * 0.5, d.at[1] + b * 0.5), d.id).toBe(0)
      } else if (d.id.startsWith('light.') && d.room !== 'Outdoors' && !d.group) for (const [x, z] of d.spots ?? [d.at]) expect(HOME.zone(d.floor, x, z), d.id).toBeDefined()
    }
  })
})
