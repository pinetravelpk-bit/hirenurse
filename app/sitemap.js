import { paths } from '../lib/render.mjs';
import { indexablePaths, urlOf } from '../lib/seo.mjs';
import { abs } from '../lib/site.mjs';
import { articleDetails } from '../lib/seo-content.mjs';
export const dynamic = 'force-static';
const BUILD = new Date().toISOString();
export default function sitemap() {
  return indexablePaths(paths).map((p) => ({
    url: abs(urlOf(p)),
    lastModified: p[0] === 'resources' && p[1] && articleDetails[p[1]] ? articleDetails[p[1]].date : BUILD,
    changeFrequency: p.length === 0 ? 'weekly' : p[0] === 'resources' ? 'monthly' : 'weekly',
    priority: p.length === 0 ? 1 : p.length === 1 ? 0.8 : p.length === 2 ? 0.7 : 0.6,
    ...(p.length === 0 ? { images: [abs('/images/hero.webp')] } : {}),
  }));
}
