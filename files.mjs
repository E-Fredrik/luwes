// Turns a chosen file into plain text, all inside the browser. PDF needs pdf.js; Word and ODT are zipped XML the browser can read itself.
export const MAX_BYTES = 20 * 1024 * 1024;
const MAX_XML = 40 * 1024 * 1024;

export class FileError extends Error { constructor(kind) { super(kind); this.kind = kind; } }

export async function readFile(file, maxChars) {
  if (file.size > MAX_BYTES) throw new FileError('big');
  let bytes;
  try { bytes = new Uint8Array(await file.arrayBuffer()); } catch { throw new FileError('broken'); }
  const head = String.fromCharCode(...bytes.subarray(0, 1024));
  let out;
  if (head.includes('%PDF-')) out = await readPdf(bytes, maxChars);
  else if (head.startsWith('PK\x03\x04')) out = { text: await readZip(bytes) };
  else if (head.startsWith('\xD0\xCF\x11\xE0')) throw new FileError('oldWord');
  else out = { text: decodeText(bytes) };
  const text = out.text.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) throw new FileError(out.pages ? 'scan' : 'blank');
  return { ...cutAt(text, maxChars), pages: out.pages };
}

export function cutAt(text, max) {
  if (text.length <= max) return { text, cut: false };
  const part = text.slice(0, max);
  const end = Math.max(part.lastIndexOf('\n\n'), part.lastIndexOf('. ') + 1);
  return { text: part.slice(0, end > max / 2 ? end : max).trim(), cut: true };
}

export function decodeText(bytes) {
  let text;
  if (bytes[0] === 0xff && bytes[1] === 0xfe) text = new TextDecoder('utf-16le').decode(bytes);
  else if (bytes[0] === 0xfe && bytes[1] === 0xff) text = new TextDecoder('utf-16be').decode(bytes);
  else {
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1252').decode(bytes); }
  }
  // Pictures, RTF and other formats are not prose.
  if (/[\x00-\x08\x0e-\x1a\x1c-\x1f]/.test(text) || text.startsWith('{\\rtf')) throw new FileError('type');
  return text;
}

// ---------- Word (.docx) and OpenDocument (.odt) ----------
async function readZip(bytes) {
  const word = await unzip(bytes, 'word/document.xml');
  const xml = word || await unzip(bytes, 'content.xml');
  if (!xml) throw new FileError('type');
  const doc = new DOMParser().parseFromString(new TextDecoder().decode(xml), 'application/xml');
  if (doc.querySelector('parsererror')) throw new FileError('broken');
  return word ? docxText(doc) : odtText(doc);
}

async function unzip(bytes, name) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    let end = bytes.length - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    let at = view.getUint32(end + 16, true);
    for (let n = view.getUint16(end + 10, true); n > 0; n--) {
      const nameLength = view.getUint16(at + 28, true);
      if (new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength)) === name) {
        const local = view.getUint32(at + 42, true);
        const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        const data = bytes.subarray(start, start + view.getUint32(at + 20, true));
        return view.getUint16(at + 10, true) === 0 ? data : await inflate(data);
      }
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
  } catch (e) { throw e instanceof FileError ? e : new FileError('broken'); }
  return null;
}

async function inflate(data) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_XML) { reader.cancel(); throw new FileError('big'); }
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

const all = (node, name) => [...node.getElementsByTagNameNS('*', name)];

function docxText(doc) {
  const isWord = (n) => /wordprocessingml/.test(n.namespaceURI);
  const owner = (n) => { let p = n.parentNode; while (p && !(p.localName === 'p' && isWord(p))) p = p.parentNode; return p; };
  // moveFrom is the old place of moved text; Fallback repeats a text box for old Word versions.
  const dropped = (n) => { for (let p = n; p; p = p.parentNode) if (p.localName === 'moveFrom' || p.localName === 'Fallback') return true; return false; };
  const lines = new Map(all(doc, 'p').filter((p) => isWord(p) && !dropped(p)).map((p) => [p, '']));
  const pieces = { t: (n) => n.textContent, tab: () => ' ', br: () => '\n', noBreakHyphen: () => '-' };
  for (const n of doc.getElementsByTagNameNS('*', '*')) {
    const piece = pieces[n.localName];
    if (!piece || !isWord(n) || n.parentNode.localName !== 'r' || dropped(n)) continue;
    const p = owner(n);
    if (lines.has(p)) lines.set(p, lines.get(p) + piece(n));
  }
  return [...lines.values()].map((l) => l.trim()).filter(Boolean).join('\n\n');
}

function odtText(doc) {
  const read = (n) => [...n.childNodes].map((c) => {
    if (c.nodeType === 3) return c.data.replace(/\s+/g, ' ');
    if (c.localName === 's' || c.localName === 'tab') return ' ';
    if (c.localName === 'line-break') return '\n';
    return c.localName === 'note' || c.localName === 'annotation' ? '' : read(c);
  }).join('');
  const skipped = (n) => { for (let p = n.parentNode; p; p = p.parentNode) if (['p', 'h', 'note', 'annotation', 'tracked-changes'].includes(p.localName)) return true; return false; };
  return [...doc.getElementsByTagNameNS('*', '*')]
    .filter((n) => (n.localName === 'p' || n.localName === 'h') && /:text:/.test(n.namespaceURI) && !skipped(n))
    .map((n) => read(n).trim()).filter(Boolean).join('\n\n');
}

// ---------- PDF ----------
async function readPdf(bytes, maxChars) {
  let pdfjs;
  try { pdfjs = await import('./vendor/pdfjs/pdf.min.mjs'); } catch { throw new FileError('reader'); }
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  const task = pdfjs.getDocument({ data: bytes, verbosity: 0 });
  try {
    const pdf = await task.promise;
    const pages = [];
    let size = 0;
    for (let i = 1; i <= pdf.numPages && size < maxChars * 1.3; i++) {
      const page = await pdf.getPage(i);
      const lines = toLines((await page.getTextContent()).items);
      size += lines.reduce((n, l) => n + l.text.length, 0);
      pages.push(lines);
    }
    return { text: joinPages(pages), pages: pdf.numPages };
  } catch (e) {
    throw new FileError(e?.name === 'PasswordException' ? 'locked' : 'broken');
  } finally { task.destroy(); }
}

// A PDF stores positioned scraps of text, not paragraphs. First rebuild the lines.
export function toLines(items) {
  const lines = [];
  let line = null;
  for (const it of items) {
    if (!it.str || !it.transform) continue;
    const [, , c, d, x, y] = it.transform;
    const size = Math.hypot(c, d) || 1;
    const right = x + it.width;
    if (line && Math.abs(y - line.y) < Math.max(size, line.size) * 0.6 && x >= line.right - size * 2) {
      const gap = x - line.right > size * 0.15 && !/\s$/.test(line.text) && !/^\s/.test(it.str);
      line.text += (gap ? ' ' : '') + it.str;
      if (it.str.trim()) { line.right = Math.max(line.right, right); line.size = Math.max(line.size, size); }
    } else if (it.str.trim()) {
      line = { text: it.str, x, y, right, size };
      lines.push(line);
    }
  }
  return lines.map((l) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() }));
}

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] || 0;
const ENDS = /[.!?:;]["'”’)\]]*\d{0,3}$/;
const BULLET = /^(?:[•●▪◦‣*-]|\(?(?:\d{1,2}|[a-z])[.)])\s/;

// Then drop page numbers and repeated headers, and join lines back into paragraphs.
export function joinPages(pages) {
  // Headers sit in the top or bottom two lines and repeat at the same height, whatever order the file stores them in.
  const key = (l) => `${Math.round(l.y / 3)} ${l.text.replace(/\d+/g, '#')}`;
  const edges = pages.map((p) => { const byY = [...p].sort((m, n) => n.y - m.y); return new Set([...byY.slice(0, 2), ...byY.slice(-2)]); });
  const seen = new Map();
  for (const e of edges) for (const k of new Set([...e].map(key))) seen.set(k, (seen.get(k) || 0) + 1);
  const pageNumber = /^(?:(?:page|halaman|hal\.?)\s*)?[-–|]?\s*(?:\d{1,4}|[ivxl]{1,6})\s*[-–|]?(?:\s*(?:of|dari|\/)\s*\d{1,4})?$/i;
  const isNoise = (l) => pageNumber.test(l.text) || seen.get(key(l)) >= Math.max(2, pages.length * 0.4);
  const body = pages.map((p, i) => p.filter((l) => !(edges[i].has(l) && isNoise(l))));
  const flat = body.flat();
  const wrapped = flat.filter((l) => /\p{L}-$/u.test(l.text)).length;
  const hyphenated = wrapped > 1 && wrapped / flat.length > 0.04;

  let text = '';
  for (const lines of body) {
    const gap = median(lines.slice(1).map((l, i) => lines[i].y - l.y).filter((g) => g > 0));
    const left = median(lines.map((l) => l.x));
    const right = Math.max(0, ...lines.map((l) => l.right));
    lines.forEach((l, i) => {
      const prev = lines[i - 1] || null;
      if (!text) { text = l.text; return; }
      const indented = l.x > left + l.size * 0.8;
      let fresh;
      if (!prev) fresh = ENDS.test(text) && (indented || BULLET.test(l.text) || /^\p{Lu}/u.test(l.text));
      else {
        const drop = prev.y - l.y;
        const slack = (right - prev.right) / (right - left);
        fresh = drop > gap * 1.35 || Math.abs(prev.size - l.size) > l.size * 0.12
          || (indented && prev.x < l.x - l.size * 0.8 && ENDS.test(prev.text)) || slack > 0.4 || (slack > 0.12 && ENDS.test(prev.text)) || BULLET.test(l.text);
      }
      if (fresh) text += `\n\n${l.text}`;
      else if (/\p{L}-$/u.test(text) && /^\p{Ll}/u.test(l.text)) {
        const before = text.match(/(\p{L}+)-$/u)[1].toLowerCase();
        const after = l.text.match(/^\p{L}+/u)[0];
        // "anak-/anak" keeps its hyphen; "impor-/tant" loses it only in files that hyphenate line ends.
        const keep = !hyphenated || after.startsWith(before) || before.endsWith(after);
        text = (keep ? text : text.slice(0, -1)) + l.text;
      } else text += ` ${l.text}`;
    });
  }
  return text;
}
