import { afterEach, expect, it, vi } from 'vitest'
import { closeTill, openTill, till, tillWalk } from './till'

vi.stubGlobal('window', globalThis)
vi.stubGlobal('document', { pointerLockElement: null, exitPointerLock() {}, addEventListener() {}, removeEventListener() {} })
const row = { key: 'a', name: 'A', price: '$1', each: 1, most: 1, no: '', say: '', buy: () => null }
const open = () => openTill({ name: 'Shop', band: '#000', ink: '#fff', says: 'Hello', rows: () => [row], here: () => true })
afterEach(() => closeTill(false))

// the street and the ground of Exo both tell it what one's feet do, and there is nothing else that differs between them
it('closes the list on whoever walks off, and not on whoever shuffles', () => {
  open()
  expect(till().open).not.toBeNull()
  for (let i = 0; i < 40; i++) { tillWalk(1, 0, 0.02); tillWalk(0, 0, 0.02) }
  expect(till().open).not.toBeNull()
  for (let i = 0; i < 30; i++) tillWalk(-1, 0, 0.02)
  expect(till().open).toBeNull()
})
