import { notFound } from 'next/navigation'
import { PAGED, placeNamed, REGIONS, told, TOLD } from '@/lib/places'
import { PLACES as SAFE } from '@/lib/safe'
import { shared } from '@/lib/share'
import { settings } from '@/lib/site'
import { More, Play, Slant } from '@/ui/bits'
import Behind from '@/ui/Behind'
import Film from '@/ui/Film'

export const dynamicParams = false
export const generateStaticParams = () => TOLD.map((id) => ({ id }))
export async function generateMetadata({ params }: PageProps<'/places/[id]'>) {
  const { id } = await params
  const safe = SAFE[id]
  // whoever is sent a link sees as much as whoever opens the page
  return safe && told(id) ? shared(`/places/${id}`, 'card', 'A small patched-up spaceship passes the rings of Saturn', safe.name, `${safe.how}. ${safe.words}`) : {}
}
const Pic = ({ name, alt }: { name: string; alt: string }) => <img src={`/film/${name}.webp`} alt={alt} loading="lazy" width={1600} height={900} className="aspect-video w-full border-4 border-ink object-cover shadow-block" />

export default async function Page({ params }: PageProps<'/places/[id]'>) {
  const { id } = await params
  const page = told(id)
  if (!page) notFound()
  const [place, { play, open }] = [placeNamed(id), await settings()]
  const next = PAGED[(PAGED.indexOf(id) + 1) % PAGED.length]!
  const region = REGIONS.find((r) => r.places.includes(place))!
  const [a, b] = page.parts
  const safe = SAFE[id]!
  return (
    <Behind id={`place-${id}`} place={id} title={safe.name} line={`${safe.how}. ${safe.words}`}>
      <header className="relative flex min-h-[88svh] flex-col justify-end overflow-hidden bg-ink">
        <Film name={id} on first alt="" className="absolute inset-0" />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/30 via-50% to-ink/20" />
        <div className="pad relative pt-48 pb-[calc(8*var(--vw))]">
          <p className="loud inked text-[clamp(20px,1.7*var(--vw),32px)]"><More href="/places">{region.name}</More></p>
          <h1 className="h-huge inked mt-2 max-w-[9em]">{place.name}</h1>
          <p className="mt-4 max-w-[32em] text-[1.25em] leading-snug font-semibold">{page.line}</p>
        </div>
      </header>
      <section className="pad relative grid items-center gap-x-[calc(5*var(--vw))] gap-y-8 pt-[calc(4*var(--vw))] pb-[calc(9*var(--vw))] lg:grid-cols-[1fr_1.35fr]" style={{ background: page.color }}>
        <Slant color={page.color} />
        <div className="grid gap-5 text-[1.12em]"><h2 className="h-big">{a.title}</h2>{a.text.map((t) => <p key={t}>{t}</p>)}</div>
        <Pic name={a.pic} alt={a.alt} />
      </section>
      <section className="pad relative grid items-center gap-x-[calc(5*var(--vw))] gap-y-8 bg-night pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))] lg:grid-cols-[1.35fr_1fr]">
        <Slant color="var(--color-night)" flip />
        <div className="max-lg:order-2"><Pic name={b.pic} alt={b.alt} /></div>
        <div className="grid gap-5 text-[1.12em]"><h2 className="h-big">{b.title}</h2>{b.text.map((t) => <p key={t}>{t}</p>)}</div>
      </section>
      <section className="pad relative bg-ink pt-[calc(5*var(--vw))] pb-[calc(8*var(--vw))]">
        <Slant color="var(--color-ink)" />
        <h2 className="h-big">While you are there</h2>
        <dl className="mt-8 grid gap-x-[calc(3*var(--vw))] gap-y-9 sm:grid-cols-2 lg:grid-cols-4 [&_dd]:mt-3">{page.todo.map(([does, words]) => <div key={does} className="border-t-4 border-goo/80 pt-4"><dt className="loud text-[clamp(24px,1.8*var(--vw),34px)]">{does}</dt><dd className="text-dim">{words}</dd></div>)}</dl>
        <div className="mt-14 flex flex-wrap items-center gap-x-9 gap-y-5"><Play play={play} open={open} />{page.more && <More href={page.more[0]}>{page.more[1]}</More>}<More href={`/places/${next}`}>Another one</More></div>
      </section>
    </Behind>
  )
}
