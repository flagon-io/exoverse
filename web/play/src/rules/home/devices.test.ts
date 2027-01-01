import { beforeEach,describe,expect,it,vi } from 'vitest'
import { connect,controls,deviceStates,toggle } from './devices'
import { type Hub,standIn,type States } from './hub'
import { DEVICES } from './plan'

beforeEach(() => connect(standIn()))

describe('devices', () => {
  it('has a state from the stand-in for everything that can be controlled', () => {
    for (const d of DEVICES) if (controls(d).length) expect(deviceStates()[d.id], d.id).toBeDefined()
  })
  it('shows a change when the hub reports it, not when it is asked for', async () => {
    let report: (s: States) => void = () => {}
    const asked: unknown[] = []
    const hub: Hub = {
      real: true,
      watch: (changed) => ((report = changed), changed({ 'light.front-door': { on: false } }), () => {}),
      set: async (...change) => void asked.push(change),
    }
    connect(hub)
    toggle('light.front-door')
    await Promise.resolve()
    expect(asked).toEqual([['light.front-door', { on: true }]])
    expect(deviceStates()['light.front-door'].on).toBe(false)
    report({ 'light.front-door': { on: true } })
    expect(deviceStates()['light.front-door'].on).toBe(true)
  })
  it("says so when a device doesn't respond", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    connect({ real: true, watch: (changed) => (changed({ 'light.front-door': { on: false } }), () => {}), set: () => Promise.reject(new Error('no')) })
    toggle('light.front-door')
    await new Promise((r) => setTimeout(r))
    expect(deviceStates()['light.front-door']).toMatchObject({ on: false, problem: "didn't respond" })
  })
})
