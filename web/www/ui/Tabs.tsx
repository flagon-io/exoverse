'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [['/guide/doors', 'Doors'], ['/guide/fuels', 'Fuels'], ['/guide/stuck', 'Stuck?']] as const
/** What the guide has: right below the bar at the top, and in the same place on all of its pages. */
export default function Tabs() {
  const path = usePathname()
  return (
    <nav aria-label="Guide" className="pad absolute inset-x-0 top-[69px] z-20 border-b-3 border-ink bg-night">
      <ul className="flex h-[46px] items-stretch gap-1 max-lg:justify-center">
        <li aria-hidden className="mr-4 self-center font-hand text-[19px] font-bold text-dim max-sm:hidden">The guide</li>
        {TABS.map(([to, name]) => (
          <li key={to} className="flex"><Link href={to} aria-current={path === to ? 'page' : undefined} className={`loud flex -skew-x-12 items-center px-5 text-[20px] ${path === to ? 'bg-goo text-night' : 'hover:text-goo'}`}><span className="skew-x-12">{name}</span></Link></li>
        ))}
      </ul>
    </nav>
  )
}
