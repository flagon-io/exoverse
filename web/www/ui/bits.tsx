import Link from 'next/link'
import type { ReactNode } from 'react'

/** The edge between two parts of a page: a slant with a line of ink on it. It hangs over the part above. */
export const Slant = ({ color, flip = false }: { color: string; flip?: boolean }) => (
  <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-[calc(100%-2px)] z-10 h-[calc(5*var(--vw))] w-full overflow-visible">
    <path d={flip ? 'M0 0L100 9.4V10.5H0Z' : 'M0 9.4L100 0V10.5H0Z'} style={{ fill: color }} className="transition-[fill] duration-500" />
    <path d={flip ? 'M0 0L100 9.4' : 'M0 9.4L100 0'} stroke="var(--color-ink)" strokeWidth="8" vectorEffect="non-scaling-stroke" fill="none" />
  </svg>
)
export const Go = ({ href, children, big = false }: { href: string; children: ReactNode; big?: boolean }) => (
  <a href={href} className={`press inline-block border-3 border-ink font-loud leading-none font-extrabold whitespace-nowrap text-night uppercase italic shadow-block active:translate-1 active:shadow-none ${big ? 'px-10 py-4 text-[clamp(28px,2.4*var(--vw),46px)]' : 'px-5 py-2 text-[22px]'}`}>{children}</a>
)
const line = 'loud text-[clamp(22px,1.7*var(--vw),32px)] underline decoration-3 underline-offset-6 hover:text-goo'
export const More = ({ href, children }: { href: string; children: ReactNode }) => (href.startsWith('/') ? <Link href={href} className={line}>{children}</Link> : <a href={href} className={line}>{children}</a>)
/** On what isn't in the game yet. */
export const Soon = ({ children = 'Being written' }: { children?: ReactNode }) => <span className="inline-block w-fit border-2 border-ink bg-gold px-2 py-0.5 font-sans text-[15px] leading-snug font-bold text-ink not-italic normal-case">{children}</span>
/** To the game, or why not yet. While strangers can't make an account, only who has one is shown the way in. */
export const Play = ({ play, open, big = true }: { play?: string; open: boolean; big?: boolean }) => (play && open
  ? <Go href={new URL('/login', play).href} big={big}>Play</Go>
  : <><span className="loud inline-block -rotate-[1.5deg] border-3 border-ink bg-pale px-4 py-2 text-[clamp(18px,1.5*var(--vw),30px)] text-night">Still in the lab. Not open yet.</span>{play && <More href={new URL('/login', play).href}>Sign in</More>}</>)
