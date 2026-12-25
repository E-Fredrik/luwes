import test from 'node:test';
import assert from 'node:assert/strict';
import { cutAt, decodeText, joinPages, toLines } from '../files.mjs';
import { MSG } from '../i18n.mjs';

const item = (str, x, y, width = str.length * 6, size = 12) => ({ str, width, transform: [size, 0, 0, size, x, y] });
const line = (text, y, right = 500, x = 50, size = 12) => ({ text, x, y, right, size });

test('scraps on one line join, with a space only where there is a gap', () => {
  const lines = toLines([item('Lite', 50, 700), item('rasi', 74, 700), item('digital', 102, 700), item('1', 145, 705, 4, 7), item('Baris dua', 50, 680)]);
  assert.deepEqual(lines.map((l) => l.text), ['Literasi digital1', 'Baris dua']);
});

test('wrapped lines join; headings, indents and short last lines start paragraphs', () => {
  const page = [line('Pendahuluan', 700, 120), line('Kalimat pertama yang panjang sekali', 680), line('lalu selesai di sini.', 660, 200), line('Paragraf baru yang juga panjang', 640), line('berakhir penuh di tepi kanan.', 620), line('Menjorok masuk ke dalam', 600, 500, 86), line('dan selesai.', 580, 130)];
  assert.equal(joinPages([page]), 'Pendahuluan\n\nKalimat pertama yang panjang sekali lalu selesai di sini.\n\nParagraf baru yang juga panjang berakhir penuh di tepi kanan.\n\nMenjorok masuk ke dalam dan selesai.');
});

test('page numbers and headers go, and a sentence continues over the page break', () => {
  const page = (n, a, b) => [line('Judul Makalah', 800, 150), line(a, 700), line(b, 680), line(`Halaman ${n}`, 30, 90)];
  assert.equal(joinPages([page(1, 'Awal kalimat', 'yang belum'), page(2, 'selesai di halaman', 'berikutnya')]), 'Awal kalimat yang belum selesai di halaman berikutnya');
});

test('a year alone inside the text is not a page number', () => {
  assert.match(joinPages([[line('Judul', 780, 90), line('Satu', 700), line('2024', 680), line('Dua', 660), line('tiga', 640)]]), /2024/);
});

test('line-end hyphens: Indonesian doubling stays, split words are joined', () => {
  const page = (...t) => [t.map((x, i) => line(x, 700 - i * 20))];
  assert.equal(joinPages(page('banyak anak-', 'anak yang datang')), 'banyak anak-anak yang datang');
  assert.equal(joinPages(page('it is impor-', 'tant to read care-', 'fully with anak-', 'anak')), 'it is important to read carefully with anak-anak');
});

test('long text is cut at a paragraph, never silently', () => {
  assert.deepEqual(cutAt('abc', 3), { text: 'abc', cut: false });
  assert.deepEqual(cutAt(`${'a'.repeat(60)}\n\n${'b'.repeat(60)}`, 100), { text: 'a'.repeat(60), cut: true });
  assert.equal(cutAt('x'.repeat(200), 100).text.length, 100);
});

test('text encodings, and files that are not text', () => {
  assert.equal(decodeText(new Uint8Array([0x43, 0x61, 0x66, 0xe9])), 'Café');
  assert.equal(decodeText(new Uint8Array([0xff, 0xfe, 0x48, 0, 0x69, 0])), 'Hi');
  assert.throws(() => decodeText(new Uint8Array([0x89, 0x50, 0, 1])), { kind: 'type' });
  assert.throws(() => decodeText(new TextEncoder().encode('{\\rtf1 hi}')), { kind: 'type' });
});

test('every file problem has a message in both languages', () => {
  for (const k of ['big', 'type', 'oldWord', 'locked', 'scan', 'blank', 'broken', 'reader']) for (const l of ['id', 'en']) assert.ok(MSG[l][`f_${k}`], `${l} ${k}`);
});
