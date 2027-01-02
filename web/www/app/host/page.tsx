import type { ReactNode } from 'react'
import { shared } from '@/lib/share'
import { SOURCE } from '@/lib/site'
import { More, Slant } from '@/ui/bits'
import Copy from '@/ui/Copy'
import Top from '@/ui/Top'

export const metadata = shared('/host', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'Run your own server', 'Exoverse can run on a computer of yours, for you and your friends, with your own rules. It goes on without us.')

const COMPOSE = 'docker compose -f .deploy/compose/compose.yml up -d --build'
/** Where it can stand. What each of them takes is in the guide. */
const WHERE: [string, string, string][] = [
  ['An old computer', 'bungalow', 'The one in the closet will do, as long as it stays on. Friends in the same house can play right away. For everybody else, your router has to let them in.'],
  ['A rented one', 'town', 'A small Linux machine at any hosting company, paid by the month. Everybody can reach it, and it doesn’t mind when your power goes out.'],
]
const STEPS: [string, string, string][] = [
  ['Start it', 'The first time it builds the whole game, which takes some minutes.', `git clone ${SOURCE}\ncd exoverse\n${COMPOSE}`],
  ['Make yourself the host', 'It prints a password. Open http://localhost:3000, or the address of that computer, and sign in.', 'docker exec exoverse exoverse account <your name> --email <your address> --host'],
  ['Let a friend in', 'It prints a link that works once, for 15 minutes. Later you make them in the game.', 'docker exec exoverse exoverse pair friend'],
]
const ASKED: [string, ReactNode][] = [
  ['What do I need?', 'A computer that stays on, Docker, and an evening. You type a few commands, and don’t need to know how to code. Your friends need nothing but your address.'],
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
        <div className="pad">
          <h2 className="h-big">Two places to put it</h2>
          <ul className="mt-10 grid gap-[clamp(20px,3*var(--vw),52px)] md:grid-cols-2">
            {WHERE.map(([name, pic, say]) => (
              <li key={name} className="border-4 border-ink bg-night shadow-block">
                <img src={`/film/${pic}.webp`} alt="" loading="lazy" className="aspect-[2.2] w-full border-b-4 border-ink object-cover" />
                <div className="p-[clamp(20px,2.2*var(--vw),38px)]"><h3 className="h-mid">{name}</h3><p className="mt-3 max-w-[34em] text-dim">{say}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="relative bg-[#241a3e] pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="#241a3e" flip />
        <div className="pad">
          <h2 className="h-big">Then three steps</h2>
          <ol className="mt-10 grid gap-10">
            {STEPS.map(([name, say, code], i) => (
              <li key={name} className="grid items-start gap-x-[calc(5*var(--vw))] gap-y-4 lg:grid-cols-[1fr_1.5fr]">
                <div><h3 className="h-mid"><span className="text-goo">{i + 1}.</span> {name}</h3><p className="mt-2 max-w-[30em] text-dim">{say}</p></div>
                <Copy text={code} wrap />
              </li>
            ))}
          </ol>
          <p className="mt-12 max-w-[34em] text-[1.1em]">That is enough for your own house. The guide has the rest: https for friends elsewhere, backups, updates, and moving out.</p>
          <p className="mt-5 flex flex-wrap gap-x-9 gap-y-3"><More href="/docs/hosting">Read the guide</More><More href="/docs/settings">All settings</More><More href={SOURCE}>Source on GitHub</More></p>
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
