// "Why it's buzzing" selection rule (see docs/buzz-top-posts.md).
// A post qualifies only if: >=100 likes OR >=10K views, it's an original post (not a reply/retweet),
// and its text actually mentions the tool (a keyword from its buzz query) and doesn't hit the tool's exclude list.
// Qualifying posts are ranked by engagement and the top 3 are shown; if none qualify the section is hidden.
export const MIN_LIKES = 100, MIN_VIEWS = 10000, MIN_LIKES_WITH_VIEWS = 10, SHOW = 3, MAX_AGE_DAYS = 7; // views-only posts still need 10+ likes (filters zero-like promos)
export const engagement = (p) => p.likes + 3 * p.reposts + 2 * p.replies + 2 * (p.quotes || 0) + (p.views || 0) / 100;
// Per-tool exclusions for ambiguous names (e.g. "figma" is also a toy-figure line).
export const EXCLUDE = {
  figma: /figure|フィギュア|figma\S*ちゃん|#figma|\bfigma\s*(?:no|\d)|max factory|グッドスマイル|予約|fate|ねんどろいど/i,
  claude: /claude monet|van damme/i,
  make: /^/, // generic word; only accept posts that say make.com / "make.com"
};
// Official product accounts: their original posts count as relevant even without the name in the text.
// (Founders/parent companies are NOT listed here; their posts must still name the product.)
export const OFFICIAL = {
  chatgpt: ['chatgptapp'], grok: ['grok', 'xai'], cursor: ['cursor_ai'], canva: ['canva'], midjourney: ['midjourney'],
  elevenlabs: ['elevenlabsio', 'elevenlabs'], n8n: ['n8n_io'], lovable: ['lovable_dev', 'lovable'], v0: ['v0'], windsurf: ['windsurf'],
  bolt: ['boltdotnew'], zapier: ['zapier'], make: ['make_hq'], crewai: ['crewaiinc'], runway: ['runwayml'], pika: ['pika_labs'],
  capcut: ['capcutapp'], gamma: ['meetgamma'], jasper: ['heyjasperai'], 'copy-ai': ['copy_ai'], figma: ['figma'], notion: ['notionhq'],
  claude: ['claudeai'], gemini: ['geminiapp'], perplexity: ['perplexity_ai'], replit: ['replit'], suno: ['suno'], heygen: ['heygen_official'],
  higgsfield: ['higgsfield_ai'], base44: ['base44'], 'kling-ai': ['kling_ai'], genspark: ['genspark_ai'], opusclip: ['opusclip'], manus: ['manusai'], papertrade: ['papertrade_xyz'],
  'inbox-zero': ['inboxzero_ai'], voicestudio: ['voicestudiosh'], glimpse: ['elorianai'], nitrostack: ['nitrostackai'],
  comfyui: ['comfyui'], 'fish-audio': ['fishaudio'], antigravity: ['antigravity'],
  episode: ['episodeai'], aeosome: ['aeosomeai'], cadyam: ['codeyam_ai'], 'the-engine': ['theenginelabs'], 'thunai-edge': ['thunaiai'],
  hexby: ['hexbyai'], 'step-5': ['StepFun_ai'], 'cv-objective': ['CVobjective'], recpix: ['iamsrikanth_dev'],
};
// Generic "N AI tools you should know" list posts: only used when nothing better qualifies.
export const LISTICLE = /^\W*\d+\s+(?:\S+\s+){0,3}(?:ai\s+)?(?:tools|links|websites|apps|courses)\b|\b\d+\s+(?:useful|must-use|free)\s+(?:ai\s+)?(?:tools|links|websites)\b|tools (?:you should know|nobody told you)/i;
const STOP = new Set(['code', 'editor', 'coding', 'vibe', 'song', 'meeting', 'motion', 'dashboards', 'artifacts', 'url:', '@grok is this true']);
const KW_OVERRIDE = { 'claude-motion': ['claude motion', 'claude dashboards'], voyager: ['voyager.so', 'voyager'], papertrade: ['papertrade'],
  'inbox-zero': ['inbox zero', 'getinboxzero', 'inboxzero'], 'ai-job-search': ['ai-job-search', 'ai job search', 'madslorentzen'], glimpse: ['elorian'],
  notion: ['notion'], figma: ['figma'], '1in8b': ['1 in 8 billion', '1in8b', '80億分の1'],
  orca: ['orca'], headroom: ['headroom'], viktor: ['viktor'], talanoa: ['talanoa'], 'beam-win': ['beam.win'], orke: ['orke'],
  antigravity: ['antigravity', 'google antigravity', 'antigravity.google'] };
export function keywords(query, slug) {
  if (KW_OVERRIDE[slug]) return KW_OVERRIDE[slug];
  return rawKeywords(query).filter((k) => !STOP.has(k));
}
function rawKeywords(query) {
  const k = new Set();
  for (const m of query.matchAll(/"([^"]+)"/g)) k.add(m[1].toLowerCase());
  for (const m of query.matchAll(/url:([\w.\-\/]+)/g)) k.add(m[1].toLowerCase());
  for (const m of query.matchAll(/@(\w+)/g)) k.add(m[1].toLowerCase());
  const bare = query.replace(/"[^"]+"/g, ' ').replace(/url:\S+/g, ' ').replace(/-\S+/g, ' ').replace(/[()]/g, ' ');
  for (const w of bare.split(/\s+/)) if (w && !/^(OR|AND|lang:\w+)$/i.test(w) && w.length >= 4) k.add(w.toLowerCase().replace(/^@/, ''));
  return [...k];
}
// now: reference time; posts older than MAX_AGE_DAYS are dropped so carried-over posts don't outlive the 7-day window.
// X API post text comes HTML-escaped (&amp; &lt; &gt;); Astro escapes again on render, so decode once here.
export const unescapeX = (s = '') => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export function selectTop(slug, query, posts, now = Date.now()) {
  const kw = keywords(query, slug), ex = EXCLUDE[slug], cutoff = +new Date(now) - MAX_AGE_DAYS * 864e5;
  const seen = new Set();
  return posts.map((p) => p && { ...p, text: unescapeX(p.text) }).filter((p) => {
    if (!p || seen.has(p.id)) return false; seen.add(p.id);
    if (p.created_at && +new Date(p.created_at) < cutoff) return false;
    const t = (p.text || '').toLowerCase();
    if (p.isReply || /^@\w+/.test(p.text || '') || /^rt @/i.test(p.text || '')) return false;
    if (!(p.likes >= MIN_LIKES || ((p.views || 0) >= MIN_VIEWS && p.likes >= MIN_LIKES_WITH_VIEWS))) return false;
    if (ex && slug !== 'make' && ex.test(p.text || '')) return false;
    if ((OFFICIAL[slug] || []).includes((p.author || '').toLowerCase())) return true;
    // relevance: the tool must be named in the post text itself (a bare link to e.g. a notion.so page doesn't count)
    const key = t.replace(/https?:\/\/\S+/g, '').slice(0, 80);
    if (seen.has(key)) return false; seen.add(key);
    return kw.some((k) => t.replace(/https?:\/\/\S+/g, ' ').includes(k.replace(/^url:/, '')));
  }).sort((a, b) => engagement(b) - engagement(a)).filter((p, _, all) => !LISTICLE.test(p.text || '') || all.every((q) => LISTICLE.test(q.text || ''))).slice(0, SHOW);
}
// Normalize an X API v2 search/lookup payload.
export function normalize(j) {
  const users = Object.fromEntries((j?.includes?.users || []).map((u) => [u.id, u.username]));
  return (j?.data || []).map((x) => ({ id: x.id, url: x.url || `https://x.com/${users[x.author_id] || 'i'}/status/${x.id}`, author: users[x.author_id] || null,
    text: (x.note_tweet?.text || x.text || '').slice(0, 280), created_at: x.created_at, likes: x.public_metrics?.like_count || 0,
    reposts: x.public_metrics?.retweet_count ?? x.public_metrics?.repost_count ?? 0, replies: x.public_metrics?.reply_count || 0, views: x.public_metrics?.impression_count ?? null,
    quotes: x.public_metrics?.quote_count || 0, isReply: !!(x.in_reply_to_user_id || (x.referenced_tweets || []).some((r) => r.type !== 'quoted')),
    urls: (x.entities?.urls || []).map((u) => u.expanded_url || '') }));
}
