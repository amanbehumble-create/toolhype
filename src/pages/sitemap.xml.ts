import { getPacks, essentials } from '../lib/creators';
import type { APIRoute } from 'astro'; import { getTools, getCommunities, BUZZ_AT } from '../lib/data'; import { getPairs, allWeeks, currentHype } from '../lib/geo'; import { getIssues } from '../lib/prompts'; import { getAgents } from '../lib/agents';
export const GET: APIRoute = ({ site }) => {
  const today = (BUZZ_AT || new Date().toISOString()).slice(0, 10);
  const newestAdded = [...getTools()].map((t) => t.addedAt).sort().at(-1) || today;
  const lm: Record<string, string> = Object.fromEntries([...getTools().map((t) => [`/tools/${t.slug}`, t.addedAt]), ...getAgents().map((a) => [`/grok-bot-agents/${a.slug}`, a.addedAt]),
    // frozen weekly snapshots and Prompt Drop issues keep their own dates instead of "today"
    ...allWeeks().map((w) => [`/hype/${w.week}`, w.computedAt.slice(0, 10)]), ...getIssues().map((i) => [`/prompts/${i.slug}`, i.date]),
    // /new changes when a tool is added, even if the X buzz scan has not refreshed yet
    ['/new', newestAdded], ['/', newestAdded > today ? newestAdded : today], ['/about', '2026-12-31'],
    ...getCommunities().map((c) => {
      const dates = getTools().filter((t) => t.useCases.includes(c.slug)).map((t) => t.addedAt).sort();
      return [`/c/${c.slug}`, dates.at(-1) || today] as [string, string];
    })] );
  // The live week's permalink canonicalizes to /hype until it's frozen, so only frozen weeks are listed.
  const live = currentHype().week;
  const paths = ['/', '/about', '/privacy', '/terms', '/trending', '/hype', ...allWeeks().filter((w) => w.week !== live).map((w) => `/hype/${w.week}`), '/vs', ...getPairs().map((p) => `/vs/${p.slug}`), '/best', ...getCommunities().map((c) => `/best/${c.slug}`), '/badge', '/creators', ...getPacks().map((p) => `/creators/${p.slug}`), ...essentials().map((c) => `/creators/${c.handle}`), '/new', '/buzz', '/submit', '/newsletter', '/prompts', '/grok-bot-agents', ...getAgents().map((a) => `/grok-bot-agents/${a.slug}`), ...getIssues().map((i) => `/prompts/${i.slug}`), ...getCommunities().map((c) => `/c/${c.slug}`), ...getTools().map((t) => `/tools/${t.slug}`)];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${new URL(p, site)}</loc><lastmod>${lm[p] ?? today}</lastmod></url>`).join('\n')}\n</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
