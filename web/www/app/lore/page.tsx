import Link from 'next/link'
import { AGES as TOLD, span } from '@/lib/lore'
import { ch, PLACES as SAFE, WHO } from '@/lib/safe'
import { shared } from '@/lib/share'
import Ages, { AgesText } from '@/ui/Ages'
import { Slant } from '@/ui/bits'
import Film from '@/ui/Film'
import Shelf from '@/ui/Shelf'
import Shut from '@/ui/Shut'
import { Either, Says, Spoil } from '@/ui/spoil'

export const metadata = shared('/lore', 'card-hello', 'Under pink trees somebody very tall and somebody very small, in a yellow cap, wave to each other', 'Lore', 'Three comics from the beginning of one long story. You can read them right here, before you have played anything.')

/** How the comic comes out isn't told here, for whoever opens this first. Aliens are no secret. Three things are, and stay in the game: what the humming is, who works at the Visitors’ Bureau, and what becomes of Tilda. */
const SHORT = [
  'Before there was anybody, there were stones lying about, in red, yellow and blue. Then came the first people of all, the Ollum, thousands of them, as large as hills. Now and then one ate a stone, and turned that color. Whoever had two different ones came out orange, green or violet. So there were six colors, and they found that all six hold each other up, if there is exactly as much of each. Out of that they made a bridge, to the only neighbors they had. Those were the Pells, who put a pot of soup on. Then all the Ollum walked off, each lot another way, and left a bridge to every world. Wherever the bridge came down they kept an inn, with a lamp in the window, and everybody else there is came along later and found it lit. It said: you are safe here. Every world took in the travelers of every other. A lamp that was out meant trouble.',
  'Nine million years ago Sessaly Pell built the first portal, because her brother lived six days away and his soup was always cold. One step, and she was there. Soon everybody had one, and nobody walked anymore. But every open portal takes a little of the blue out of the bridge. In the end millions stood open, day and night. The colors were out of balance, and it broke.',
  'But a portal is a way in, and somebody always uses it. An army called the Muster came through one at night. It doesn’t take things. It takes people, and makes them march, so it is larger at the next village.',
  'Portals carried bread and medicine too. One winter a single portal kept four million people from freezing, and let the Muster in to take nine villages. So half of everybody wanted all of them shut, and the other half couldn’t live without them. Both were right. They fought for nine thousand years.',
  '300,000 years ago they made peace, and neither side got its way. No more open portals: nobody may have one of their own. They were shut in one night, and the Muster was sent home. Whoever was on the wrong side had to walk home, over what was left of the bridge. That is Half a Scarf, and it is a comic.',
  'Only the government of all the worlds runs any since then: in a center in the middle of town, with a guard at each end, a form and a stamp. That is how it still is.',
  'People on earth came along when all of that was over, so nobody has ever told you. Then, in 1951, somebody on earth dug up an old gate. Far away a bell rang, for the first time in nine million years.',
]
/** The ages, as they stand in content/lore. */
const ages = TOLD.map((a) => ({ name: a.name, when: span(a.from!, a.to!) }))
function Way({ id, at, safe, href, name, kind, say, pic, tone, pics }: { id: string; at: number; safe: { kind: string; name: string; say: string; door: string }; href: string; name: string; kind: string; say: string; pic: string; tone?: string; pics?: string }) {
  return (
    <div className="relative">
      <Link href={href} className="group relative flex h-full flex-col overflow-hidden border-4 border-ink bg-pale text-ink hover:bg-goo focus-visible:bg-goo">
        <span className="relative block aspect-[16/10] w-full overflow-hidden border-b-4 border-ink" style={{ background: tone }}>
          <Either id={id} safe={<Shut id={safe.door} />} real={tone ? <><span className="dots absolute inset-0" style={{ '--dot': 'rgb(13 10 28 / 0.14)' } as React.CSSProperties} /><img src={`/film/${pic}.webp`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[50%_32%]" /></> : <Film name={pic} pics={pics} className="absolute inset-0" />} />
        </span>
        <span className="block px-6 pt-4 pb-5"><Says as="span" id={id} safe={safe.kind} real={kind} className="font-semibold" /><Says as="span" id={id} safe={safe.name} real={name} className="loud mt-1 text-[clamp(34px,3*var(--vw),60px)]" /><Says as="span" id={id} safe={safe.say} real={say} className="mt-2 text-[1.05em] leading-snug font-semibold" /></span>
      </Link>
      <Spoil id={id} at={ch(at)} about={safe.name} className="absolute! top-5 left-5" />
    </div>
  )
}
export default function Page() {
  return (
    <>
      <section id="comics" className="pad bg-night pt-[max(110px,8*var(--vw))] pb-[calc(8*var(--vw))]">
        <h1 className="h-big">Pick a comic</h1>
        <p className="mt-5 mb-12 max-w-[36em] text-[1.12em]">It is one long story. These three can be read right here. The numbers in between, and how it goes on, you get in the game, from those who were there.</p>
        <Shelf first />
      </section>
      <section id="short" className="pad relative bg-deep pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-deep)" />
        <Says as="h2" id="short" safe="It was a long time ago" real="What happened, in short" className="h-big" />
        <Says id="short" className="mt-5 max-w-[40em] text-[1.12em]" safe="People used to visit each other. It took a while, and nobody minded, since there was soup at the other end. Then somebody had a very good idea. The comics tell it better than we can in seven lines, so read those first." real="Seven lines, from the first light to the day when somebody on earth went digging." />
        <Spoil id="short" at="the end, and the comics" about="what happened, in short" className="mt-6" />
        <Either id="short" real={<ul className="mt-9 grid max-w-[46em] gap-5 text-[1.12em]">{SHORT.map((s, i) => <li key={s} className="grid grid-cols-[2.1em_1fr] items-start"><span aria-hidden className="loud pt-1 text-[1.5em] text-goo">{i + 1}</span><span>{s}</span></li>)}</ul>} />
      </section>
      <section id="ages" className="pad relative bg-night pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-night)" flip />
        <Says as="h2" id="ages" safe="It was here before you" real="Seven hundred million years, in thirteen pictures" className="h-big" />
        <Spoil id="ages" at="the end" about="the thirteen ages, one picture each" className="mt-6" />
        <div className="mt-9"><Either id="ages" real={<><Ages told={ages} /><div className="mt-9"><AgesText told={ages} /></div></>} safe={
          <figure><img src="/film/age-hush.webp" alt="An old stone arch in the fog, green with moss. A bird has built its nest on top. Next to it stand an empty bench and a sign that says: Back later." loading="lazy" className="aspect-video w-full border-4 border-ink object-cover" />
            <figcaption className="mt-7 max-w-[46em] text-[1.12em]">Nobody knows how long it has stood there. Somebody built it, somebody used it, and then somebody put up a sign and meant it. Where the glass was there is a hole of about the size of your fist.</figcaption></figure>} /></div>
      </section>
      <section className="pad relative bg-ink pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-ink)" />
        <h2 className="h-big">Where to next</h2>
        <div className="mt-9 grid gap-5 md:grid-cols-2">
          <Way id="place-vesper" at={5} safe={{ kind: 'A place', name: SAFE.vesper!.name, say: 'Somebody in one of the comics comes from there.', door: 'vesper' }} href="/places/vesper" kind="Place" name="Vesper" say="Where one evening lasts forty years, and Nim comes from." pic="scarf-1" pics="/comics/half-a-scarf/" />
          <Way id="who-dolores" at={5} safe={{ kind: 'Somebody', name: WHO.dolores!.name, say: 'She is expecting four hundred people. They are a little late.', door: 'laststop' }} href="/lore/characters/dolores" kind="Character" name="Dolores" say="She keeps a table for four hundred people who are 317 years late." pic="who-dolores" tone="#2fb8a8" />
        </div>
        <p className="mt-9 max-w-[38em] text-dim">These are the first two. More places, people and stories come one at a time, each when it is done.</p>
      </section>
    </>
  )
}
