import type { APIRoute } from 'astro'; import { getTools, byNew } from '../lib/data'; import { getIssues } from '../lib/prompts';
const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);
export const GET: APIRoute = ({ site }) => {
  const items = [...getTools()].sort(byNew).slice(0, 30).map((t) => `<item><title>${esc(t.name)}</title><link>${new URL('/tools/' + t.slug, site)}</link><guid>${new URL('/tools/' + t.slug, site)}</guid><pubDate>${new Date(t.addedAt).toUTCString()}</pubDate><description>${esc(`${t.pricing}. ${t.verdict}`)}</description></item>`).join('');
  const pi = getIssues().map((i) => `<item><title>${esc(i.title)}</title><link>${new URL('/prompts/' + i.slug, site)}</link><guid>${new URL('/prompts/' + i.slug, site)}</guid><pubDate>${new Date(i.date).toUTCString()}</pubDate><description>${esc(i.intro)}</description></item>`).join('');
  const self = new URL('/rss.xml', site).href;
  const newest = [...getTools()].sort(byNew)[0];
  const built = newest ? new Date(newest.addedAt).toUTCString() : new Date().toUTCString();
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>toolhype — New this week</title><link>${new URL('/new', site)}</link><description>New AI tools and software</description><atom:link href="${self}" rel="self" type="application/rss+xml"/><lastBuildDate>${built}</lastBuildDate>${pi}${items}</channel></rss>`, { headers: { 'Content-Type': 'application/rss+xml' } });
};
