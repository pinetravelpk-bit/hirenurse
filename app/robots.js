import { abs } from '../lib/site.mjs';
export const dynamic = 'force-static';
// Search engines and AI assistants / answer engines are explicitly welcome (SEO, AEO, GEO).
const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'Bingbot', 'DuckAssistBot', 'meta-externalagent', 'Amazonbot', 'CCBot', 'cohere-ai', 'YouBot', 'MistralAI-User'];
export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/_next/static/chunks/*.map', '/admin', '/api/'] }, ...aiBots.map((userAgent) => ({ userAgent, allow: '/', disallow: ['/admin', '/api/'] }))],
    sitemap: abs('/sitemap.xml'),
    host: abs('/'),
  };
}
