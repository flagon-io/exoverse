import type { ReactNode } from 'react'
import Link from 'next/link'
import { Front } from '@exoverse/comic'
import { logo } from '@/art/logo'
import { FLUIDS } from '@/lib/doors'
import { shelf } from '@/lib/issues'
import { ch } from '@/lib/safe'
import { shared } from '@/lib/share'
import { settings } from '@/lib/site'
import { More, Play, Slant } from '@/ui/bits'
import Climb, { type Step } from '@/ui/Climb'
import Door from '@/ui/Door'
import Film from '@/ui/Film'
import { Either, Says, Spoil } from '@/ui/spoil'

export const metadata = shared('/', 'card', 'A small patched-up spaceship passes the rings of Saturn')

const STEPS: Step[] = [
  { id: 'street', film: true, far: '0 feet', title: 'Your own street', words: 'You wake up at home, at your real address if you like. There are dishes. And every screen in the house says the same: LOOK OUTSIDE. Nobody typed that.' },
  { id: 'chrysler', film: false, far: '1,046 feet', title: 'All of the earth', words: 'Streets, houses and rivers, from open maps. Drive to another state, if you have the weekend. There are shorter ways.', real: { at: ch(2), words: 'Streets, houses and rivers, from open maps. Drive to another state, or take a blue door to Rome. Somebody checks your papers.' } },
  { id: 'earth', film: true, far: '254 miles', title: 'Just keep going up', words: 'Less and less air, and then none. The space station is up here where it really is right now.' },
  { id: 'apollo', film: true, far: '238,900 miles', title: 'Somebody was here', words: 'The first footprints, right where they were left. Please walk around them.', real: { at: ch(3), words: 'The first footprints. And, a few ridges further on, a very long skid mark that isn’t in the history books.' } },
  { id: 'saturn', film: true, far: '890 million miles', title: 'Mind the rings', words: 'Every planet at its real size, in its real place. You can fly through them.' },
  { id: 'trappiste', film: true, far: '40 light years', title: 'Other people’s suns', words: '120 billion in this galaxy, and a trillion galaxies after that. You can fly to every one.' },
  { id: 'laststop-edge', film: false, far: '26,000 light years', title: 'The middle of it', words: 'A black hole, four million times as heavy as the sun. Bring an appetite.', real: { at: ch(5), id: 'laststop', film: true, title: 'Breakfast', words: 'At the black hole in the middle of our galaxy. The coffee is the last pot. It is always the last pot.' } },
]
const WIDE = { 5: 'lg:col-span-5', 7: 'lg:col-span-7', 12: 'lg:col-span-12' }
type Told = { title: string; say: string; pic: ReactNode }
/** One thing that there is, in one picture and one line. All of it is on its own page. real: what it says and shows once it is spoiled, and from when on one knows it anyway. */
const Panel = ({ href, wide, ground = 'bg-ink', real, ...safe }: Told & { href: string; wide: keyof typeof WIDE; ground?: string; real?: Partial<Told> & { at: string } }) => {
  const id = `home${href}`
  const told = { ...safe, ...real }
  return (
    <li className={`relative ${WIDE[wide]}`}>
      <Link href={href} className={`group relative flex h-full flex-col justify-end overflow-hidden border-4 border-ink max-lg:h-[clamp(340px,88*var(--vw),560px)] ${ground}`}>
        <span className="absolute inset-0 block transition-transform duration-300 group-hover:scale-[1.035] motion-reduce:transition-none">{real?.pic ? <Either id={id} safe={safe.pic} real={real.pic} /> : safe.pic}</span>
        <span className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-ink via-ink/60 via-45% to-transparent" />
        <span className="relative p-[clamp(18px,2*var(--vw),40px)]">
          <Says as="span" id={id} safe={safe.title} real={told.title} className="loud inked text-[clamp(38px,4.1*var(--vw),84px)] group-hover:text-goo" />
          <Says as="span" id={id} safe={safe.say} real={told.say} className="mt-3 max-w-[30em] text-[1.12em] font-semibold" />
        </span>
      </Link>
      {real && <Spoil id={id} at={real.at} about={safe.title} className="absolute! top-5 right-5 z-1" />}
    </li>
  )
}
const Crowd = ({ of }: { of: [string, string][] }) => <>{of.map(([id, at]) => <img key={id} src={`/film/${id}.webp`} alt="" loading="lazy" className={`absolute max-w-none ${at}`} />)}</>

export default async function Home() {
  const { play, open } = await settings()
  const all = await shelf()
  // the first one lies on top, in the middle
  const books = [all[1]!, all[0]!, all[2]!]
  return (
    <>
      <section className="relative flex min-h-svh flex-col justify-end overflow-hidden bg-ink">
        <Film name="hero-street" alt="An ordinary house in the evening, with the lights on. On the lawn next to it stands a large portal, and whoever lives there has come out to look at it." first className="absolute inset-0 max-sm:bottom-auto max-sm:h-[61svh] [&_*]:object-[82%_50%]" />
        <div className="absolute inset-x-0 top-[50svh] h-[11.2svh] bg-linear-to-t from-ink to-transparent sm:hidden" />
        <div className="absolute inset-0 max-sm:hidden bg-linear-to-t from-ink via-ink/15 via-22% to-transparent to-50%" />
        <div className="absolute inset-y-0 left-0 w-1/2 bg-linear-to-r from-ink/60 to-transparent max-lg:hidden" />
        <div className="pad relative pt-32 pb-[9svh]">
          <div role="img" aria-label="Exoverse" className="-ml-[1.5%] w-[min(92%,clamp(300px,50*var(--vw),1040px))] [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: logo }} />
          <h1 className="mt-6 text-[clamp(34px,4.6*var(--vw),92px)]"><span className="inked">Get out of the house.</span> <span className="inked block text-goo">Experiment irresponsibly.</span></h1>
          <div className="mt-8 flex flex-wrap items-center gap-x-9 gap-y-5">
            <Play play={play} open={open} />
            {play && open && <More href={new URL('/signup', play).href}>Create account</More>}
          </div>
        </div>
      </section>

      <section className="relative bg-night pt-[calc(7*var(--vw))] pb-[calc(11*var(--vw))]">
        <Slant color="var(--color-night)" />
        <div className="dots absolute inset-0" />
        <div className="pad relative grid items-center gap-x-[calc(5*var(--vw))] gap-y-10 lg:grid-cols-[1fr_1.35fr]">
          <div className="relative h-[clamp(400px,46*var(--vw),860px)] overflow-hidden border-4 border-ink bg-[#ffb52e]">
            <div className="dots absolute inset-0" style={{ '--dot': 'rgb(13 10 28 / 0.14)' } as React.CSSProperties} />
            <img src="/film/who-tilda.webp" alt="Tilda, with goggles, a tool belt and a hat out of tinfoil" width={900} height={1200} loading="lazy" className="absolute top-[4%] left-1/2 h-[150%] w-auto max-w-none -translate-x-1/2" />
            <p className="loud inked absolute bottom-4 left-5 text-[clamp(34px,3.4*var(--vw),64px)]">Tilda, from nearby</p>
          </div>
          <div>
            <h2 className="h-huge">Your neighbor has a secret</h2>
            <p className="mt-7 max-w-[34em] text-[1.15em]">You are an ordinary person, on an ordinary day. Tilda lives nearby, and she won’t say in which house. She wears tinfoil, pays in cash, and looks up and down the street before she says hello.</p>
            <Says id="tilda" className="mt-4 max-w-[34em] text-[1.15em]" safe="Then your leaf blower breaks, and she comes out of nowhere to help. There is a portal gun on her belt. As far as she knows it is the only one there is, and nobody may hear of it." real="The government has a door that leads somewhere else, and she is the one who got it to work. Then she saw what they wanted it for, and quit." />
            <Says id="tilda" className="mt-4 max-w-[34em] text-[1.15em]" safe="First she wants to see what you do with it. You have a feeling that she has been waiting for somebody to ask." real="What she never told them: there is a portal gun, and it hangs on her belt. First she wants to see what you do with a door. Then she builds you a second one." />
            <Spoil id="tilda" at={ch(1)} about="what Tilda did before" className="mt-6" />
            <p className="mt-4"><a href="/story#unlock" className="font-bold text-goo underline underline-offset-3 hover:text-pale">What you get, and when</a></p>
            <p className="mt-8"><More href="/story">How it goes on</More></p>
          </div>
        </div>
      </section>

      <Climb steps={STEPS} />

      {/* one page of a comic, and each of its panels goes to where the rest of it is told */}
      <section className="relative bg-[#f6ecd0] pt-[calc(3*var(--vw))] pb-[calc(8*var(--vw))]">
        <Slant color="#f6ecd0" />
        <h2 className="sr-only">What there is</h2>
        <ul className="mx-auto grid max-w-[1690px] gap-[clamp(10px,1*var(--vw),20px)] px-[clamp(12px,2.4*var(--vw),48px)] lg:grid-cols-12 lg:auto-rows-[clamp(340px,34*var(--vw),660px)]">
          <Panel href="/places" wide={7} title="There is more of it" say="The whole earth, every planet at its real size, and then it goes on." pic={<Film name="harbor" alt="" className="absolute inset-0" />}
            real={{ at: ch(6), say: 'A town on the sun, a planet made of cake, and a diner at the end of everything.', pic: <Film name="sugarfall" alt="" className="absolute inset-0" /> }} />
          <Panel href="/guide/doors" wide={5} title="The color is the rule" say="Everybody knows blue. Nobody has asked what else there is." ground="bg-[#2a1f74]" pic={<div className="absolute top-[-2%] right-[4%] aspect-square h-[84%]"><Door fluid={FLUIDS.blue} shut open={0.4} /></div>}
            real={{ at: ch(5), say: 'Everybody knows blue. The others you mix yourself.', pic: <><div className="absolute top-[-14%] right-[34%] aspect-square h-[70%]"><Door fluid={FLUIDS.blue} shut open={0.4} /></div><div className="absolute top-[4%] right-[-8%] aspect-square h-[88%]"><Door fluid={FLUIDS.green} shut open={0.4} /></div></> }} />
          <Panel href="/cast" wide={5} title="Your street has people on it" say="Each of them has noticed something odd, and explains it wrongly." ground="bg-[#ffb52e]" pic={<Crowd of={[['kin-human', 'top-[14%] left-[-8%] w-[116%]']]} />}
            real={{ at: ch(3), title: 'You are the odd one out', say: 'Every one of them is from somewhere, and has opinions on you.', pic: <Crowd of={[['kin-moth', 'top-[5%] left-[-12%] w-[74%]'], ['kin-beetle', 'top-[4%] right-[-16%] w-[74%]'], ['kin-toad', 'top-[27%] left-[12%] w-[80%]']]} /> }} />
          <Panel href="/lore" wide={7} title="It began with a parcel" say="Three comics from long before you. You can read them right here." ground="bg-[#2fa39b]" pic={
            <div className="absolute inset-x-0 top-[7%] flex justify-center">
              {books.map((b, i) => <span key={b.id} aria-hidden className="block w-[min(27%,300px)] shrink-0 first:-mr-[3%] last:-ml-[3%]" style={{ rotate: `${(i - 1) * 7}deg`, translate: i === 1 ? '0 -4%' : '0 7%', zIndex: i === 1 ? 1 : 0 }}><Front no={b.no} name={b.name} leaf={b.leaves[0]} pics={`/comics/${b.id}/`} /></span>)}
            </div>} />
          <Panel href="/story" wide={7} title="Far is something you earn" say="You start with a rake. It gets better from there." pic={<img src="/film/neptune.webp" alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
            real={{ at: ch(3), say: 'Somebody parked a ship on the moon, badly. A trash can and some tape, and it flies.' }} />
          <Panel href="/make" wide={5} title="Put your house in it" say="Your own address, if you like. In the United States for now, and you can travel the rest already." pic={<img src="/film/home.webp" alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-top" />} />
          <Panel href="/host" wide={12} title="Have the street to yourselves" say="Run your own server, on an old computer or a rented one. Your friends, your rules." pic={<img src="/film/street.webp" alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[30%_40%]" />} />
        </ul>
      </section>

      <section className="relative grid min-h-[92svh] place-items-center overflow-clip bg-ink py-24 text-center">
        <Slant color="var(--color-ink)" flip />
        <div className="absolute inset-0 grid place-items-center overflow-hidden"><div className="relative h-[max(100%,86*var(--vw))] w-full"><Either id="trust" safe={<Door fluid={FLUIDS.blue} shut open={0.43} />} real={<Door fluid={FLUIDS.green} shut open={0.43} />} /></div></div>
        <div className="pad relative grid justify-items-center gap-8"><div className="grid max-w-[24em] justify-items-center gap-4 border-4 border-ink bg-pale px-6 py-4 text-[clamp(20px,1.7*var(--vw),34px)] leading-snug font-bold text-ink shadow-block"><Says id="trust" safe="Can people be trusted with a door into any room there is? Nobody has asked you yet." real="Can people be trusted with a door into any room there is? There will be a summit about that." /><Spoil id="trust" at={ch(2)} about="who asks" /></div><h2 className="h-huge inked">It’s open anyway</h2>{open ? <Play play={play} open /> : <p className="border-4 border-ink bg-ink px-6 py-3"><More href="/story">What is behind it</More></p>}</div>
      </section>
    </>
  )
}
