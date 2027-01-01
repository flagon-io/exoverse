'use client'

import { useEffect, useRef, useState } from 'react'

/** Where on the screen somebody is taken to be reading, below the bar at the top. */
const TOP = 150
/**
 * What is on this page, with the one part marked that is being read. The last few parts never get up to the top of the screen, since there is no more page
 * to scroll: so over the last screenful the line that decides moves down as well, each of them has its turn, and at the very end it is the last one. Whoever picks
 * a part has picked that one, wherever the page could stop, until they scroll on.
 */
export default function Parts({ parts }: { parts: { id: string; text: string }[] }) {
  const [now, setNow] = useState(parts[0]?.id)
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    let picked: { id: string; y: number } | null = null
    let frame = 0
    const look = () => {
      frame = 0
      if (picked && Math.abs(scrollY - picked.y) < 24) return setNow(picked.id)
      picked = null
      const [high, all] = [innerHeight, document.documentElement.scrollHeight - innerHeight]
      const last = Math.min(high, all)
      const line = TOP + (last > 0 ? Math.max(0, 1 - (all - scrollY) / last) * (high - TOP) : 0)
      setNow(parts.findLast((p) => (document.getElementById(p.id)?.getBoundingClientRect().top ?? Infinity) <= line)?.id ?? parts[0]?.id)
    }
    const soon = () => { frame ||= requestAnimationFrame(look) }
    /** Once the browser has gone to where the address says. */
    const pick = () => requestAnimationFrame(() => { const id = decodeURIComponent(location.hash.slice(1)); picked = parts.some((p) => p.id === id) ? { id, y: scrollY } : null; look() })
    const again = (e: MouseEvent) => { if ((e.target as Element).closest?.('a[href^="#"]')) pick() } // the same one twice is no new address
    pick()
    addEventListener('scroll', soon, { passive: true })
    addEventListener('resize', soon)
    addEventListener('hashchange', pick)
    addEventListener('click', again)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', soon); removeEventListener('resize', soon); removeEventListener('hashchange', pick); removeEventListener('click', again) }
  }, [parts])
  useEffect(() => {
    // the list may be longer than the screen, and then it comes along
    const [box, at] = [list.current?.closest('aside'), list.current?.querySelector('[aria-current]')?.getBoundingClientRect()]
    if (!box || !at) return
    const { top, bottom } = box.getBoundingClientRect()
    if (at.top < top + 30) box.scrollTop -= top + 30 - at.top
    else if (at.bottom > bottom - 30) box.scrollTop += at.bottom - bottom + 30
  }, [now])
  return (
    <ul ref={list} className="mt-2 grid border-l-3 border-pale/20 text-[0.9em] max-lg:hidden">
      {parts.map((p) => <li key={p.id}><a href={`#${p.id}`} aria-current={p.id === now ? 'location' : undefined} className="-ml-[3px] block border-l-3 border-transparent py-[3px] pl-4 text-dim hover:text-goo aria-[current]:border-goo aria-[current]:text-pale">{p.text}</a></li>)}
    </ul>
  )
}
