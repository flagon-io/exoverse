'use client'
import { type ReactNode, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { hush } from '@/engine/base/storage'

const NAME = 'house:shelved'
/**
 * A browser keeps the last few pages one has left as they were, all of their memory with them, in case somebody goes back. A game is gigabytes,
 * in one process with the next page, and by the fifth visit that process is killed. So on the way out everything is taken down, and whoever
 * does come back loads the page again.
 */
export function Shelved({ children }: { children: ReactNode }) {
  const [away, setAway] = useState(false)
  useEffect(() => {
    // last of all, when everybody has written down and sent what they have. What is taken down after that has nothing left to say: it would only write that one is not on the moon any more
    const down = () => { hush(); flushSync(() => setAway(true)) }
    const leave = (e: PageTransitionEvent) => { if (e.persisted) addEventListener('pagehide', down, { once: true }) }
    const back = (e: PageTransitionEvent) => { if (e.persisted) location.reload() }
    addEventListener('pagehide', leave, true)
    addEventListener('pageshow', back)
    const shelf = 'BroadcastChannel' in globalThis ? new BroadcastChannel(NAME) : null
    // it only has to listen: a page on the shelf that is spoken to is thrown away, and one that is open doesn't mind
    if (shelf) shelf.onmessage = () => {}
    return () => { removeEventListener('pagehide', leave, true); removeEventListener('pageshow', back); shelf?.close() }
  }, [])
  return away ? null : children
}

/** On every page: has the browser throw away the games that were left before. */
export function Swept() {
  useEffect(() => {
    if (!('BroadcastChannel' in globalThis)) return
    const shelf = new BroadcastChannel(NAME)
    shelf.postMessage('')
    shelf.close()
  }, [])
  return null
}
