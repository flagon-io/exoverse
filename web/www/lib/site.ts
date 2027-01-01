import { connection } from 'next/server'

export const NAME = 'Exoverse'
export const SLOGAN = 'Get out of the house. Experiment irresponsibly.'
export const SOURCE = 'https://github.com/flagon-io/exoverse'
/** Whoever makes all this. The terms and what is kept about whom stand there, for this and everything else it makes: `next.config.ts` sends the addresses here on. */
export const COMPANY = 'https://flagon.io'
/** Where an AI connects to the official server. What it does there stands at its /llms.txt. */
export const CONNECT = 'https://mcp.exoverse.io'
export const ABOUT = 'You are an ordinary person, and every screen in your house says LOOK OUTSIDE. Your neighbor is hiding the only portal gun there is. A game on the real earth, and a long way past it.'

/** An address from a setting, or nothing. One that is broken stops the page instead of ending up in it. */
const address = (name: string) => { const v = process.env[name]?.trim(); return v ? new URL(v) : undefined }

/** What is suggested, in dollars, and between what and what anything else goes. */
export const GIFTS = { once: [5, 10, 25, 50], month: [3, 5, 10, 20], least: 2, most: 1000 }
/** One of Stripe's own pages, and nothing else. */
const stripe = (v: string) => { const at = new URL(v); if (at.protocol !== 'https:' || !/(^|\.)stripe\.com$/.test(at.hostname)) throw new Error(`Not a page of Stripe: ${at.hostname}`); return at.href }
/**
 * Whether one can give something here. `STRIPE_KEY` is a key that may do nothing but make checkout pages; without it the button says that it opens soon. `DONATE_MANAGE` is the page of Stripe where
 * one changes or stops a monthly donation. Without that one nobody can begin one either, except while the site is being worked on: whoever can start has to be able to stop.
 */
export const giving = async () => {
  await connection()
  const [key, manage] = [process.env.STRIPE_KEY?.trim(), process.env.DONATE_MANAGE?.trim()]
  return { key, manage: manage ? stripe(manage) : undefined, monthly: !!manage || process.env.NODE_ENV === 'development' }
}

/**
 * What differs from one place to the next, read when somebody asks and not when the site is built, so one image does for all of them.
 * `SITE_URL` is where this site stands. `PLAY_URL` is where the game does; while it isn't open to strangers there is none, and no button. `OPEN` says whether strangers can make an account there, as it does for the game. `CONTACT_EMAIL` is where letters go that belong to nobody else, on the pages about the rules, taking something down and security.
 */
export const settings = async () => {
  await connection()
  const contact = process.env.CONTACT_EMAIL?.trim() || undefined
  if (contact && !/^[^\s@<>"]+@[^\s@<>"]+$/.test(contact)) throw new Error('CONTACT_EMAIL is no email address')
  return { contact, site: address('SITE_URL') ?? new URL(`http://localhost:${process.env.PORT ?? 4322}`), play: address('PLAY_URL')?.href, open: process.env.OPEN === 'true' }
}
