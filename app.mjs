import { analyze, clean, detectLang, missingTerms, secondPassRequest, splitSentences, MIN_WORDS } from './skills/luwes/scripts/engine.mjs';
import { readFile } from './files.mjs';
import { EN as EN_WEB, APP, MSG, SAMPLE, PROOF } from './i18n.mjs';

// Present only inside the Mac app: runs the Claude Code that is installed there.
const claudeCode = window.webkit?.messageHandlers?.claudeCode;

const $ = (id) => document.getElementById(id);
const draft = $('draft');
const result = $('result');
const statusEl = $('status');
const ID = { ...Object.fromEntries([...document.querySelectorAll('[data-i18n]')].map((e) => [e.dataset.i18n, e.textContent])), ...(claudeCode && APP.id) };
const EN = { ...EN_WEB, ...(claudeCode && APP.en) };
const PH = { ...Object.fromEntries([...document.querySelectorAll('[data-i18n-ph]')].map((e) => [e.dataset.i18nPh, e.placeholder])), ...(claudeCode && APP.id) };
const TITLE = document.title;

const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* private mode: work without saving */ } },
};

const savedUi = () => { try { return localStorage.getItem('ui'); } catch { return null; } };
let ui = savedUi() || ((navigator.language || 'id').toLowerCase().startsWith('id') ? 'id' : 'en');
const msg = (key, ...args) => { const m = (claudeCode && APP[ui][key]) || MSG[ui][key]; return typeof m === 'function' ? m(...args) : m; };
const say = (text, isError = false) => { statusEl.textContent = text; statusEl.classList.toggle('error', isError); };
const fileSay = (text, isError = false) => { $('fileNote').textContent = text; $('fileNote').classList.toggle('error', isError); };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const fmt = (n, d = 0) => n.toLocaleString(ui === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

function setUi(next) {
  ui = next;
  try { localStorage.setItem('ui', ui); } catch { /* private mode: ask again next time */ }
  document.documentElement.lang = ui;
  document.title = ui === 'id' ? TITLE : EN.title;
  for (const e of document.querySelectorAll('[data-i18n]')) e.textContent = (ui === 'id' ? ID : EN)[e.dataset.i18n];
  for (const e of document.querySelectorAll('[data-i18n-ph]')) e.placeholder = (ui === 'id' ? PH : EN)[e.dataset.i18nPh];
  for (const b of document.querySelectorAll('[data-ui]')) b.setAttribute('aria-pressed', String(b.dataset.ui === ui));
  $('proofBody').replaceChildren(...PROOF.map((r) => el('tr', {}, el('th', { scope: 'row', textContent: r[ui] }), ...r.flagged.map((n) => el('td', { textContent: msg('of', n, 18) })))));
  say('');
  fileSay('');
  render();
}

// ---------- analysis view ----------
const SVG = 'http://www.w3.org/2000/svg';
function rhythm(box, text) {
  const lens = text.split(/\n+/).flatMap(splitSentences).map((s) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length).filter(Boolean).slice(0, 80);
  if (!lens.length) { box.replaceChildren(); return; }
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${Math.max(lens.length, 14) * 12} 48`);
  svg.setAttribute('preserveAspectRatio', 'xMinYMax meet');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', msg('rhythm', lens.join(', ')));
  lens.forEach((n, i) => {
    const h = Math.max(4, Math.min(48, n * 1.2));
    const r = document.createElementNS(SVG, 'rect');
    for (const [k, v] of Object.entries({ x: i * 12, y: 48 - h, width: 8, height: h, rx: 3 })) r.setAttribute(k, v);
    svg.append(r);
  });
  box.replaceChildren(svg, el('figcaption', { textContent: msg('rhythmCap') }));
}

const ROWS = [
  ['score', 0, () => msg('low'), () => msg('high')],
  ['variation', 2, () => fmt(0.5, 1), () => fmt(0.27, 2)],
  ['lists', 0, () => '6', (l) => (l === 'en' ? '19' : '16')],
  ['commas', 0, (l) => (l === 'en' ? '45' : '49'), (l) => (l === 'en' ? '70' : '73')],
  ['asides', 0, () => '6', () => '0'],
  ['aiWords', 0, (l) => (l === 'en' ? '0' : '18'), (l) => (l === 'en' ? '19' : '53')],
];

const frozenTerms = () => [...new Set($('freeze').value.split(/[,;\n]/).map((t) => t.trim()).filter(Boolean))].slice(0, 40);

const numbersIn = (t) => new Set((t.match(/\d+(?:[.,]\d+)*/g) || []));

function describe(r) {
  if (!r) return '';
  if (r.score === null) return msg('short', r.words, MIN_WORDS);
  return msg('info', r.words, r.sentences, r.score);
}

function render() {
  const lang = $('textLang').value || undefined;
  const a = draft.value.trim() ? analyze(draft.value, lang) : null;
  const b = result.value.trim() ? analyze(result.value, lang || a?.lang) : null;
  for (const [box, info, area, r] of [['draftRhythm', 'draftInfo', draft, a], ['resultRhythm', 'resultInfo', result, b]]) {
    rhythm($(box), r ? area.value : '');
    $(info).textContent = describe(r);
  }
  const show = a || b;
  $('findings').hidden = !show;
  if (!show) return;
  const cell = (r, k, d) => { const v = r && (k === 'score' ? r.score : r.metrics[k]); return v === null || v === undefined ? '-' : fmt(v, d); };
  $('metrics').replaceChildren(...ROWS.map(([k, d, human, ai]) => el('tr', {},
    el('th', { scope: 'row', textContent: msg(`m_${k}`) }),
    ...[cell(a, k, d), cell(b, k, d), human(show.lang), ai(show.lang)].map((t) => el('td', { textContent: t })))));

  const missing = a && b ? [...numbersIn(draft.value)].filter((n) => !numbersIn(result.value).has(n)) : [];
  const added = a && b ? [...numbersIn(result.value)].filter((n) => !numbersIn(draft.value).has(n)) : [];
  $('numbers').hidden = !(missing.length || added.length);
  $('numbers').textContent = [missing.length && msg('missing', missing.slice(0, 12).join('; ')), added.length && msg('added', added.slice(0, 12).join('; '))].filter(Boolean).join(' ');

  const lost = a && b ? missingTerms(frozenTerms(), draft.value, result.value) : [];
  $('frozen').hidden = !lost.length;
  $('frozen').textContent = lost.length ? msg('frozenLost', lost.join('; ')) : '';

  const m = b || a;
  $('markedTitle').textContent = msg(b ? 'markedResult' : 'markedDraft', m.hits.length);
  const out = [];
  let pos = 0;
  for (const h of m.hits) {
    out.push(m.text.slice(pos, h.start), el('mark', { className: h.type, textContent: h.text }));
    pos = h.end;
  }
  $('marked').replaceChildren(...out, m.text.slice(pos));
}

let timer;
const onInput = () => {
  store.set('draft', draft.value);
  store.set('result', result.value);
  clearTimeout(timer);
  timer = setTimeout(render, 200);
};
draft.addEventListener('input', () => { dropFile(); onInput(); });
result.addEventListener('input', onInput);
$('textLang').addEventListener('change', render);
$('freeze').addEventListener('input', onInput);
const setText = (area, value) => { area.value = value; onInput(); clearTimeout(timer); render(); };

// ---------- the rules, shared with the Claude skill ----------
let rulesCache;
async function rules() {
  if (!rulesCache) {
    const r = await fetch('skills/luwes/SKILL.md');
    if (!r.ok) throw new Error('rules');
    rulesCache = (await r.text()).replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^- \*\*A file:.*\n/m, '').trim();
  }
  const l = textLang();
  const register = $('register').value === 'casual' ? 'casual' : 'formal';
  const job = $('origin').value === 'own' ? "the writer's own draft, so do the light edit only," : 'an AI draft';
  const frozen = frozenTerms();
  const keep = frozen.length ? ` Frozen words, keep them exactly as written: ${frozen.map((t) => JSON.stringify(t)).join(', ')}.` : '';
  return `${rulesCache}\n\nThis time: the text is ${job} in ${l === 'id' ? 'Indonesian' : 'English'}. Write in a ${register} register.${keep}`;
}

const request = () => `${$('origin').value === 'own' ? 'Edit' : 'Rewrite'} this text:\n\n${draft.value.trim()}`;

const textLang = () => $('textLang').value || detectLang(draft.value);
const secondRequest = (rewrite) => secondPassRequest(draft.value, rewrite, textLang());

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* blocked: fall through */ }
  const t = el('textarea', { value: text, className: 'offscreen' });
  document.body.append(t);
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  t.remove();
  return ok;
}

function needDraft() {
  if (draft.value.trim()) return false;
  say(msg('empty'), true);
  draft.focus();
  return true;
}

async function copyPrompt(body) {
  try {
    say(msg((await copyText(`${await rules()}\n\n${body}`)) ? 'promptCopied' : 'copyFail'));
  } catch { say(msg('rulesFail'), true); }
}
$('copyPrompt').addEventListener('click', () => { if (!needDraft()) copyPrompt(request()); });
$('copySecond').addEventListener('click', () => {
  if (needDraft()) return;
  if (!result.value.trim()) { say(msg('needFirst'), true); return; }
  copyPrompt(secondRequest(result.value));
});
$('copy').addEventListener('click', async () => {
  if (!result.value.trim()) return say(msg('noResult'), true);
  return say(msg((await copyText(result.value)) ? 'copied' : 'copyFail'));
});
$('tidy').addEventListener('click', () => {
  if (needDraft()) return;
  setText(result, clean(draft.value, { lang: $('textLang').value || undefined, casual: $('register').value === 'casual', freeze: frozenTerms() }));
  say(msg(result.value === draft.value ? 'nothing' : 'tidied'));
});
$('sample').addEventListener('click', () => { dropFile(); setText(draft, SAMPLE[ui]); setText(result, ''); say(''); });
$('clear').addEventListener('click', () => { controller?.abort(); dropFile(); setText(draft, ''); setText(result, ''); say(''); draft.focus(); });

// ---------- files ----------
let fileJob = 0;
// Typing, clearing or picking another file makes a slow read out of date.
const dropFile = () => { fileJob++; fileSay(''); };
async function openFile(files) {
  if (!files.length) return;
  dropFile();
  if (files.length > 1) { fileSay(msg('oneFile'), true); return; }
  const mine = fileJob;
  const name = files[0].name.length > 60 ? `${files[0].name.slice(0, 40)}...${files[0].name.slice(-12)}` : files[0].name;
  fileSay(msg('reading', name));
  try {
    const { text, cut, pages } = await readFile(files[0], draft.maxLength);
    if (mine !== fileJob) return;
    controller?.abort();
    setText(draft, text);
    setText(result, '');
    say('');
    draft.scrollTop = 0;
    fileSay(cut ? msg('fileCut', name, fmt(draft.maxLength)) : msg('fileDone', name, pages), cut);
  } catch (e) {
    if (mine === fileJob) fileSay(msg(`f_${e.kind || 'broken'}`), true);
  }
}
$('pick').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (ev) => { const files = [...ev.target.files]; ev.target.value = ''; openFile(files); });
// Without this, a file that misses the box replaces the whole page.
const hasFile = (ev) => ev.dataTransfer?.types.includes('Files');
addEventListener('dragover', (ev) => { if (hasFile(ev)) { ev.preventDefault(); document.body.classList.add('dropping'); } });
addEventListener('dragleave', (ev) => { if (!ev.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', (ev) => {
  document.body.classList.remove('dropping');
  if (hasFile(ev)) { ev.preventDefault(); openFile([...ev.dataTransfer.files]); }
});

// ---------- own API key ----------
class ApiError extends Error { constructor(kind, detail) { super(kind); this.kind = kind; this.detail = detail; } }
async function call(url, headers, body, signal) {
  let r;
  try {
    r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...headers }, body: body && JSON.stringify(body), signal, referrerPolicy: 'no-referrer' });
  } catch (e) { throw e.name === 'AbortError' || e.name === 'TimeoutError' ? e : new ApiError('network'); }
  const data = await r.json().catch(() => null);
  if (r.ok && data) return data;
  const detail = String(data?.error?.message || r.status).slice(0, 200);
  if (r.status === 401 || r.status === 403 || /api key not valid/i.test(detail)) throw new ApiError('key');
  if (r.status === 429) throw new ApiError('limit');
  throw new ApiError('other', detail);
}

const PROVIDERS = {
  cli: {
    models: async () => ['sonnet', 'opus', 'haiku'],
    prefer: /sonnet/,
    async run(_key, model, rules, text, signal) {
      signal.throwIfAborted();
      const id = `${Date.now()}-${Math.random()}`;
      const stop = () => claudeCode.postMessage({ id, cancel: 'yes' });
      signal.addEventListener('abort', stop, { once: true });
      try {
        const out = await claudeCode.postMessage({ id, model, rules, text });
        signal.throwIfAborted();
        if (out.error) throw new ApiError(out.error, out.detail);
        return out;
      } finally { signal.removeEventListener('abort', stop); }
    },
  },
  claude: {
    headers: (key) => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }),
    async models(key, signal) {
      const d = await call('https://api.anthropic.com/v1/models?limit=100', this.headers(key), null, signal);
      return (d.data || []).map((m) => m.id);
    },
    prefer: /sonnet/,
    async run(key, model, system, text, signal) {
      const d = await call('https://api.anthropic.com/v1/messages', this.headers(key), { model, max_tokens: 16000, system, messages: [{ role: 'user', content: text }] }, signal);
      return { text: (d.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(''), cut: d.stop_reason === 'max_tokens' };
    },
  },
  gemini: {
    headers: (key) => ({ 'x-goog-api-key': key }),
    async models(key, signal) {
      const d = await call('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', this.headers(key), null, signal);
      return (d.models || []).filter((m) => m.supportedGenerationMethods?.includes('generateContent') && /gemini/.test(m.name) && !/image|tts|audio|live|embed|robotics|computer/.test(m.name)).map((m) => m.name.replace(/^models\//, ''));
    },
    prefer: /flash(?!.*lite)/,
    async run(key, model, system, text, signal) {
      const d = await call(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, this.headers(key), { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text }] }] }, signal);
      const c = d.candidates?.[0];
      return { text: (c?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join(''), cut: c?.finishReason === 'MAX_TOKENS' };
    },
  },
};

let controller = null;
let loadedFor = '';
const forgetModels = () => { loadedFor = ''; $('model').replaceChildren(); $('modelWrap').hidden = true; };
const needsKey = () => $('provider').value !== 'cli';
async function loadModels(key, signal) {
  const id = `${$('provider').value}:${key}`;
  if (loadedFor === id) return;
  const p = PROVIDERS[$('provider').value];
  const models = await p.models(key, signal);
  if (!models.length) throw new ApiError('noModels');
  $('model').replaceChildren(...models.map((m) => el('option', { value: m, textContent: m })));
  $('model').value = models.find((m) => p.prefer.test(m)) || models[0];
  $('modelWrap').hidden = false;
  loadedFor = id;
}
function pickProvider() {
  $('key').value = '';
  forgetModels();
  $('keyWrap').hidden = !needsKey();
  if (!needsKey()) loadModels('');
}
$('provider').addEventListener('change', pickProvider);
$('key').addEventListener('input', forgetModels);

$('apiForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (controller || needDraft()) return;
  const key = $('key').value.trim();
  if (needsKey() && (!key || /[^\x21-\x7E]/.test(key))) { say(msg(key ? 'badKey' : 'needKey'), true); $('key').focus(); return; }
  const p = PROVIDERS[$('provider').value];
  const mine = new AbortController();
  controller = mine;
  let timedOut = false;
  // A 5,000-word essay through Claude Code can need more than five minutes.
  const minutes = needsKey() ? 5 : 10;
  const wait = () => setTimeout(() => { timedOut = true; mine.abort(); }, minutes * 60000);
  let limit = wait();
  $('runApi').disabled = true;
  $('cancelApi').hidden = false;
  $('busy').hidden = false;
  say(msg('working'));
  try {
    await loadModels(key, mine.signal);
    const out = await p.run(key, $('model').value, await rules(), request(), mine.signal);
    if (mine.signal.aborted) throw new DOMException('', 'AbortError');
    if (!out.text.trim()) throw new ApiError('blank');
    setText(result, out.text.trim());
    if (out.cut || $('origin').value === 'own') { say(msg(out.cut ? 'cut' : 'done'), out.cut); return; }
    say(msg('working2'));
    clearTimeout(limit);
    limit = wait();
    const second = await p.run(key, $('model').value, await rules(), secondRequest(out.text), mine.signal).catch((e) => { if (e.name === 'AbortError') throw e; return null; });
    if (mine.signal.aborted) throw new DOMException('', 'AbortError');
    if (second?.text.trim() && !second.cut) { setText(result, second.text.trim()); say(msg('done')); }
    else say(msg('onlyFirst'), true);
  } catch (e) {
    if (e.name === 'AbortError') say(msg(timedOut ? 'timeout' : 'cancelled', minutes), timedOut);
    else if (e.message === 'rules') say(msg('rulesFail'), true);
    else say(msg(`e_${e.kind || 'other'}`, e.detail || ''), true);
  } finally {
    clearTimeout(limit);
    controller = null;
    $('runApi').disabled = false;
    $('cancelApi').hidden = true;
    $('busy').hidden = true;
  }
});
$('cancelApi').addEventListener('click', () => controller?.abort());

if (claudeCode) {
  document.documentElement.classList.add('app');
  $('provider').prepend(el('option', { value: 'cli', textContent: 'Claude Code' }));
  $('provider').value = 'cli';
  pickProvider();
  // One click next to the result, instead of a form further down.
  $('apiForm').parentElement.prepend($('apiForm'));
  $('runApi').setAttribute('form', 'apiForm');
  $('runApi').classList.add('primary');
  $('copyPrompt').classList.remove('primary');
  $('copy').before($('runApi'), $('cancelApi'));
}

for (const b of document.querySelectorAll('[data-ui]')) b.addEventListener('click', () => setUi(b.dataset.ui));
draft.value = store.get('draft') || '';
result.value = store.get('result') || '';
setUi(ui);
