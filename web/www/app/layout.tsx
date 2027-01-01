import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Hanken_Grotesk, Shantell_Sans } from 'next/font/google'
import { logo } from '@/art/logo'
import { ABOUT, NAME, settings, SLOGAN, SOURCE } from '@/lib/site'
import Foot from '@/ui/Foot'
import Nav from '@/ui/Nav'
import './globals.css'

const text = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-text' })
const display = Barlow_Condensed({ subsets: ['latin'], weight: '800', style: 'italic', variable: '--font-display' })
/** What is lettered by hand: the comics. */
const lettered = Shantell_Sans({ subsets: ['latin'], axes: ['BNCE', 'INFM'], style: ['normal', 'italic'], variable: '--font-lettered', preload: false })

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await settings()
  return { metadataBase: site, applicationName: NAME, title: { default: `${NAME}: ${SLOGAN}`, template: `%s · ${NAME}` }, description: ABOUT }
}
export const viewport: Viewport = { themeColor: '#12101f', colorScheme: 'dark' }

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const { site, play, open } = await settings()
  // for search engines: what this is, in their own words
  const about = { '@context': 'https://schema.org', '@type': 'VideoGame', name: NAME, description: ABOUT, url: site.href, image: new URL('/film/card.jpg', site).href, genre: ['Adventure', 'Exploration', 'Comedy'], playMode: ['SinglePlayer', 'MultiPlayer'], license: 'https://opensource.org/license/mit', codeRepository: SOURCE, publisher: { '@type': 'Organization', name: 'Flagon, Inc.' } }
  return (
    <html lang="en" className={`${text.variable} ${display.variable} ${lettered.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replaceAll('<', '\\u003c') }} />
        <Nav logo={logo} play={play} open={open} source={SOURCE} />
        <main>{children}</main>
        <Foot play={play} open={open} />
      </body>
    </html>
  )
}
