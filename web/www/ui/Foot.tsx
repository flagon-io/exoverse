import Link from 'next/link'
import type { ReactNode } from 'react'
import { logo } from '@/art/logo'
import { COMPANY, SOURCE } from '@/lib/site'
import { AllSpoilers } from './spoil'

const List = ({ name, children }: { name: string; children: ReactNode }) => <div className="grid content-start gap-2 [&_a:hover]:text-goo"><h2 className="mb-1 text-[22px]">{name}</h2>{children}</div>
export default function Foot({ play, open }: { play?: string; open: boolean }) {
  return (
    <footer className="pad relative bg-ink pt-16 pb-12 text-[16px] text-dim">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="grid content-start gap-4"><div className="w-[220px] [&_svg]:h-auto [&_svg]:w-full" aria-hidden dangerouslySetInnerHTML={{ __html: logo }} /><p className="max-w-[24em]">This site gives nothing of the game away until you press a button that says so. This one is for all of them:</p><AllSpoilers className="text-pale" /></div>
        <List name="The game"><Link href="/lore">Lore</Link><Link href="/places">Places</Link><Link href="/guide">Guide</Link><Link href="/cast">Cast</Link><Link href="/story">Story</Link></List>
        <List name="Yours too"><Link href="/make">Make something</Link><Link href="/host">Run your own server</Link><Link href="/docs">Docs</Link><Link href="/donate">Donate</Link><a href={SOURCE}>Source on GitHub</a>{play && open && <a href={new URL('/signup', play).href}>Create account</a>}<Link href="/credits">Credits</Link></List>
        <List name="The papers"><a href={`${COMPANY}/terms`}>Terms</a><a href={`${COMPANY}/privacy`}>Privacy</a><Link href="/rules">House rules</Link><Link href="/takedown">Take it down</Link><Link href="/security">Security</Link></List>
      </div>
      <p className="mt-14 border-t-2 border-deep pt-6">© 2026 Flagon, Inc. Open source under the <a className="underline underline-offset-4" href={`${SOURCE}/blob/main/LICENSE`}>MIT License</a>.</p>
    </footer>
  )
}
