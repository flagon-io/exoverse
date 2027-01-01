import { CAST } from '@/lib/cast'
import { ALIVE, CAMERA_SHY, COUNT, EXTINCT } from '@/lib/register'
import { ch, WHO } from '@/lib/safe'
import { shared } from '@/lib/share'
import { settings } from '@/lib/site'
import { More, Play, Slant } from '@/ui/bits'
import Extinct from '@/ui/Extinct'
import Skulk, { Found, Tally, Unless } from '@/ui/Skulk'
import { Either, Says, Spoil } from '@/ui/spoil'
import Wall from '@/ui/Wall'

/** Where somebody lives, as far as anybody there had their picture taken. */
const REGIONS = [...new Set(ALIVE.map((f) => f.region))].sort()
/** At the top of the page: who, how wide, and how far from the left, in hundredths. */
const CROWD: [string, number, number][] = [['beetle', 46, -4], ['human', 44, 28], ['toad', 46, 60], ['moth', 38, 13], ['wader', 38, 47]]

export const metadata = shared('/cast', 'card-story', 'An ordinary street, on an ordinary day', 'Cast', 'A neighbor in tinfoil, a mail carrier with a ticking parcel, and whoever else you run into.')

export default async function Cast() {
  const { play, open } = await settings()
  return (
    <>
      <section className="relative overflow-hidden bg-gold pt-[max(120px,8*var(--vw))] text-ink">
        <div className="dots absolute inset-0" style={{ '--dot': 'rgb(13 10 28 / 0.14)' } as React.CSSProperties} />
        <div className="pad relative grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="grid gap-5"><Says as="h1" id="peoples" safe="Your street has people on it" real="Everybody is from somewhere" className="text-[clamp(50px,7.6*var(--vw),160px)]" /><Spoil id="peoples" at={ch(3)} about="who else there is" /></div>
          <div className="grid max-w-[32em] content-end gap-4 pb-2 font-semibold"><Says id="peoples" className="text-[1.1em]" safe="There is a neighbor who won’t say which house is hers, somebody who brings the mail, and a town full of others. Each of them has noticed one odd thing. And you go farther than that, so there will be more of them." real={`${COUNT} peoples, at the last count. Each has a home, neighbors it complains about, and a reason to look the way it does. They have children, elders, manners, and opinions about yours.`} /><div className="min-h-[3.1em]"><Either id="peoples" real={<p><Unless>{EXTINCT.length}</Unless><Found>{EXTINCT.length - 1}</Found> of them are <a href="#extinct" className="underline decoration-3 underline-offset-4 hover:bg-goo">thought to be extinct.</a> <Found>It used to be {EXTINCT.length}.</Found></p>} /></div></div>
        </div>
        <div className="relative mx-auto mt-2 max-w-[1690px] h-[clamp(190px,27*var(--vw),600px)]">
          <Either id="peoples" safe={<img src="/film/kin-human.webp" alt="" className="absolute bottom-[-1%] left-1/2 w-[clamp(300px,47*var(--vw),1040px)] max-w-none -translate-x-1/2" />} real={<>{CROWD.map(([id, wide, left], i) => <img key={id} src={`/film/kin-${id}.webp`} alt="" className={`absolute bottom-[-1%] ${i > 2 ? 'max-md:hidden' : ''}`} style={{ width: `${wide}%`, left: `${left}%`, zIndex: i % 2 }} />)}</>} />
        </div>
      </section>
      <section className="pad relative bg-deep pt-[calc(5*var(--vw))] pb-[calc(8*var(--vw))]">
        <Either id="peoples" real={<Skulk n={3} className="bottom-full left-[calc(12*var(--vw))] w-[clamp(110px,12*var(--vw),220px)]" />} />
        <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-4">
          <h2 className="h-big">Some you get to know</h2>
          <p className="max-w-[30em] pb-2 text-dim">Each of them has noticed one true thing and explains it wrongly. What they say goes into your notebook, and when two pages belong together, you pin them to each other.</p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4 xl:grid-cols-5">
          {CAST.map((c, i) => {
            const [safe, id] = [WHO[c.id], `who-${c.id}`]
            const pic = <img src={`/film/who-${c.id}.webp`} alt="" loading="lazy" className="absolute inset-0 size-full origin-bottom object-contain object-bottom transition-transform duration-200 group-hover:scale-[1.04]" />
            return (
              <li key={c.id} className="group relative flex flex-col border-3 border-ink" style={{ background: c.tone }}>
                {i === CAST.length - 1 && <Either id="peoples" real={<Skulk n={4} className="inset-x-[15%] bottom-full" />} />}
                <div className="dots absolute inset-0" style={{ '--dot': 'rgb(13 10 28 / 0.14)' } as React.CSSProperties} />
                {/* whom one hasn’t met is only heard */}
                <div className="relative mx-auto mt-4 aspect-3/4 w-[84%]">{safe ? <Either id={id} real={pic} safe={<p className="absolute inset-x-0 top-[16%] border-4 border-ink bg-white px-[9%] py-[8%] font-hand text-[clamp(17px,1.5*var(--vw),27px)] leading-tight font-semibold text-ink after:absolute after:top-full after:left-[24%] after:border-x-[9px] after:border-t-[22px] after:border-x-transparent after:border-t-ink after:content-['']">{c.line}</p>} /> : pic}</div>
                <div className="relative flex flex-1 flex-col border-t-3 border-ink bg-pale px-4 pt-3 pb-4 text-ink">
                  {safe ? <>
                    <Says as="h3" id={id} safe={safe.name} real={c.name} className="text-[clamp(24px,1.7*var(--vw),34px)]" />
                    <Says id={id} safe={`${safe.does}.`} real={`${c.does}. ${c.where}`} className="mt-1.5 mb-3 text-[0.92em] leading-snug font-semibold" />
                    <Spoil id={id} at={ch(safe.chapter)} about={safe.name.toLowerCase()} className="mt-auto max-sm:*:px-2!" />
                  </> : <>
                    <h3 className="text-[clamp(24px,1.7*var(--vw),34px)]">{c.name}</h3>
                    <p className="mt-1.5 text-[0.92em] leading-snug font-semibold">{c.does}. {c.where}</p>
                    <p className="mt-1.5 text-[0.92em] leading-snug">“{c.line}”</p>
                  </>}
                </div>
              </li>
            )
          })}
        </ul>
        <div className="mt-10 flex flex-wrap items-center gap-x-9 gap-y-4"><Play play={play} open={open} /><More href="/lore">What happened before you</More></div>
      </section>
      <Either id="peoples" real={
        <section className="relative bg-night pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
          <Slant color="var(--color-night)" flip />
          <h2 className="h-big pad mb-8">And everybody else</h2>
          <Wall all={ALIVE} regions={REGIONS} />
          <p className="pad mt-10 text-dim">Not in the picture, because they blinked: {CAMERA_SHY.map((c) => c.name).join(', ')}.</p>
        </section>} />
      <Extinct all={EXTINCT} />
      <Either id="peoples" real={<Tally />} />
    </>
  )
}
