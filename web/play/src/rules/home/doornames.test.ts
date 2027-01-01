import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { apply } from './building'
import { doorNames } from './doornames'
import { form } from './forming'
import { raise } from './house'
import { open } from './opening'
import type { Plan } from './plan'

const home = (name: string) => JSON.parse(readFileSync(`../../content/homes/starters/${name}.json`, 'utf8')) as Plan
const called = (plan: Plan) => Object.fromEntries(doorNames(plan))

describe('what a door is called', () => {
  it.each(['family', 'bungalow', 'narrow', 'town'])('comes from the rooms beside it in %s', (name) => {
    expect(called(home(name))).toMatchSnapshot()
  })
  it('is told when one aims at it, and its id stays as it was', () => {
    const { DOORS } = raise(home('narrow'))
    expect(DOORS.find((d) => d.id === 'door.Door 1')?.name).toBe('Back door')
    expect(DOORS.find((d) => d.id === 'door.Front door')?.name).toBe('Front door')
  })
  it('is what its owner wrote, and no other door takes that name', () => {
    const plan = home('narrow')
    plan.floors.main.doors[1][0] = 'Sam’s way out'
    expect(called(plan)['Door 1']).toBeUndefined()
    const other = home('narrow')
    other.floors.main.doors[0][0] = 'Back door'
    expect(called(other)['Door 1']).toBe('Back door 2')
  })
  it('leaves a home alone whose doors all have names', () => {
    const plan = home('narrow')
    for (const f of Object.values(plan.floors)) f.doors.forEach((d, i) => (d[0] = `The ${i}`))
    expect(doorNames(plan).size).toBe(0)
  })
  it('goes with the name that somebody gives a room', () => {
    const { form: f } = open(home('bungalow'))
    const b = f.buildings[0]
    const next = apply(f, { of: b.id, do: 'set_room', room: b.rooms.find((r) => r.name === 'Study')!.id, to: { name: 'Nursery' } })
    expect(called(form(next).plan)['Door 5']).toBe('Nursery door')
    expect(next.devices.filter((d) => d.room === 'Study')).toEqual([])
  })
  it('knows a closet, and a room by what stands in it', () => {
    const plan = home('bungalow')
    for (const d of plan.floors.main.devices) d.room = ''
    expect(Object.values(called(plan)).filter((n) => /Bathroom|Bedroom/.test(n)).length).toBeGreaterThan(1)
  })
})
