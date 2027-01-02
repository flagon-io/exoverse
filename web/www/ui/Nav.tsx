'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { AllSpoilers } from './spoil'

const PAGES = [['/lore', 'Lore'], ['/places', 'Places'], ['/guide', 'Guide'], ['/cast', 'Cast'], ['/story', 'Story'], ['/make', 'Make'], ['/host', 'Host'], ['/docs', 'Docs'], ['/donate', 'Donate']] as const
/** GitHub’s mark, from Simple Icons (CC0). */
const Mark = ({ className }: { className: string }) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>

export default function Nav({ logo, play, open, source }: { logo: string; play?: string; open: boolean; source: string }) {
  const path = usePathname()
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => { if (menu.current) menu.current.open = false }, [path])
  const item = (here: boolean) => `loud text-[21px] whitespace-nowrap tracking-wide hover:text-goo max-[1100px]:text-[19px] ${here ? 'text-goo' : ''}`
  const all = PAGES.map(([to, name]) => <Link key={to} href={to} aria-current={path === to ? 'page' : undefined} className={item(path === to || path.startsWith(`${to}/`))}>{name}</Link>)
  const login = play && new URL('/login', play).href
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b-3 border-ink bg-ink/90 backdrop-blur-sm">
      <div className="pad flex h-[66px] items-center gap-4 sm:gap-6 min-[1100px]:gap-8">
        {/* on the first page itself there is nowhere to go but up */}
        <Link href="/" aria-label="Exoverse, home" onClick={(e) => { if (path !== '/' || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.replaceState(null, '', '/'); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }) }} className="w-[118px] shrink-0 sm:w-[148px] [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: logo }} />
        <nav aria-label="Pages" className="flex gap-3 max-[940px]:hidden min-[1100px]:gap-7">{all}</nav>
        <div className="ml-auto flex items-center gap-4 sm:gap-6">
          <AllSpoilers brief className="max-sm:hidden" />
          <a href={source} aria-label="GitHub" title="GitHub" className="hover:text-goo"><Mark className="size-7" /></a>
          {login && (open ? <a href={login} className="press loud border-3 border-ink px-4 py-1.5 text-[21px] text-night sm:px-5">Play</a> : <a href={login} className={item(false)}>Sign in</a>)}
          <details ref={menu} className="group min-[940px]:hidden">
            <summary className="loud cursor-pointer list-none text-[21px] [&::-webkit-details-marker]:hidden"><span className="group-open:hidden">Menu</span><span className="hidden group-open:inline">Close</span></summary>
            <nav aria-label="Pages" className="pad absolute inset-x-0 top-full grid gap-5 border-b-3 border-ink bg-night py-7 *:text-[34px]!">{all}<AllSpoilers className="border-t-3 border-pale/15 pt-5 sm:hidden" /></nav>
          </details>
        </div>
      </div>
    </header>
  )
}
