import Link from 'next/link'
import { BUILDING, pageOf, type Place, REGIONS } from '@/lib/places'
import { ch, PLACES as SAFE } from '@/lib/safe'
import { shared } from '@/lib/share'
import { settings } from '@/lib/site'
import { More, Play, Slant } from '@/ui/bits'
import Film from '@/ui/Film'
import Shut from '@/ui/Shut'
import { Either, Says, Spoil } from '@/ui/spoil'
import Top from '@/ui/Top'

export const metadata = shared('/places', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'Places', 'The whole earth, every planet at its real size, 120 billion suns in our galaxy alone, and a trillion more galaxies.')

const COLORS = ['#12101f', '#1c1838', '#0d0a1c', '#2a1440']
/** How large each of them is, so that together they fill the whole block: four places, five, or six with the last one as wide as the page. */
const size = (k: number, of: number) => (k === 0 ? `aspect-video lg:col-span-2 lg:row-span-2 lg:aspect-auto ${of === 5 ? 'sm:col-span-2' : ''}` : k < of - 1 || of === 5 ? 'aspect-video lg:aspect-[3/2]' : of === 4 ? 'aspect-video sm:col-span-2 lg:aspect-[3.08]' : 'aspect-video sm:col-span-2 lg:col-span-4 lg:aspect-[3/1]')
/** Those whose picture is no secret, only what is said about them. */
const PLAIN = ['tycho', 'capitol', 'trappiste']
const Panel = ({ place, large, className }: { place: Place; large: boolean; className: string }) => {
  const [safe, id, page] = [SAFE[place.id], `place-${place.id}`, pageOf(place.id)]
  const film = <Film name={place.pic ?? place.id} pics={place.pic && '/comics/half-a-scarf/'} on={!!place.film} alt="" className="absolute inset-0 transition-transform duration-700 ease-snap group-hover:scale-104" />
  // the longest name there is fits on one line of the small ones, so all of them begin at the same height
  const title = `inked mt-1 ${large ? 'h-big' : 'loud text-[clamp(26px,10.4cqi,58px)] leading-none whitespace-nowrap'}`
  const say = `mt-2 leading-snug ${large ? 'max-w-[28em]' : 'text-[0.88em]'}`
  return (
    <li className={`group @container relative overflow-hidden border-4 border-ink bg-ink ${className}`}>
      {!safe || PLAIN.includes(place.id) ? film : <Either id={id} safe={<Shut id={place.id} />} real={film} />}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/95 via-ink/45 via-45% to-transparent to-85%" />
      {safe && <Spoil id={id} at={ch(safe.chapter)} about={safe.name} className={`absolute! z-1 ${large ? 'top-4 left-4' : 'top-2 left-2 lg:*:text-[16px]! lg:*:px-2.5!'}`} />}
      {/* all of the picture leads there, once it is told that there is such a place */}
      {page && <Either id={id} real={<Link href={`/places/${place.id}`} aria-label={`Look around: ${place.name}`} className="absolute inset-0"><span className={`loud inked absolute right-4 underline decoration-2 underline-offset-4 group-hover:text-goo ${large ? 'top-6 text-[1.25em]' : 'top-5'}`}>Look around</span></Link>} />}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-[5%]">
        {safe ? <>
          <Says id={id} safe={safe.how} real={place.how} className="loud inked text-[clamp(16px,1.2*var(--vw),24px)] text-goo" />
          <Says as="h3" id={id} safe={safe.name} real={place.name} className={title} />
          <Says id={id} safe={safe.words} real={place.words} className={say} />
        </> : <><p className="loud inked text-[clamp(16px,1.2*var(--vw),24px)] text-goo">{place.how}</p><h3 className={title}>{place.name}</h3><p className={say}>{place.words}</p></>}
      </div>
    </li>
  )
}
export default async function Places() {
  const { play, open } = await settings()
  return (
    <>
      <Top film="saturn" title="There is more of it"><p>It starts on your own street, and for a while you think that this is all of it. Then you drive, you fly, or you open a door. Where you meet somebody we show you a door that is shut, and you decide whether we open it.</p></Top>
      {REGIONS.map((r, i) => (
        <section key={r.name} className="relative pt-[calc(6*var(--vw))] pb-[calc(11*var(--vw))]" style={{ background: COLORS[i] }}>
          <Slant color={COLORS[i]!} flip={i % 2 === 1} />
          <div className="pad mb-10 grid items-end gap-x-16 gap-y-5 lg:grid-cols-[auto_minmax(24em,1fr)]"><Says as="h2" id={`region-${i}`} safe={r.safe.name ?? r.name} real={r.name} className="h-huge" /><div className="grid gap-4 pb-2"><Says id={`region-${i}`} safe={r.safe.words} real={r.words} className="max-w-[32em] text-dim" />{(r.safe.name || r.safe.words !== r.words) && <Spoil id={`region-${i}`} at={ch(r.safe.chapter)} about={`how one gets around ${r.safe.name ?? r.name}`} />}</div></div>
          {/* the first one is four times as large, now on the left and now on the right */}
          <ul className={`pad grid grid-flow-dense gap-4 sm:grid-cols-2 lg:grid-cols-4 ${i % 2 ? 'lg:[&>li:first-child]:col-start-3' : ''}`}>
            {r.places.map((p, k) => <Panel key={p.id} place={p} large={k === 0 || k === 5} className={size(k, r.places.length)} />)}
          </ul>
        </section>
      ))}
      <section className="pad relative grid justify-items-start gap-8 bg-night pt-[calc(6*var(--vw))] pb-[calc(8*var(--vw))]">
        <Slant color="var(--color-night)" />
        <div className="mb-10 grid w-full gap-6">
          <h2 className="h-big">Still under construction</h2>
          <Says id="building" className="max-w-[36em] text-dim" safe="Some of it is a hole in the ground, with a sign, and a crew at lunch. You can walk in already. There isn’t much of a roof." real="You can walk into these already. There is a sign, a crew at lunch, and not much of a roof." />
          <Spoil id="building" at={ch(6)} about="what is being built" />
          <Either id="building" real={<dl className="grid gap-x-[calc(3*var(--vw))] gap-y-9 sm:grid-cols-2 lg:grid-cols-4 [&_dd]:mt-3">{BUILDING.map((b) => <div key={b.name} className="border-t-4 border-goo/80 pt-4"><dt className="loud text-[clamp(24px,1.8*var(--vw),34px)]">{b.name}</dt><dd>{b.words}</dd></div>)}</dl>} />
        </div>
        <h2 className="h-big max-w-[12em]">There is one more. We’d rather you found it yourself.</h2>
        <div className="flex flex-wrap items-center gap-x-9 gap-y-5"><Play play={play} open={open} /><More href="/lore">What happened before you</More></div>
      </section>
    </>
  )
}
