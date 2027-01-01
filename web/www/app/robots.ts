import type { MetadataRoute } from 'next'
import { settings } from '@/lib/site'

/** Nobody finds a site by accident that doesn't know where it stands. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { site } = await settings()
  return process.env.SITE_URL ? { rules: { userAgent: '*', allow: '/' }, sitemap: new URL('/sitemap.xml', site).href } : { rules: { userAgent: '*', disallow: '/' } }
}
