import { COLORS as DOORS } from '@/lib/doors'
import { ACTS as SAFE, CHAPTERS, ch, COLORS as UNNAMED, EPISODES as MILD, GETS as WRAPPED } from '@/lib/safe'
import { shared } from '@/lib/share'
import { settings } from '@/lib/site'
import { ACTS, DOES, EPISODES, GETS, pictureOf, UNLOCKS } from '@/lib/story'
import { Play, Slant, Soon } from '@/ui/bits'
import { Either, Says, Spoil } from '@/ui/spoil'
import Top from '@/ui/Top'

const COUNT = `${EPISODES.length} episodes in ${CHAPTERS[ACTS.filter((a) => !a.side).length - 1]} chapters`
export const metadata = shared('/story', 'card-story', 'An ordinary street, on an ordinary day', 'Story', `An ordinary day, screens that say LOOK OUTSIDE, and a neighbor with a secret. ${COUNT}, from the dishes to the end of everything.`)

const COLORS = ['#12101f', '#1c1838', '#0d0a1c', '#191430', '#0a0814', '#1c1430', '#0d0a1c', '#191430']
const doorOf = (id: string) => DOORS.find((d) => d.id === id)!
/** A color, as a portal of it looks from the front. */
function Dot({ id, className = '' }: { id: string; className?: string }) {
  const { fluid } = doorOf(id)
  return <span aria-hidden className={`block shrink-0 rounded-full border-3 border-pale/85 ${className}`} style={{ boxShadow: id === 'gold' ? '0 0 22px #ffb521aa' : undefined, background: `radial-gradient(circle at 34% 30%, ${fluid[3]} 0 14%, transparent 15%), radial-gradient(circle, ${fluid[2]} 0 52%, ${fluid[1]} 53%)` }} />
}
/** What one gets, in a frame: by itself on a lit wall, or a view that fills it. */
function Shown({ id, className = '' }: { id: string; className?: string }) {
  const { src, view } = pictureOf(id)
  return <span aria-hidden className={`block overflow-hidden ${className}`} style={{ background: 'radial-gradient(circle at 50% 42%, #5b4da6, #2a2258 72%)' }}><img src={src} alt="" loading="lazy" className={`size-full ${view ? 'object-cover' : 'object-contain p-[5%]'}`} /></span>
}
/** The chapter that the episode with this number is in, as a button says it. */
const chapterOf = (no: number) => { let left = no; return ch(ACTS.findIndex((a) => (left -= a.episodes.length) <= 0) + 1) }
/** What a frame shows before one has asked: how far it is until then. */
const Wrapped = ({ no, className = '' }: { no: number; className?: string }) => <span aria-hidden className={`grid place-items-center overflow-hidden ${className}`} style={{ background: 'radial-gradient(circle at 50% 42%, #5b4da6, #2a2258 72%)' }}><span className="loud -skew-x-6 text-[clamp(26px,5*var(--vw),92px)] text-pale/30">{no}</span></span>
/** A color that hasn’t been told. */
const Blank = ({ className = '' }: { className?: string }) => <span aria-hidden className={`block shrink-0 rounded-full border-3 border-dashed border-pale/50 bg-deep ${className}`} />
export default async function Story() {
  const { play, open } = await settings()
  let n = 0
  return (
    <>
      <Top film="street" title="It begins with the dishes"><p>You are an ordinary person on an ordinary day. Every screen in your house tells you to look outside, and your neighbor has something on her belt that she has never shown to anybody. That is all you know, and it is {COUNT}. What happens in them we only say if you ask.</p></Top>
      <section aria-labelledby="unlock" className="pad relative bg-night pt-[calc(4*var(--vw))] pb-[calc(7*var(--vw))]">
        <h2 id="unlock" className="h-big">What you get, and when</h2>
        <p className="mt-5 max-w-[40em] text-[1.1em]">You start with a rake. Your own portal gun comes at the end of the first chapter. Everything after that is worth the wait, so it stays wrapped until you say so.</p>
        <ol className="mt-9 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
          {GETS.map((g) => (
            <li key={g.id} className="flex flex-col">
              {g.id === 'gun' ? <Shown id={g.id} className="aspect-[16/10]" /> : <Either id={`get-${g.id}`} safe={<Wrapped no={g.no} className="aspect-[16/10]" />} real={<Shown id={g.id} className="aspect-[16/10]" />} />}
              <a href={`#episode-${g.no}`} className="mt-3 text-[0.85em] font-bold leading-snug text-goo underline underline-offset-3 hover:text-pale">Episode {g.no}</a>
              <Says as="span" id={`get-${g.id}`} safe={WRAPPED[g.id]?.name ?? 'Something'} real={g.name} className="loud mt-1 text-[clamp(21px,1.6*var(--vw),32px)] leading-[1.05]" />
              <Says as="span" id={`get-${g.id}`} safe={WRAPPED[g.id]?.say ?? ''} real={g.say} className="mt-1.5 text-[0.92em] leading-snug text-dim" />
              {g.id !== 'gun' && <Spoil id={`get-${g.id}`} at={chapterOf(g.no)} about={`what you get in episode ${g.no}`} className="mt-auto pt-3" />}
            </li>
          ))}
        </ol>
        <h3 id="colors" className="h-big mt-[calc(5*var(--vw))] scroll-mt-28">And every color</h3>
        <p className="mt-5 max-w-[40em] text-[1.1em]">You start with none, and end up with {UNLOCKS.length}. A portal does something else in each color, and you keep every one. Which, and when? <a href="/guide/doors" className="font-semibold underline underline-offset-4 hover:text-goo">The guide</a> knows more about them.</p>
        <Spoil id="colors" at="the end" about="every color, and when you get it" className="mt-5" />
        <ol className="mt-9 flex flex-wrap justify-center gap-x-1 gap-y-3">
          {UNLOCKS.map((u) => (
            <li key={u.id} className="flex flex-1 basis-[44%] flex-col items-center border-t-4 border-pale/25 bg-ink px-3 pt-5 pb-4 text-center sm:min-w-[9.5em] sm:basis-[30%] xl:basis-0">
              <Either id="colors" safe={<Blank className="size-[clamp(58px,4.6*var(--vw),92px)]" />} real={<Dot id={u.id} className="size-[clamp(58px,4.6*var(--vw),92px)]" />} />
              <Says as="span" id="colors" safe={UNNAMED[u.id] ?? 'Another one'} real={doorOf(u.id).name} className="loud mt-3 text-[clamp(24px,1.9*var(--vw),38px)]" />
              <a href={`#episode-${u.no}`} className="mt-3 block w-full text-[0.85em] font-bold leading-snug text-dim underline underline-offset-3 hover:text-goo">Episode {u.no}</a>
              {(u.episode.soon || doorOf(u.id).soon) && <span className="mt-3"><Soon /></span>}
            </li>
          ))}
        </ol>
      </section>
      {ACTS.map((act, i) => {
        const [id, safe] = [`act-${i + 1}`, SAFE[act.name]!]
        const pic = (still?: string) => (still ? <img src={`/film/${still}.webp`} alt="" loading="lazy" className="size-full object-cover" /> : <Dot id="gold" className="size-[46%] !w-auto aspect-square shadow-[0_0_90px_#ffb52188]" />)
        return (
        <section key={act.name} className="relative pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]" style={{ background: COLORS[i] }}>
          <Slant color={COLORS[i]!} flip={i % 2 === 1} />
          <div className="pad">
            <div className={`grid items-center gap-x-[calc(5*var(--vw))] gap-y-8 lg:grid-cols-2 ${i % 2 ? 'lg:[&>*:first-child]:order-2' : ''}`}>
              <div>
                <p className="loud flex flex-wrap items-center gap-x-4 gap-y-2 text-[clamp(20px,1.5*var(--vw),28px)] text-goo">
                  <span>{act.side ? 'Whenever you like' : `Chapter ${CHAPTERS[i]}`}</span>
                  {act.time && <span className="text-pale">{act.time[0]!.toUpperCase() + act.time.slice(1)}</span>}
                  {!act.ready && <span className="bg-gold px-2.5 py-0.5 text-[0.72em] text-ink">Still being worked on</span>}
                </p>
                <Says as="h2" id={id} safe={safe.name ?? act.name} real={act.name} className="h-huge mt-2" />
                <Says id={id} safe={safe.say ?? act.say} real={act.say} className="mt-5 max-w-[24em] text-[1.15em] font-bold" />
                <Says id={id} safe={safe.words} real={act.words} className="mt-4 max-w-[34em]" />
                <Spoil id={id} at={act.side ? 'any time' : ch(i + 1)} about={act.side ? 'the short ones on the side' : `what happens in chapter ${CHAPTERS[i]}`} className="mt-6" />
                {act.all && (
                  <div className="mt-6">
                    <h3 className="loud text-[20px] text-goo">You unlock</h3>
                    <p className="mt-1"><span className="loud text-[clamp(26px,2.2*var(--vw),44px)]">Everything else</span></p>
                    <p className="mt-1 max-w-[34em] font-semibold">The story is over, and the list comes out: every place, every achievement, every page and every comic, nothing hidden any more, and how far you are from one hundred percent.</p>
                  </div>
                )}
              </div>
              <div className="leant grid aspect-video place-items-center bg-ink [--lean:44px]">{(safe.still ?? act.still) === act.still && act.still ? pic(act.still) : <Either id={id} safe={safe.still ? pic(safe.still) : <Blank className="aspect-square h-[46%]" />} real={pic(act.still)} />}</div>
            </div>
            <ol className="mt-[calc(4*var(--vw))] grid gap-x-[calc(3*var(--vw))] sm:grid-cols-2 xl:grid-cols-3">
              {act.episodes.map((e) => (
                <li key={e.name} id={`episode-${n + 1}`} className="grid scroll-mt-28 grid-cols-[clamp(42px,3.4*var(--vw),68px)_1fr] items-baseline border-t-3 border-pale/15 py-5">
                  <span className="loud text-[clamp(28px,2.3*var(--vw),46px)] text-goo">{++n}</span>
                  <div>
                    <Says as="h3" id={id} safe={MILD[e.name]?.name ?? e.name} real={e.name} className="loud text-[clamp(22px,1.7*var(--vw),34px)] leading-[1.05]" />
                    <Says id={id} safe={MILD[e.name]?.say ?? e.say} real={e.say} className="mt-2 text-dim" />
                    {e.gets?.map((g) => <p key={g.id} className="mt-3 flex items-center gap-3"><Either id={id} safe={<Wrapped no={n} className="h-14 w-22 shrink-0 *:text-[30px]!" />} real={<Shown id={g.id} className="h-14 w-22 shrink-0" />} /><span className="leading-tight"><Says as="span" id={id} safe={`You get: ${WRAPPED[g.id]?.name ?? 'something'}`} real={`You get: ${g.name}`} className="loud text-[19px]" /><Says as="span" id={id} safe={WRAPPED[g.id]?.say ?? ''} real={g.say} className="text-[0.9em] font-semibold" /></span></p>)}
                    {e.unlocks?.map((c) => <p key={c} className="mt-3 flex items-center gap-2.5"><Either id={id} safe={<Blank className="size-9" />} real={<Dot id={c} className="size-9" />} /><span className="leading-tight"><Says as="span" id={id} safe="Unlocks a color" real={`Unlocks ${doorOf(c).name}`} className="loud text-[19px]" /><Says as="span" id={id} safe="It does something that no other does" real={DOES[c] ?? ''} className="text-[0.9em] font-semibold" /></span></p>)}
                    {e.soon && <p className="mt-2"><Soon /></p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        )
      })}
      <section className="pad relative grid gap-x-16 gap-y-8 bg-night pt-[calc(6*var(--vw))] pb-[calc(8*var(--vw))] lg:grid-cols-2">
        <Slant color="var(--color-night)" flip />
        <h2 className="h-big">Everybody has noticed something. Nobody has noticed all of it</h2>
        <div className="grid content-start gap-5">
          <p className="text-[1.1em]">What people tell you goes into your notebook, in their words, wrong explanation included. When two pages belong together you pin them to each other, and that is how you find out what they never did.</p>
          <p className="text-dim">It works alone and is better with friends. The place is everybody’s, the progress is yours, and what you have earned moves house with you.</p>
          <p className="mt-3"><Play play={play} open={open} /></p>
        </div>
      </section>
    </>
  )
}
