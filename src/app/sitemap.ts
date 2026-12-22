import type { MetadataRoute } from 'next';
import { ids } from '@/lib/lessons';
import { sitePath } from '@/lib/site';
export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_SITE_ORIGIN || 'https://kodaeung12.github.io';
  return ['', ...ids.map((i) => 'case/' + i + '/')].map((p) => ({
    url: origin + sitePath(`/${p}`),
  }));
}
