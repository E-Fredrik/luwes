// Luwes engine: finds AI writing habits and applies safe text fixes. No dependencies.
// Browser: import { analyze, clean } from './engine.mjs'
// Terminal: node engine.mjs draft.txt [--clean] [--casual] [--lang id|en]

const list = (s) => s.trim().split(/\s*,\s*/);

// Measured on same-topic human/AI pairs (176 English, 264 Indonesian). See the README.
export const HABITS = {
  en: {
    ai: list(`each, rather than, whether, careful, carefully, clear, simply, patience, quiet, shaped, sense of, carry, across, toward, grateful, matters, genuine, thoughtful, meaningful, crucial, essential, vital, pivotal, significant, additionally, moreover, furthermore, overall, ultimately, ensure, ensuring, foster, fostering, navigate, navigating, insights, landscape, everyone, without, ordinary, practical, delve, tapestry, testament, seamless, robust, holistic, underscores`),
    human: list(`you, your, it's, i, we, this is, there, just, very, really, even, some, good, great, get, have to, will, out, off, up, if, sure, fact, don't, doesn't, isn't, i've, you're, here, all, no, my, please, times`),
  },
  id: {
    ai: list(`terasa, sering kali, seringkali, sederhana, sekadar, justru, tetap, setiap, kecil, menjaga, memahami, wajar, hangat, jauh lebih, perlahan, melainkan, karena itu, meski, meskipun, namun, selain itu, berbagai, semakin, bagi, serta, terutama, kebiasaan, penting, memastikan, krusial, menjadi, sebagai, tidak hanya, tetapi juga`),
    human: list(`jadi, bisa, kalau, itu, sampai, sudah, soal, supaya, masih, ada, lagi, akan, maka, adalah, saja, makin, sekarang, saat ini, tapi, tak, kita, anda, kamu, aku, saya, dia, hal ini, melakukan, mempunyai, mengenai, tentunya, tentu saja, ya, yg, buat, apa`),
  },
};

const CONTRAST = {
  en: /\b(?:not (?:just|only|merely|simply)\b|rather than\b|isn't (?:just|about)\b|is not (?:just|about)\b)/gi,
  id: /\b(?:bukan (?:sekadar|hanya|cuma)|tidak hanya|bukan [^.,!?]{2,60}, melainkan|melainkan)\b/gi,
};
const TRIPLE = /(?<![\p{L}\p{N}'-])[\p{L}\p{N}'-]+, (?!(?:whether|which|who|where|when|while|if|but|so|because|and|or|yang|sehingga|karena|tetapi|tapi|jadi|kalau|jika|sebab|sedangkan|dan|atau)\b)[^,.!?;:()\n]{2,45},? (?:and|or|dan|atau|serta) (?!not\b|tidak\b)[\p{L}\p{N}'-]+/giu;

const ID_MARK = /\b(?:yang|dan|di|ini|itu|untuk|dengan|dari|pada|tidak|adalah|akan|juga|atau|bisa|dalam|ke|karena|oleh|saya|kita|jadi|kalau|nggak)\b/gi;
const EN_MARK = /\b(?:the|and|of|to|in|is|that|for|it|with|as|are|on|this|be|was|by|or|you|not|have|from|at)\b/gi;
const count = (s, re) => (s.match(re) || []).length;

export function detectLang(text) {
  return count(text, ID_MARK) > count(text, EN_MARK) ? 'id' : 'en';
}

const ABBR = /(?:^|[\s("'“])(?:dll|dkk|dsb|dst|hlm|yth|dr|prof|ir|drs|mr|mrs|ms|st|vs|etc|e\.g|i\.e|fig|al|jl|pt|cv|tbk|s\.kom|m\.kom|ph\.d|\p{L})\.$/iu;

export function splitSentences(paragraph) {
  const out = [];
  let buf = '';
  for (const piece of paragraph.split(/(?<=[.!?…]["'”’)]*)\s+/u)) {
    buf = buf ? `${buf} ${piece}` : piece;
    if (ABBR.test(buf) || /\bNo\.$/.test(buf)) continue;
    out.push(buf);
    buf = '';
  }
  if (buf) out.push(buf);
  return out.filter((s) => s.trim());
}

const wordCount = (s) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
const paragraphs = (t) => t.split(/\n+/).filter((p) => p.trim());

const variationOf = (lengths) => {
  if (lengths.length < 2) return null;
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  return Math.sqrt(lengths.reduce((a, b) => a + (b - mean) ** 2, 0) / lengths.length) / mean;
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Finds frozen terms that were in the source but are gone from the result.
export const missingTerms = (terms, source, result) =>
  terms.filter((t) => new RegExp(wordsRe([t]).source, 'iu').test(source) && !new RegExp(wordsRe([t]).source, 'iu').test(result));

const wordsRe = (arr) =>
  new RegExp(`(?<![\\p{L}\\p{N}'-])(?:${[...arr].sort((a, b) => b.length - a.length).map(escapeRe).join('|')})(?![\\p{L}\\p{N}'-])`, 'giu');
const RE = Object.fromEntries(Object.entries(HABITS).map(([l, h]) => [l, { ai: wordsRe(h.ai), human: wordsRe(h.human) }]));

// Logistic weights fitted on 75% of those pairs, checked on the other 25%. Order matches FEATURES.
export const FEATURES = ['variation', 'lists', 'commas', 'asides', 'contrast', 'aiWords', 'humanWords'];
const MODEL = {
  en: { mean: [0.406, 13.249, 61.096, 6.329, 1.136, 11.543, 51.785], sd: [0.185, 10.051, 32.441, 15.81, 2.827, 11.879, 46.42], w: [-1.264, 1.172, 0.079, -1.034, -0.052, 1.687, -1.406], b: -0.297 },
  id: { mean: [0.419, 10.872, 62.814, 6.897, 1.622, 36.265, 57.608], sd: [0.204, 10.122, 26.432, 12.363, 3.713, 26.327, 45.109], w: [-2.094, 0.725, 0.891, -1.299, 0.12, 1.853, -1.017], b: -0.597 },
};

export const MIN_WORDS = 60;

export function analyze(input, lang) {
  const text = String(input).normalize('NFC').replace(/’/g, "'");
  const l = lang || detectLang(text);
  const sentences = paragraphs(text).flatMap(splitSentences);
  const words = wordCount(text);
  const per = (re) => (words ? (1000 * count(text, re)) / words : 0);
  const metrics = {
    variation: variationOf(sentences.map(wordCount).filter((n) => n > 0)) ?? 0,
    lists: per(TRIPLE),
    commas: per(/,/g),
    asides: per(/[(?!]/g),
    contrast: per(CONTRAST[l]),
    aiWords: per(RE[l].ai),
    humanWords: per(RE[l].human),
  };
  const m = MODEL[l];
  const z = FEATURES.reduce((sum, f, i) => sum + m.w[i] * ((metrics[f] - m.mean[i]) / m.sd[i]), m.b);
  const score = words >= MIN_WORDS ? Math.round(100 / (1 + Math.exp(-z))) : null;
  const hits = [];
  for (const [type, re] of [['contrast', CONTRAST[l]], ['list', TRIPLE], ['word', RE[l].ai]]) {
    for (const x of text.matchAll(re)) {
      const start = x.index;
      const end = start + x[0].length;
      if (!hits.some((h) => start < h.end && end > h.start)) hits.push({ start, end, type, text: x[0] });
    }
  }
  hits.sort((a, b) => a.start - b.start);
  return { lang: l, words, sentences: sentences.length, metrics, score, hits, text };
}

// The request for the skill's second pass: source, current rewrite, and what is still wrong with it.
export function secondPassRequest(source, rewrite, lang) {
  const a = analyze(rewrite, lang);
  const lists = a.hits.filter((h) => h.type === 'list').length;
  const flagged = [...new Set(a.hits.map((h) => JSON.stringify(h.text)))].join(', ') || 'none';
  return `Do only the second pass on this rewrite. Output the full corrected rewrite.

SOURCE:
${source.trim()}

CURRENT REWRITE:
${rewrite.trim()}

HABITS STILL FOUND: sentence length variation ${a.metrics.variation.toFixed(2)} (people: 0.5 or more), three-item lists ${lists}, flagged: ${flagged}`;
}

// ---------- safe fixes ----------

const upper = (s) => s.replace(/^(["'“(]*)(\p{Ll})/u, (_, q, c) => q + c.toUpperCase());
const lower = (s) => s.replace(/^\p{Lu}/u, (c) => c.toLowerCase());

// [pattern, replacement, casualOnly]. '' removes the phrase and capitalises what follows.
const RULES = {
  en: [
    [/\b(?:it is|it's) (?:important|worth|crucial|essential) (?:to note|noting|to remember|to recogni[sz]e) that /gi, ''],
    [/\bit should be noted that /gi, ''],
    [/(?<=^|[.!?] )(?:additionally|moreover|furthermore|in addition|overall|ultimately|in conclusion|to conclude|in summary|in today's (?:fast-paced |digital |modern )*(?:world|age|era|society)), /gi, ''],
    [/\bnot only ([^,.;!?]{3,80}?),? but also /gi, '$1 and also '],
    [/\bplay(s|ed)? an? (?:crucial|vital|pivotal|key|essential|significant|important) role in /gi, (m, s) => `${{ s: 'is', ed: 'was' }[s] || 'are'} a big part of `],
    [/\ban? (?:crucial|vital|pivotal|essential) /gi, 'an important '],
    [/\b(?:crucial|vital|pivotal)\b/gi, 'important'],
    [/\ba (?:wide range|wide variety|myriad|plethora|multitude) of /gi, 'many '],
    [/\bin order to\b/gi, 'to'],
    [/\bdue to the fact that\b/gi, 'because'],
    [/\butili[sz]e(s|d)?\b/gi, (m, s) => `use${s || ''}`],
    [/\butili[sz]ing\b/gi, 'using'],
    [/\bdelve(s|d)? into\b/gi, (m, s) => `${{ s: 'looks', d: 'looked' }[s] || 'look'} into`],
    [/\bdelving into\b/gi, 'looking into'],
    [/\bensure that\b/gi, 'make sure that'],
    [/\bensuring that\b/gi, 'making sure that'],
    [/\bnumerous\b/gi, 'many'],
    [/\bindividuals\b/gi, 'people'],
    [/(?<=^|[.!?] )however, /gi, 'but ', true],
    [/(?<=^|[.!?] )(?:therefore|consequently|as a result), /gi, 'so ', true],
    [/\b(is|are|was|were|do|does|did|has|have|had|should|would|could) not\b(?! only)/gi, "$1n't", true],
    [/\bcannot\b/gi, "can't", true],
    [/\bwill not\b(?! only)/gi, "won't", true],
    [/(?<!\b(?:as|what|how|where|who|than|if|whatever) )\b(it|there|that) is (?=\p{Ll}{2,})/giu, "$1's ", true],
    [/(?<!\b(?:as|what|how|where|who|than|whoever) )\b(they|we|you) are (?=\p{Ll}{2,})/giu, "$1're ", true],
  ],
  id: [
    [/\b(?:penting untuk (?:diingat|dicatat|diketahui)|perlu (?:diingat|dicatat|diketahui)|tidak (?:dapat|bisa) dipungkiri|tak (?:dapat|bisa) dipungkiri|dapat disimpulkan) bahwa /gi, ''],
    [/(?<=^|[.!?] )(?:selain itu|lebih lanjut|lebih jauh lagi|di samping itu|kesimpulannya|sebagai kesimpulan|sebagai penutup|pada akhirnya), /gi, ''],
    [/(?<=^|[.!?] )(?:di era (?:digital|modern|globalisasi)(?: yang [^,.]{3,40})?(?: saat)?(?: ini)?|seiring (?:dengan )?perkembangan (?:zaman|teknologi)(?: yang [^,.]{3,40})?), /gi, 'sekarang '],
    [/\b(?:tidak|bukan) hanya ([^,.;!?]{3,80}?),? (?:tetapi|tapi|namun|melainkan) juga /gi, '$1 dan juga '],
    [/\b(?:memiliki|memegang|memainkan|mempunyai) (?:peran|peranan) (?:yang )?(?:sangat )?(?:penting|krusial|vital|strategis) dalam /gi, 'berperan besar dalam '],
    [/(?<=^|[.!?] )(?:oleh (?:karena|sebab) itu|dengan demikian|karena itu), /gi, 'maka '],
    [/\bdalam rangka\b/gi, 'untuk'],
    [/\bguna (?=me|mem|men|meng|ber)/gi, 'untuk '],
    [/\bsering ?kali\b/gi, 'sering'],
    [/\bkrusial\b/gi, 'penting'],
    [/\b(?:berbagai|beragam) macam\b/gi, 'banyak'],
    [/\bagar supaya\b/gi, 'supaya'],
    [/\bsangatlah\b/gi, 'sangat'],
    [/\bsemakin\b/gi, 'makin'],
    [/(?<=^|[.!?] )(?:namun demikian|meskipun demikian|akan tetapi|namun), /gi, 'tapi ', true],
    [/, namun /gi, ', tapi ', true],
    [/\btetapi\b/gi, 'tapi', true],
    [/\bdapat (?=(?:me|di|ber|ter)\p{Ll}{3,})/giu, 'bisa ', true],
    [/\bbagi (?!hasil\b|rata\b|waris\b)/gi, 'untuk ', true],
    [/\bapabila\b/gi, 'kalau', true],
    [/\bsulit\b/gi, 'susah', true],
  ],
};

const OPEN = '\uE000';
const CLOSE = '\uE001';
// Never edited: quotes, links, emails, code, bracketed citations, "(Name, 2020)".
const PROTECT = /"[^"\n]{1,600}"|“[^“”\n]{1,600}”|`[^`\n]+`|https?:\/\/\S+|[^\s@]{1,64}@[^\s@]{1,255}\.\S+|\[\d[\d,\s-]*\]|\([^()\n]*\b(?:19|20)\d{2}[a-z]?\b[^()\n]*\)/g;

// Zero-width, bidi, soft-hyphen and private-use characters. Emoji joiners are kept.
const HIDDEN = /[\u00AD\u200B\u2060\u202A-\u202E\u2066-\u2069\uFEFF\uE000-\uF8FF]|(?<!\p{Extended_Pictographic}\uFE0F?)[\u200C\u200D]/gu;

const SAFE_LOWER = {
  en: /^(?:the|this|these|those|it|they|we|you|there|a|an|he|she|its|their|our|your|some|many|most|people|students|in|on|at|for|with)\b/i,
  id: /^(?:ini|itu|hal|ada|mereka|kita|para|banyak|sebagian|pada|di|dengan|dari|untuk|orang|siswa|mahasiswa|masyarakat|setiap|selain|cara|kegiatan)\b/i,
};
const SPLIT_AT = {
  en: [[/, but (?=(?:the|this|these|it|they|we|you|there|a|an|many|most|some)\b)/i, '. But '], [/, so (?=(?:the|this|these|it|they|we|you|there|many|most|some)\b)/i, '. So '], [/, and (?=(?:this|these|it|they|we|you|there)\b)/i, '. And ']],
  id: [[/, (?:tetapi|tapi) (?=(?:para|siswa|mahasiswa|masyarakat|kita|mereka|orang|warga|pemerintah|guru|banyak|hal ini|ini)\b)/i, '. Tetapi '], [/, sehingga (?=(?:para|siswa|mahasiswa|masyarakat|kita|mereka|orang|warga|pemerintah|guru|banyak|hal ini|ini)\b)/i, '. Jadi '], [/, sedangkan (?=(?:para|siswa|mahasiswa|masyarakat|kita|mereka|orang|warga|pemerintah|guru|banyak|hal ini|ini)\b)/i, '. Sedangkan ']],
};

function varyRhythm(paragraph, lang) {
  let s = splitSentences(paragraph);
  const v = (arr) => variationOf(arr.map(wordCount)) ?? 0;
  if (s.length < 3 || v(s) >= 0.45) return paragraph;
  const options = [];
  s.forEach((cur, i) => {
    const next = s[i + 1];
    if (next && /[^.]\.$/.test(cur) && wordCount(cur) < 18 && wordCount(next) < 18 && SAFE_LOWER[lang].test(next)) {
      options.push([...s.slice(0, i), `${cur.slice(0, -1)}${lang === 'id' ? ' dan ' : ', and '}${lower(next)}`, ...s.slice(i + 2)]);
    }
    for (const [re, to] of SPLIT_AT[lang]) {
      if (!re.test(cur)) continue;
      const parts = splitSentences(cur.replace(re, to));
      if (parts.length === 2 && parts.every((p) => wordCount(p) >= 4)) options.push([...s.slice(0, i), ...parts, ...s.slice(i + 1)]);
      break;
    }
  });
  const best = options.sort((a, b) => v(b) - v(a))[0];
  return best && v(best) > v(s) ? best.join(' ') : paragraph;
}

export function clean(input, { lang, casual = false, freeze = [] } = {}) {
  let text = String(input).normalize('NFC').replace(HIDDEN, '').replace(/[\u00A0\u202F]/g, ' ').replace(/\r\n?/g, '\n');
  const l = lang || detectLang(text);
  const kept = [];
  const protect = (m) => `${OPEN}${kept.push(m) - 1}${CLOSE}`;
  text = text.replace(PROTECT, protect);
  if (freeze.length) text = text.replace(wordsRe(freeze), protect);
  const lines = text.split('\n').map((line) => {
    if (!line.trim()) return line;
    let t = line.replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/’/g, "'");
    t = t.replace(/\s*—\s*|(?<=\D)\s+–\s+(?=\D)/g, ', ').replace(/, ([,.;:!?])/g, '$1');
    if (count(t, /;/g) && !/;[^.;]*;/.test(t)) t = t.replace(/; (?!and\b|or\b|but\b|dan\b|atau\b)(\p{L})/giu, (_, c) => `. ${c.toUpperCase()}`);
    for (const [re, to, casualOnly] of RULES[l]) {
      if (casualOnly && !casual) continue;
      t = t.replace(re, (m, ...a) => {
        const offset = a.find((x) => typeof x === 'number');
        const starts = offset === 0 || /[.!?]["'”’)]*\s$/.test(t.slice(0, offset));
        const r = typeof to === 'function' ? to(m, ...a) : to.replace(/\$1/g, () => a[0]);
        if (r === '') return starts ? '\uE002' : '';
        return starts || /^\p{Lu}/u.test(m) ? upper(r) : r;
      });
      t = t.replace(/\uE002(["'“(]*)(\p{L})/gu, (_, q, c) => q + c.toUpperCase()).replace(/\uE002/g, '');
    }
    if (/^\s*(?:#|[-*•]\s|\d+[.)]\s|\|)/.test(t) || wordCount(t) < 25) return t;
    return varyRhythm(t, l);
  });
  // A frozen word is never inside an earlier placeholder, so one pass restores everything.
  return lines.join('\n').replace(new RegExp(`${OPEN}(\\d+)${CLOSE}`, 'g'), (_, i) => kept[+i]);
}

// ---------- terminal use ----------
if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url.endsWith('/engine.mjs')) {
  const { pathToFileURL } = await import('node:url');
  const { realpathSync, readFileSync } = await import('node:fs');
  if (import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
    const args = process.argv.slice(2);
    const li = args.indexOf('--lang');
    const lang = li >= 0 ? args.splice(li, 2)[1] : undefined;
    const file = args.find((a) => !a.startsWith('--'));
    if (lang && !HABITS[lang]) { console.error('--lang must be id or en'); process.exit(1); }
    const text = readFileSync(file || 0, 'utf8');
    if (args.includes('--clean')) console.log(clean(text, { lang, casual: args.includes('--casual') }));
    else {
      const { text: _t, hits, ...rest } = analyze(text, lang);
      console.log(JSON.stringify({ ...rest, hits: hits.map((h) => `${h.type}: ${h.text}`) }, null, 2));
    }
  }
}
