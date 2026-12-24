// Public verdict text. Research logs (HTTP checks, redirects, domain age, catalog notes,
// "submitted by" / safety-check asides) stay out of what visitors read.

const ABBR = /\b(e\.g|i\.e|vs|Inc|Ltd|Pte|PTE|LLC|Co|Mr|Ms|Dr|St|approx|U\.S|No|etc|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.$/;

/** First sentence, without splitting on "Inc." and similar abbreviations. */
export function firstSentence(v: string): string {
  const s = v.trim();
  const re = /[.!?]["')]?\s+(?=[A-Z0-9"'(])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (!ABBR.test(s.slice(0, m.index + 1))) return s.slice(0, m.index + m[0].trimEnd().length).trim();
  }
  return s;
}

/** Short summary: the first sentence, plus the second when the first is under 60 characters. */
export function shortVerdict(v: string): string {
  const one = firstSentence(v);
  if (one.length >= 60 || one.length === v.trim().length) return one;
  const rest = v.trim().slice(one.length).trim();
  if (!rest) return one;
  return `${one} ${firstSentence(rest)}`.trim();
}

export function countLabel(n: number | null | undefined, one: string, many: string): string {
  const v = n ?? 0;
  return `${v.toLocaleString('en-US')} ${v === 1 ? one : many}`;
}

function balancedEnd(s: string, open: number): number {
  let d = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '(') d++;
    else if (s[i] === ')') { d--; if (d === 0) return i; }
  }
  return -1;
}

function removeSafetyChecks(s: string): string {
  let out = s;
  const re = /passed our read-only safety check/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(out))) {
    let start = m.index;
    let end = m.index + m[0].length;
    const after = out.slice(end);
    const gap = after.match(/^\s*\(/);
    if (gap) {
      const close = balancedEnd(out, end + gap[0].length - 1);
      if (close >= 0) end = close + 1;
    }
    // Eat a trailing "as a distinct product, not a spam clone" only when it is the rest of this clause.
    const tail = out.slice(end).match(/^(?:\s+as a distinct product, not a spam clone)?/);
    if (tail) end += tail[0].length;
    if (out[end] === '.') end++;
    const before = out.slice(0, start);
    const lead = before.match(/(?:^|[.!?]\s*)((?:and |this was |it was )?submitted (?:by the (?:maker|team|developer|agency|maintainer)|to toolhype|from \S+)[^.;]*?[;,]\s*)$/i);
    const stub = before.match(/(?:^|[.!?]\s*)((?:It|This)\s+)$/);
    const cut = lead ? start - lead[1].length : stub ? start - stub[1].length : start;
    out = (out.slice(0, cut) + ' ' + out.slice(end)).replace(/[ \t]{2,}/g, ' ');
    re.lastIndex = cut;
  }
  return out;
}

const MON = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?';
const DATE = `\\d{4}-\\d{2}-\\d{2}|(?:\\d{1,2}\\s+)?${MON}\\s+\\d{1,2},?\\s+\\d{4}|${MON}\\s+\\d{4}|\\b\\d{4}\\b`;

const NOTE = /HTTPS\s*200|\breturned 404\b|\b404s\b|did not redirect|redirect away|\bdomain (?:was |is )?registered\b|\bdomain since\b|domain is only about a month|not already in the catalog|on-page reply|read-only safety check|\bsubmitted by the\b|\bsubmitted to toolhype\b|\bsubmitted nov\b|\bsubmitted from\b/i;

function tidy(s: string): string {
  return s
    .replace(/\(\s*,\s*/g, '(')
    .replace(/,\s*,/g, ',')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,;])/g, '$1')
    .replace(/^[,\s;]+|[,\s;]+$/g, '')
    .replace(/([^.])\.\.(?!\.)/g, '$1.')
    .trim();
}

function junk(s: string): boolean {
  const t = s.replace(/[.!?]+$/, '').trim();
  if (!t || t.length < 8) return true;
  if (/^(the\s+)?[\w.-]+$/i.test(t)) return true;
  if (/^(privacy|terms|new site|new product|brand new|young)$/i.test(t)) return true;
  if (/look real$/i.test(t)) return true;
  return false;
}

function isLogClause(c: string): boolean {
  const t = c.trim();
  if (/^(both returned HTTPS|privacy and terms returned|the homepage |\/terms itself|submitted\b|passed our|the [\w.-]+ domain was registered|the domain was registered|[\w.-]+ itself was not already|privacy (?:and terms )?returned)/i.test(t)) return true;
  if (/^domain (?:was |is )?(?:registered|since)\b/i.test(t)) {
    const rest = t.replace(new RegExp(`^domain (?:was |is )?(?:registered|since) (?:on )?(?:${DATE})(?:\\s*\\([^)]*\\))?\\s*(?:so\\s+)?`, 'i'), '');
    return junk(rest);
  }
  if (/returned 404 on\b/i.test(t) && t.length < 120) return true;
  if (/returned HTTPS\s*200/i.test(t) && !/\$\d/.test(t) && t.length < 220) return true;
  return false;
}

function dropResearchClauses(sentence: string): string {
  const punct = sentence.match(/[.!?]"?$/)?.[0] ?? '.';
  const body = sentence.replace(/[.!?]"?$/, '').trim();
  const said = /^the on-page reply says\s+/i.test(body);
  const bits = body.split(/;\s+/).flatMap((clause) => {
    if (isLogClause(clause)) return [];
    let c = clause;
    c = c.replace(/,?\s*(?:and |so )?the domain is only about a month old/gi, '');
    c = c.replace(new RegExp(`\\bdomain (?:was |is )?registered (?:on )?(?:${DATE})(?:\\s*\\([^)]*\\))?`, 'gi'), '');
    c = c.replace(new RegExp(`\\bdomain since (?:${DATE})`, 'gi'), '');
    c = c.replace(/,?\s*and (?:this |it )?was submitted from \S+(?: rather than .+)?$/i, '');
    c = c.replace(/,?\s*and (?:this |it )?was submitted (?:by the \w+)[^.;]*/gi, '');
    c = c.replace(/\b(?:and |this was |it was )?submitted (?:by the (?:maker|team|developer|agency|maintainer)|to toolhype|from \S+|nov\b)[^.;]*/gi, '');
    c = c.replace(/,?\s*and [\w./:-]+ returned 404\b(?: that day)?/gi, '');
    c = c.replace(/(?:^|[.]\s*)[A-Za-z0-9][\w./:-]* returned 404 on [^.]+\.?/gi, '');
    c = c.replace(/(?:^|[.]\s*)[A-Za-z0-9][\w.-]* itself was not already in the catalog\.?/gi, '');
    c = c.replace(/^the on-page reply says\s+/i, '');
    c = tidy(c).replace(/^(?:so|and|but)\s+/i, '');
    if (!c || junk(c) || isLogClause(c)) return [];
    return [c];
  });
  let joined = tidy(bits.join('; ')).replace(/^(?:so|and)\s+/i, '');
  if (!joined || junk(joined)) return '';
  if (/^[a-z]/.test(joined) && (said || /^[A-Z]/.test(body))) joined = joined[0].toUpperCase() + joined.slice(1);
  return joined + (punct.startsWith('.') || punct.startsWith('!') || punct.startsWith('?') ? punct[0] : '.');
}

function sentencesOf(v: string): string[] {
  const out: string[] = [];
  const re = /[.!?]["')]?\s+(?=[A-Z0-9"'(])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(v))) {
    if (ABBR.test(v.slice(0, m.index + 1))) continue;
    out.push(v.slice(last, m.index + m[0].trimEnd().length).trim());
    last = m.index + m[0].length;
  }
  const tail = v.slice(last).trim();
  if (tail) out.push(tail);
  return out;
}

/** Remove internal checking notes. Leaves sentences with no research log untouched. */
export function stripResearchNotes(verdict: string): string {
  const parts = sentencesOf(removeSafetyChecks(verdict));
  const kept = parts.map((s) => (NOTE.test(s) ? dropResearchClauses(s) : s)).filter(Boolean);
  return tidy(kept.join(' '));
}
