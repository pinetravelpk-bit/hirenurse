import Site from '../../components/Site';
import { paths } from '../../lib/render.mjs';
import { meta, jsonld } from '../../lib/seo.mjs';
import { site } from '../../lib/site.mjs';
import { cityDetails } from '../../lib/seo-content.mjs';

export const dynamicParams = false;
export function generateStaticParams() { return [{ slug: [] }, ...paths.map((slug) => ({ slug }))]; }

export async function generateMetadata({ params }) {
  const { slug = [] } = await params;
  const m = meta(slug);
  const geo = m.geo ? cityDetails[m.geo] : null;
  return {
    title: slug.length ? m.title : { absolute: 'HireNurse.pk | Hire Qualified Nurses in Pakistan' },
    description: m.description,
    keywords: m.keywords,
    alternates: { canonical: m.canonical, languages: { 'en-PK': m.canonical, 'x-default': m.canonical } },
    robots: m.noindex ? { index: false, follow: true } : undefined,
    openGraph: { type: m.type, url: m.canonical, siteName: site.name, locale: site.locale, title: m.title, description: m.description, images: [{ url: site.ogImage, width: 1200, height: 630, alt: m.title }, ...(m.image !== site.ogImage ? [{ url: m.image, width: 506, height: 506, alt: m.title }] : [])] },
    twitter: { card: 'summary_large_image', title: m.title, description: m.description, images: [site.ogImage] },
    other: geo ? { 'geo.region': geo.region, 'geo.placename': m.geo, 'geo.position': `${geo.lat};${geo.lng}`, ICBM: `${geo.lat}, ${geo.lng}` } : undefined,
  };
}

export default async function Page({ params }) {
  const { slug = [] } = await params;
  return <Site path={slug} ld={jsonld(slug)} />;
}
