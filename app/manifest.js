import { site } from '../lib/site.mjs';
export const dynamic = 'force-static';
export default function manifest() {
  return { name: 'HireNurse.pk — Hire Qualified Nurses in Pakistan', short_name: 'HireNurse', description: site.description, start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#073e59', lang: 'en-PK', categories: ['health', 'medical', 'business'], icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] };
}
