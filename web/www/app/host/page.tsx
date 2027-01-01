import type { ReactNode } from 'react'
import { shared } from '@/lib/share'
import { SOURCE } from '@/lib/site'
import { More, Slant } from '@/ui/bits'
import Top from '@/ui/Top'

export const metadata = shared('/host', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'Run your own server', 'Exoverse can run on a computer of yours, for you and your friends, with your own rules. It goes on without us.')

const START = `git clone ${SOURCE}
cd exoverse
docker compose -f .deploy/compose/compose.yml up -d --build
docker logs exoverse     # your link in`
const ASKED: [string, ReactNode][] = [
  ['What do I need?', 'A computer that stays on, and Docker. You don’t need to know how to code. Your friends need a browser.'],
  ['How do friends join?', 'They open your address. From another server, they press “Change” above the sign-in, add your address, and see who you are and how many play.'],
  ['Does my home come along?', 'No. Accounts, homes and stories stay on the server where they were made. On yours, everybody wakes up on an ordinary day again.'],
  ['Who can come in?', 'Whoever you invite, until you open the door to everybody. You decide who else looks after the place, and who has to leave.'],
  ['Does it need yours for anything?', 'No, and it never talks to it. The map comes from free services, which your server asks by itself.'],
  ['What if you are gone one day?', 'We promise two things for that day. The source stays open: we never close the repository. And what the game is built on goes on getting its updates, small ones tested and merged by themselves every week.'],
  ['Is it finished?', 'Not yet. Until the first release, an update can mean starting with an empty world. Make backups. The guide says how.'],
]
export default function Host() {
  return (
    <>
      <Top film="home" moves={false} title="Run your own server"><p>Your computer, your friends, your rules. The whole game fits on a server of yours, and if ours is ever switched off, yours goes on.</p></Top>
      <section className="relative bg-deep pt-[calc(6*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-deep)" />
        <div className="pad grid items-center gap-x-[calc(5*var(--vw))] gap-y-10 lg:grid-cols-2">
          <div className="grid gap-5">
            <h2 className="h-huge">It goes on without us</h2>
            <p className="text-[1.1em]">Games that live on somebody’s server end when that somebody does. This one doesn’t have to. All of it is open source, the server too, and nothing in it asks us for permission.</p>
            <p className="text-dim">The guide takes you from an empty computer to friends at the door: https, invitations, backups, and moving out.</p>
            <p className="mt-2 flex flex-wrap gap-x-9 gap-y-3"><More href="/docs/hosting">Read the guide</More><More href="/docs/settings">All settings</More><More href={SOURCE}>Source on GitHub</More></p>
          </div>
          <figure className="min-w-0 border-4 border-ink bg-ink"><figcaption className="border-b-4 border-ink bg-deep px-5 py-2 font-mono text-[14px] text-dim">terminal</figcaption><pre className="overflow-x-auto p-5 font-mono text-[clamp(12px,0.85*var(--vw),17px)] leading-relaxed text-pale">{START}</pre></figure>
        </div>
      </section>
      <section className="relative bg-night pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-night)" flip />
        <div className="pad">
          <h2 className="h-big">Before you do</h2>
          <dl className="mt-10 grid gap-x-[calc(5*var(--vw))] gap-y-9 lg:grid-cols-2">{ASKED.map(([q, a]) => <div key={q}><dt className="loud text-[clamp(22px,1.8*var(--vw),32px)]">{q}</dt><dd className="mt-2 max-w-[34em] text-dim">{a}</dd></div>)}</dl>
        </div>
      </section>
    </>
  )
}
