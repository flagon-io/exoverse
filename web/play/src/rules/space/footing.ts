/** Where a door leads to when somebody asks for a world and not for a place on it. On foot one needs something to stand on. */
import { BODIES, type BodyId, body, bodyNamed, SITES, wild } from './planets'
import { isMade, systemOf } from './systems'

/** A place on it to stand: the one it is known for, or else some spot in the wild, or for a star that of one of its worlds. Nothing where there is only sky. */
export function groundOf(id: BodyId): string | null {
  if (id === 'earth' || !bodyNamed(id)) return null
  const b = body(id)
  if (b.port) return b.port
  const known = SITES.find((s) => s.on === id)
  if (known) return known.id
  if (b.star) {
    const worlds = isMade(id) ? systemOf(id) : BODIES.filter((o) => o.round?.id === id)
    for (const w of worlds) { const at = w.id !== id && !w.star ? groundOf(w.id) : null; if (at) return at }
    return null
  }
  return b.gravity && !b.pocket && !b.craft ? wild(id, 0, 0).id : null
}
