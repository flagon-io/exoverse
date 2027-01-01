import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Hanken_Grotesk } from 'next/font/google'
import './globals.css'

const font = Hanken_Grotesk({ subsets: ['latin'], variable: '--font' })
const loud = Barlow_Condensed({ subsets: ['latin'], weight: '700', style: ['normal', 'italic'], variable: '--loud' })

export const metadata: Metadata = { title: 'sudo · Exoverse', robots: { index: false, follow: false } }
export const viewport: Viewport = { themeColor: '#1a182e' }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return <html lang="en" className={`${font.variable} ${loud.variable}`}><body>{children}</body></html>
}
