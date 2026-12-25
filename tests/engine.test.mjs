import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, clean, detectLang, missingTerms, splitSentences } from '../skills/luwes/scripts/engine.mjs';
import { APP, SAMPLE, EN, MSG } from '../i18n.mjs';
import { readFileSync } from 'node:fs';

test('detects language', () => {
  assert.equal(detectLang('Saya tidak akan pergi ke sana karena hujan.'), 'id');
  assert.equal(detectLang('I will not go there because of the rain.'), 'en');
});

test('splits sentences without breaking abbreviations or decimals', () => {
  assert.deepEqual(splitSentences('Dr. Budi datang. Harganya Rp1.500,50 per kg. Benar?'), ['Dr. Budi datang.', 'Harganya Rp1.500,50 per kg.', 'Benar?']);
  assert.deepEqual(splitSentences('He said no. Then he left.'), ['He said no.', 'Then he left.']);
});

test('AI samples score high, short text gets no score', () => {
  for (const l of ['id', 'en']) assert.ok(analyze(SAMPLE[l], l).score > 60, l);
  assert.equal(analyze('Terlalu pendek.').score, null);
  assert.equal(analyze('').words, 0);
});

test('hits point at the right text', () => {
  const a = analyze(SAMPLE.id);
  for (const h of a.hits) assert.equal(a.text.slice(h.start, h.end), h.text);
});

test('tells lists from other comma sentences', () => {
  const lists = (t) => analyze(t, 'en').hits.filter((h) => h.type === 'list').length;
  assert.equal(lists('AI is in classrooms, whether educators invite it or not.'), 0);
  assert.equal(lists('It builds reading, writing, and thinking.'), 1);
  assert.equal(lists('It builds reading, writing and thinking.'), 1);
});

const en = (s, casual = false) => clean(s, { lang: 'en', casual });
const id = (s, casual = false) => clean(s, { lang: 'id', casual });

test('English fixes', () => {
  assert.equal(en('It is important to note that costs rose. Additionally, sales fell.'), 'Costs rose. Sales fell.');
  assert.equal(en('It plays a crucial role in trade.'), 'It is a big part of trade.');
  assert.equal(en('They play a vital role in trade.'), 'They are a big part of trade.');
  assert.equal(en('This is a pivotal step in order to win.'), 'This is an important step to win.');
  assert.equal(en('He tried — and failed — twice.'), 'He tried, and failed, twice.');
  assert.equal(en('Not only students but also teachers came.'), 'Students and also teachers came.');
  assert.equal(en('We do not know. It is late.', true), "We don't know. It's late.");
  assert.equal(en('We do not know. It is late.'), 'We do not know. It is late.');
  assert.equal(en('That is what it is.', true), "That's what it is.");
  assert.equal(en('Prices rose 1997–1998.'), 'Prices rose 1997–1998.');
});

test('Indonesian fixes', () => {
  assert.equal(id('Selain itu, harga naik. Oleh karena itu, warga protes.'), 'Harga naik. Maka warga protes.');
  assert.equal(id('AI tidak hanya membantu siswa, tetapi juga guru.'), 'AI membantu siswa dan juga guru.');
  assert.equal(id('Perlu diketahui bahwa air penting.'), 'Air penting.');
  assert.equal(id('Dia dapat uang dan dapat membantu.', true), 'Dia dapat uang dan bisa membantu.');
  assert.equal(id('Namun, dia pulang.', true), 'Tapi dia pulang.');
  assert.equal(id('Namun, dia pulang.'), 'Namun, dia pulang.');
});

test('never touches quotes, links, citations or code', () => {
  const s = 'Kata dia, "Selain itu, ini krusial — sekali." Lihat https://a.id/krusial-x dan (Oleh karena itu, 2020) serta `krusial`, surel krusial@contoh.id, “itu krusial sekali”.';
  assert.equal(id(s), s);
});

test('frozen words survive tidying, and lost ones are reported', () => {
  const src = 'Peran ini krusial. Selain itu, tetapi juga (a+b) krusialnya.';
  assert.equal(clean(src, { lang: 'id' }), 'Peran ini penting. Tetapi juga (a+b) krusialnya.');
  assert.equal(clean(src, { lang: 'id', freeze: ['krusial', '(a+b)', 'tidak ada'] }), 'Peran ini krusial. Tetapi juga (a+b) krusialnya.');
  assert.deepEqual(missingTerms(['UMKM', 'krusial', 'modal'], 'UMKM krusial', 'umkm penting'), ['krusial']);
});

test('removes hidden characters but keeps emoji and newlines', () => {
  assert.equal(en('a\u200Bb\u00ADc\uFEFF d\n\n👩‍💻 ok'), 'abc d\n\n👩‍💻 ok');
  assert.equal(en('\uE0007\uE001 x'), '7 x');
});

test('keeps every number and paragraph', () => {
  for (const l of ['id', 'en']) for (const casual of [false, true]) {
    const src = `${SAMPLE[l]}\n\nTotal 64,5 persen; 1.200 unit pada 2024.`;
    const out = clean(src, { lang: l, casual });
    assert.deepEqual(out.match(/\d+(?:[.,]\d+)*/g), src.match(/\d+(?:[.,]\d+)*/g));
    assert.equal(out.split('\n').length, src.split('\n').length);
  }
});

test('worst-case input stays fast', () => {
  // Each of these takes a few ms. A slow pattern takes seconds.
  for (const s of ['a'.repeat(40000), 'a, '.repeat(13000), 'not only '.repeat(4000), '"'.repeat(20000), '('.repeat(20000), '. '.repeat(20000), 'tidak hanya a '.repeat(2500), 'x\u201c'.repeat(15000)]) {
    const t = performance.now();
    analyze(s);
    clean(s);
    assert.ok(performance.now() - t < 1000, `${s.slice(0, 12)} took ${Math.round(performance.now() - t)} ms`);
  }
});

test('odd input does not crash', () => {
  for (const s of ['', ' ', '\n\n', '$1 $& $`', '...', '😀'.repeat(50), 'a'.repeat(20000), '# Judul\n- satu\n- dua', '<script>alert(1)</script>']) {
    assert.equal(typeof clean(s), 'string');
    analyze(s);
  }
  assert.equal(en('Pay $1 now — or $& later.'), 'Pay $1 now, or $& later.');
});

test('both interface languages have every string', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, k] of html.matchAll(/data-i18n(?:-ph)?="(\w+)"/g)) assert.ok(EN[k], `EN.${k}`);
  assert.deepEqual(Object.keys(MSG.id).sort(), Object.keys(MSG.en).sort());
  assert.deepEqual(Object.keys(APP.id).sort(), Object.keys(APP.en).sort());
});
