/** Where a famous thing isn't as we drew it, or has come since: for the map from afar, which knows all the others by itself. */
import type { Room } from '@/rules/earth/landmarks'
import { call } from '@/state/live'

let asked: Promise<Room[]> | null = null
/** Once for a visit. Without an answer everything makes room where it always did. */
export const rooms = () => (asked ??= call<Room[]>('GET', '/api/world/works').catch((e: Error) => {
  console.warn('No list of what was added:', e.message)
  asked = null
  return []
}))
