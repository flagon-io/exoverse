import { shared } from '@/lib/share'
import { GIFTS, giving } from '@/lib/site'
import { More, Slant } from '@/ui/bits'
import { Give } from './Give'

export const metadata = shared('/donate', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'Donate', 'Exoverse is free, and stays free. If you want to, you can help pay for the servers.')

const ASKED: [string, string][] = [
  ['What do I get for it?', 'A thank you. Nobody plays a better game because they paid, so there is nothing to unlock, no badge and no shorter line.'],
  ['What is it for?', 'The servers, the maps, the mail, and the time of the people who make the game.'],
  ['Where does my card go?', 'To Stripe, on their own page. We never see the number. What we do see is your name, your mail address and how much it was.'],
  ['Can I stop?', 'Whenever you like, and nobody asks you why.'],
  ['Is it tax-deductible?', 'No. The game is made by Flagon, Inc., which is a company and not a charity.'],
]
const SORRY: Record<string, string> = { amount: `That amount didn’t work. Anything from $${GIFTS.least} to $${GIFTS.most} does.`, later: 'That didn’t work just now, and nothing was charged. Please try again later.' }
export default async function Donate({ searchParams }: PageProps<'/donate'>) {
  const [{ key, monthly, manage }, said] = await Promise.all([giving(), searchParams])
  const note = said.thanks !== undefined ? 'Thank you! That keeps the lamp on.' : typeof said.sorry === 'string' ? SORRY[said.sorry] : undefined
  return (
    <>
      <section className="relative overflow-hidden bg-night pt-40 pb-[calc(11*var(--vw))]">
        <img src="/film/hero-street.webp" alt="" className="absolute inset-0 size-full object-cover object-[80%_50%] opacity-35" />
        <div className="absolute inset-0 bg-linear-to-r from-night via-night/80 to-night/20" />
        <div className="pad relative">
          <h1 className="h-huge max-w-[9em]">Help keep the lamp on</h1>
          <p className="mt-6 max-w-[32em] text-[1.15em]">Exoverse is free. All of it, for everybody: no ads, nothing to buy, nothing that is only for those who paid. The servers aren’t free, though. If you like it here and can spare something, this is how.</p>
          {note && <p role="status" className="mt-8 max-w-[34em] border-4 border-ink bg-goo px-6 py-4 font-semibold text-ink">{note}</p>}
          <Give gifts={GIFTS} open={!!key} monthly={monthly} />
          {!key && process.env.NODE_ENV === 'development' && <p className="mt-4 text-[0.9em] text-dim">Only you see this: the button opens once <code>STRIPE_KEY</code> has a value in <code>web/www/.env.local</code>.</p>}
          {manage && <p className="mt-6"><a href={manage} className="text-dim underline underline-offset-4 hover:text-goo">Change or stop a monthly donation</a></p>}
        </div>
      </section>
      <section className="relative bg-deep pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-deep)" />
        <div className="pad">
          <h2 className="h-big">Before you do</h2>
          <dl className="mt-10 grid gap-x-[calc(5*var(--vw))] gap-y-9 lg:grid-cols-2">{ASKED.map(([q, a]) => <div key={q}><dt className="loud text-[clamp(22px,1.8*var(--vw),32px)]">{q}</dt><dd className="mt-2 max-w-[34em] text-dim">{a}</dd></div>)}</dl>
          <p className="mt-14 max-w-[34em]">No money to spare? That’s fine. Build something, find a bug, or bring a friend. It helps just as much.</p>
          <p className="mt-5"><More href="/make">Make something</More></p>
        </div>
      </section>
    </>
  )
}
