import Script from 'next/script';
import { renderNotFound } from '../lib/render.mjs';

export const metadata = { title: 'Page not found', robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <>
      <div id="site" dangerouslySetInnerHTML={{ __html: renderNotFound() }} />
      <Script src="/interactions.js" strategy="afterInteractive" />
    </>
  );
}
