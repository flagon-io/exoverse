import type { Metadata } from 'next'
import { ABOUT, NAME, SLOGAN } from './site'

/**
 * What a page is called, and what comes along when somebody sends its link to a friend: the picture, the words, and the same for whoever
 * reads it out. card: a picture in public/film, 1200 by 630, made by the film studio.
 */
export function shared(path: string, card: string, alt: string, title?: string, description = ABOUT): Metadata {
  const whole = title ? `${title} · ${NAME}` : `${NAME}: ${SLOGAN}`
  const images = [{ url: `/film/${card}.jpg`, width: 1200, height: 630, type: 'image/jpeg', alt }]
  return {
    ...(title && { title }), description, alternates: { canonical: path },
    openGraph: { type: 'website', siteName: NAME, locale: 'en_US', url: path, title: whole, description, images },
    twitter: { card: 'summary_large_image', title: whole, description, images },
  }
}
