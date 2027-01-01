/** The line to the other players: a socket that is opened again whenever it breaks, and says little while nobody is near. */
import { fresh } from '@/rules/base/fresh'
import { apart, type Here, type Told } from '@/rules/base/here'

const OFTEN = 0.1 // seconds between two words about oneself while someone is near
const ALONE = 1 // and while nobody is but one moves: the server has to know when one comes to where others are
const SELDOM = 20 // and while one stands still
/** The server says something every ten seconds. A line that is silent for this long is dead, whatever the browser thinks. */
const DEAD = 25_000
/** So long the others stay where they were when the line breaks, and then again until they have all been heard of. */
const [PATIENCE, SETTLED] = [8000, 3000]
/** A line that held for this long was a good one. */
const HELD = 10_000

/** What this page calls itself. One that is loaded again is still the same player, or one would stand in one's own twin for a while. It is only left there on the way out: a second page made from this one is somebody else. */
const KEY = 'house:line'
function keyOf() {
  const kept = globalThis.sessionStorage?.getItem(KEY)
  const key = kept ?? `${fresh()}${fresh()}`.slice(0, 48)
  globalThis.sessionStorage?.removeItem(KEY)
  return key
}

/** hear: about the others, and never of somebody who only seems to have left because the line broke for a moment. full: there is no room for one more yet, which is said once. */
export function startLine(hear: (t: Extract<Told, { kind: 'here' | 'gone' }>) => void, lost: () => void, full: (most: number) => void = () => {}) {
  // the server knows the page by it, so that one stays the same player when the line breaks
  const key = keyOf()
  const keep = () => globalThis.sessionStorage?.setItem(KEY, key)
  globalThis.addEventListener?.('pagehide', keep)
  let socket: WebSocket | null = null
  let [closed, tries, near, since, opened, last] = [false, 0, 0, Infinity, 0, 0]
  let said: Here | null = null
  let refused = false
  let id = ''
  let again: ReturnType<typeof setTimeout> | undefined
  let giveUp: ReturnType<typeof setTimeout> | undefined
  const known = new Set<string>()
  let anew: Set<string> | null = null
  const alone = () => {
    known.clear()
    lost()
  }
  const open = () => {
    const mine = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/play?key=${key}`)
    socket = mine
    last = Date.now()
    mine.onopen = () => {
      opened = last = Date.now()
      said = null
      clearTimeout(giveUp)
      if (!known.size) return
      // whoever left meanwhile is the one nobody speaks of any more
      const all = (anew = new Set<string>())
      giveUp = setTimeout(() => {
        for (const o of [...known]) if (!all.has(o)) known.delete(o), hear({ kind: 'gone', id: o })
        anew = null
      }, SETTLED)
    }
    mine.onmessage = ({ data }) => {
      last = Date.now()
      const t = JSON.parse(data as string) as Told
      if (t.kind === 'near') near = t.count
      else if (t.kind === 'you') id = t.id, refused = false
      else if (t.kind === 'full') { if (!refused) full(t.count); refused = true }
      else if (t.kind === 'here') known.add(t.id), anew?.add(t.id), hear(t)
      else if (t.kind === 'gone') known.delete(t.id), hear(t)
    }
    mine.onclose = () => broke(mine)
  }
  const broke = (which: WebSocket) => {
    if (which !== socket) return // it was given up before
    socket = null
    near = 0
    anew = null
    if (closed) return
    if (opened && Date.now() - opened > HELD) tries = 0
    opened = 0
    clearTimeout(giveUp)
    giveUp = setTimeout(alone, PATIENCE)
    // not all at the same moment, when it was the server that went away
    again = setTimeout(open, Math.min(30_000, 1000 * 2 ** tries++) * (0.6 + Math.random() * 0.4))
  }
  const watch = setInterval(() => {
    if (!socket || Date.now() - last < DEAD) return
    const dead = socket
    broke(dead)
    dead.close()
  }, 5000)
  open()
  const same = (a: Here, b: Here) => JSON.stringify(a) === JSON.stringify(b)
  return {
    tell(here: Here, seconds: number) {
      since += seconds
      if (socket?.readyState !== WebSocket.OPEN) return
      const due = !said || since > SELDOM || (since > OFTEN && (apart(said, here) > 0 || said.with !== here.with || !!said.out !== !!here.out || (since > (near > 0 ? OFTEN : ALONE) && !same(said, here))))
      if (!due) return
      socket.send(JSON.stringify(here))
      said = here
      since = 0
    },
    id: () => id,
    close() {
      closed = true
      globalThis.removeEventListener?.('pagehide', keep)
      keep() // whoever starts again on this page is still the same
      clearTimeout(again)
      clearTimeout(giveUp)
      clearInterval(watch)
      socket?.close()
      lost()
    },
  }
}
