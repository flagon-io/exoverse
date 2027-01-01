import type { Metadata, Viewport } from 'next'
import { Hanken_Grotesk, Barlow_Condensed, Shantell_Sans } from 'next/font/google'
import { Controller } from '@/ui/Controller'
import { Swept } from '@/ui/Shelved'
import '@exoverse/comic/comic.css'
import './globals.css'

const font = Hanken_Grotesk({ subsets: ['latin'], variable: '--font' })
const loud = Barlow_Condensed({ subsets: ['latin'], weight: '700', style: ['normal', 'italic'], variable: '--loud' })
/** What is lettered by hand: the comics, and only once somebody opens them. */
const hand = Shantell_Sans({ subsets: ['latin'], axes: ['BNCE', 'INFM'], style: ['normal', 'italic'], variable: '--hand', preload: false })

const ABOUT = 'Get out of the house. Experiment irresponsibly.'
export const metadata: Metadata = {
  // nobody knows while building where this will run: the server writes its own address over this one (internal/server/client.go)
  metadataBase: new URL('http://exoverse.invalid'),
  title: { default: 'Exoverse', template: '%s · Exoverse' }, description: ABOUT, robots: { index: false },
  // the picture next to it is opengraph-image.jpg, made by the film studio
  openGraph: { type: 'website', siteName: 'Exoverse', title: 'Exoverse', description: ABOUT }, twitter: { card: 'summary_large_image' },
}
export const viewport: Viewport = { viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#e6e9f8' }, { media: '(prefers-color-scheme: dark)', color: '#1a182e' }] }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${font.variable} ${loud.variable} ${hand.variable}`} suppressHydrationWarning>
      <body>{children}<Controller /><Swept /></body>
    </html>
  )
}
