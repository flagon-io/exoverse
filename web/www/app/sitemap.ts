import type { MetadataRoute } from 'next'
import { PAGES } from '@/lib/docs'
import { PAGED } from '@/lib/places'
import { settings } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { site } = await settings()
  return ['/', '/lore', '/lore/hello-next-door', '/lore/a-quick-way-home', '/lore/half-a-scarf', '/lore/characters/dolores', '/places', ...PAGED.map((id) => `/places/${id}`), '/guide/doors', '/guide/fuels', '/guide/stuck', '/cast', '/story', '/make', '/host', '/docs', ...PAGES.map((p) => `/docs/${p.slug}`), '/donate', '/credits', '/rules', '/takedown', '/security'].map((path) => ({ url: new URL(path, site).href }))
}
