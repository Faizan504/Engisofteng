import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/content';
import { imageOf, indexableRoutes } from '@/lib/seo';

/** XML sitemap of every indexable canonical URL, with its share image and a hint of how important / how often it changes. */
export default function sitemap(): MetadataRoute.Sitemap {
  return indexableRoutes().map((r) => {
    const depth = r.route.split('/').filter(Boolean).length;
    const isInsight = r.route.startsWith('/insights/');
    return {
      url: SITE_URL + r.route,
      lastModified: r.lastmod,
      changeFrequency: r.route === '/' || (isInsight && depth < 3) ? 'weekly' : 'monthly',
      priority: r.route === '/' ? 1 : depth === 1 ? 0.8 : depth === 2 ? 0.7 : 0.6,
      images: [imageOf(r.route)],
    };
  });
}
