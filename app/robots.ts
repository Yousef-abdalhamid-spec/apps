import type { MetadataRoute } from 'next';
import { siteBase } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const BASE = await siteBase();
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/login', '/mfa', '/api/'] }],
    sitemap: BASE + '/sitemap.xml',
    host: BASE
  };
}
