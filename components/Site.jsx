import Script from 'next/script';
import { renderSite } from '../lib/render.mjs';

export default function Site({ path = [], ld }) {
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replaceAll('<', '\\u003c') }} />}
      <div id="site" dangerouslySetInnerHTML={{ __html: renderSite(path) }} />
      <Script src="/interactions.js" strategy="afterInteractive" />
    </>
  );
}
