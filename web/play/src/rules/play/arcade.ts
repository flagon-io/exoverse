/** The game on the computers at home: a ball, a bat, and a wall to knock down. The field is 160 wide and 100 high, y up. */
export const FIELD = { w: 160, h: 100, cols: 10, rows: 5, top: 90, tall: 6, bat: 5, r: 2 }
export type Bricks = { bat: number; ball: { x: number; y: number; vx: number; vy: number }; /** The ball waits on the bat until it is sent off. */ held: boolean; wall: boolean[]; left: number; score: number; level: number }
export type Blow = 'brick' | 'bat' | 'side' | 'lost' | 'cleared' | 'over'

const wall = () => Array.from({ length: FIELD.cols * FIELD.rows }, () => true)
export const bricks = (): Bricks => ({ bat: FIELD.w / 2, ball: { x: FIELD.w / 2, y: FIELD.bat + 4, vx: 0, vy: 0 }, held: true, wall: wall(), left: 3, score: 0, level: 1 })
/** The bat gets narrower and the ball faster with every wall, up to a point. */
export const wide = (g: Bricks) => Math.max(16, 30 - g.level * 2)
const fast = (g: Bricks) => Math.min(150, 78 + g.level * 9 + g.score * 0.12)
export const brickAt = (i: number) => {
  const w = FIELD.w / FIELD.cols
  return { x: (i % FIELD.cols) * w, y: FIELD.top - (Math.floor(i / FIELD.cols) + 1) * FIELD.tall, w, h: FIELD.tall }
}
/** Sends the ball off, a little to one side. */
export function launch(g: Bricks, side: number) {
  if (!g.held || !g.left) return
  const a = 0.35 * (side < 0 ? -1 : 1)
  Object.assign(g.ball, { vx: Math.sin(a) * fast(g), vy: Math.cos(a) * fast(g) })
  g.held = false
}
/** Moves everything on. steer: -1 to 1. Says what happened. */
export function play(g: Bricks, seconds: number, steer: number): Blow[] {
  const blows: Blow[] = []
  if (!g.left) return blows
  const half = wide(g) / 2
  const steps = Math.max(1, Math.ceil(seconds / 0.008)) // a ball covers less than its own size in one of these
  const dt = seconds / steps
  for (let n = 0; n < steps; n++) {
    g.bat = Math.max(half, Math.min(FIELD.w - half, g.bat + steer * 125 * dt))
    const b = g.ball
    if (g.held) {
      Object.assign(b, { x: g.bat, y: FIELD.bat + FIELD.r + 1, vx: 0, vy: 0 })
      continue
    }
    b.x += b.vx * dt
    b.y += b.vy * dt
    if ((b.x < FIELD.r && b.vx < 0) || (b.x > FIELD.w - FIELD.r && b.vx > 0)) { b.vx = -b.vx; blows.push('side') }
    if (b.y > FIELD.h - FIELD.r && b.vy > 0) { b.vy = -b.vy; blows.push('side') }
    if (b.vy < 0 && b.y < FIELD.bat + FIELD.r && b.y > FIELD.bat - 2 && Math.abs(b.x - g.bat) < half + FIELD.r) {
      // where it meets the bat decides where it goes, never quite flat
      const a = Math.max(-1, Math.min(1, (b.x - g.bat) / half)) * 1.05
      Object.assign(b, { vx: Math.sin(a) * fast(g), vy: Math.cos(a) * fast(g) })
      blows.push('bat')
    }
    if (b.y < -FIELD.r * 2) {
      g.left--
      g.held = true
      blows.push('lost')
      if (!g.left) { blows.push('over'); return blows }
      continue
    }
    const i = g.wall.findIndex((up, k) => {
      if (!up) return false
      const q = brickAt(k)
      return b.x > q.x - FIELD.r && b.x < q.x + q.w + FIELD.r && b.y > q.y - FIELD.r && b.y < q.y + q.h + FIELD.r
    })
    if (i < 0) continue
    const q = brickAt(i)
    // off the side it went in the least from
    const [u, v] = [Math.min(b.x - q.x, q.x + q.w - b.x), Math.min(b.y - q.y, q.y + q.h - b.y)]
    if (u < v) b.vx = Math.abs(b.vx) * (b.x < q.x + q.w / 2 ? -1 : 1)
    else b.vy = Math.abs(b.vy) * (b.y < q.y + q.h / 2 ? -1 : 1)
    g.wall[i] = false
    g.score += (FIELD.rows - Math.floor(i / FIELD.cols)) * 5
    blows.push('brick')
    if (g.wall.every((up) => !up)) {
      Object.assign(g, { wall: wall(), level: g.level + 1, held: true })
      blows.push('cleared')
    }
  }
  return blows
}
