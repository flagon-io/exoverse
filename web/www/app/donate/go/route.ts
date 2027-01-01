import { GIFTS, giving, settings } from '@/lib/site'
import { pace } from '@/lib/pace'

/** For one address, and for all of them together: Stripe answers only so often. Nobody gives ten times in ten minutes. */
const [one, all] = [pace(10, 600), pace(120, 60)]

/** Makes a checkout page at Stripe for just this amount, and sends whoever asked there. The card is typed in over there, and never comes past us. */
export async function POST(ask: Request) {
  const [{ key, monthly }, { site }] = await Promise.all([giving(), settings()])
  const to = (at: string | URL) => new Response(null, { status: 303, headers: { Location: String(at), 'Cache-Control': 'no-store' } })
  const back = (why: string) => to(new URL(`/donate?${why}`, site))
  // a form on somebody else's page isn't ours
  if ((ask.headers.get('sec-fetch-site') ?? 'same-origin') !== 'same-origin') return new Response('Not from here.', { status: 403 })
  if (!one(ask.headers.get('cf-connecting-ip') ?? ask.headers.get('fly-client-ip') ?? '') || !all('')) return new Response('That was a lot at once. Try again in ten minutes.', { status: 429, headers: { 'Retry-After': '600' } })
  const form = await ask.formData().catch(() => null)
  const every = form?.get('every') === 'month'
  const amount = String(form?.get('amount') ?? '')
  const cents = /^\d{1,5}([.,]\d{1,2})?$/.test(amount) ? Math.round(Number(amount.replace(',', '.')) * 100) : 0
  if (cents < GIFTS.least * 100 || cents > GIFTS.most * 100) return back('sorry=amount')
  if (!key || (every && !monthly)) return back('sorry=later')
  const what = new URLSearchParams({
    mode: every ? 'subscription' : 'payment', success_url: new URL('/donate?thanks', site).href, cancel_url: new URL('/donate', site).href,
    'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(cents),
    'line_items[0][price_data][product_data][name]': every ? 'Exoverse, every month' : 'Exoverse',
    'line_items[0][price_data][product_data][description]': 'A donation to a free game by Flagon, Inc. It buys nothing in the game, and is not tax-deductible.',
    ...(every ? { 'line_items[0][price_data][recurring][interval]': 'month' } : { submit_type: 'donate' }),
    'payment_method_types[0]': 'card',
  })
  const said = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: what, signal: AbortSignal.timeout(10_000) }).catch(() => null)
  const page: { url?: string; error?: { type?: string; code?: string } } | null = await said?.json().catch(() => null)
  if (!said?.ok || !page?.url) { console.error('Stripe made no checkout page', said?.status, page?.error?.type, page?.error?.code); return back('sorry=later') }
  return to(page.url)
}
