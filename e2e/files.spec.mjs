import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const path = (name) => new URL(`files/${name}`, import.meta.url).pathname;
const note = (p) => p.locator('#fileNote');
const draft = (p) => p.locator('#draft');
const txt = (name, body) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(body) });

test.beforeEach(async ({ page }) => {
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.problems.push(m.text()); });
  await page.goto('./');
});
test.afterEach(async ({ page }) => { expect(page.problems).toEqual([]); });

for (const name of ['essay.pdf', 'essay.docx', 'essay.odt']) {
  test(`${name}: button, whole text, score, prompt; nothing leaves the site`, async ({ page, baseURL }) => {
    const away = [];
    page.on('request', (r) => { if (r.method() !== 'GET' || !r.url().startsWith(baseURL)) away.push(r.url()); });
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Unggah PDF/Word' }).click();
    await (await chooser).setFiles(path(name));
    await expect(note(page)).toContainText(`${name} sudah masuk`);
    const text = await draft(page).inputValue();
    expect(text.startsWith('Dampak Literasi Digital terhadap Anak-anak di Surabaya\n\nBudi Contoh')).toBe(true);
    expect(text).toContain('mencatat bagian yang berbeda. Kegiatan nomor 3 ini murah');
    expect(text.match(/Kegiatan nomor \d ini/g)).toHaveLength(8);
    expect(text).toContain('64,2% siswa');
    expect(text).not.toContain('Makalah Contoh');
    expect(text.trim().endsWith('https://example.com/survei')).toBe(true);
    await expect(page.locator('#draftInfo')).toContainText('dari 100');
    await page.locator('#copyPrompt').click();
    await expect(page.locator('#status')).toContainText('Prompt disalin');
    expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '')).toContain(text);
    expect(away).toEqual([]);
  });
}

test('Word leftovers: tracked changes, field codes, text boxes, tables, HTML as text', async ({ page }) => {
  await page.setInputFiles('#file', path('rich.docx'));
  await expect(draft(page)).toHaveValue('Awal ditambah  akhir.\n\n(Budi, 2024)\n\nBadan utama.\n\nKotak teks\n\nSel A\n\nSel B\n\n<img src=x onerror=alert(1)> 🙂');
  expect(await page.locator('main img').count()).toBe(0);
});

test('files that cannot be read say why and keep the draft', async ({ page }) => {
  await draft(page).fill('Naskah lama saya.');
  const cases = [
    [path('locked.pdf'), 'dikunci kata sandi'], [path('scan.pdf'), 'tidak berisi teks, kemungkinan hasil pindai'],
    [txt('fake.pdf', '%PDF-1.7 bukan'), 'rusak'], [txt('kosong.txt', ' \n'), 'tidak berisi teks'],
    [{ name: 'cut.docx', mimeType: '', buffer: readFileSync(path('essay.docx')).subarray(0, 2000) }, 'rusak'],
    [{ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a0000000d', 'hex') }, 'belum bisa dibaca'],
    [{ name: 'lama.doc', mimeType: '', buffer: Buffer.from('d0cf11e0a1b11ae1', 'hex') }, 'format lama'],
    [{ name: 'besar.txt', mimeType: 'text/plain', buffer: Buffer.alloc(21 * 1024 * 1024, 97) }, 'terlalu besar'],
  ];
  for (const [file, message] of cases) {
    await page.setInputFiles('#file', file);
    await expect(note(page)).toContainText(message);
    await expect(note(page)).toHaveClass(/error/);
    await expect(draft(page)).toHaveValue('Naskah lama saya.');
  }
  await page.setInputFiles('#file', path('essay.docx'));
  await expect(note(page)).not.toHaveClass(/error/);
});

test('PDF reader fails to load: clear message', async ({ page }) => {
  await page.route('**/pdf.min.mjs', (r) => r.abort());
  await page.setInputFiles('#file', path('essay.pdf'));
  await expect(note(page)).toContainText('Pembaca PDF gagal dimuat');
});

test('too long a file is cut and says so', async ({ page }) => {
  await page.setInputFiles('#file', txt('skripsi.txt', 'Ini satu paragraf pendek untuk diuji.\n\n'.repeat(2000)));
  await expect(note(page)).toContainText('terlalu panjang');
  await expect(note(page)).toContainText('40.000');
  expect((await draft(page).inputValue()).length).toBeLessThanOrEqual(40000);
});

test('same file twice, then clear, then typing hides the note', async ({ page }) => {
  await page.locator('#result').fill('Hasil lama.');
  for (let i = 0; i < 2; i++) {
    await page.setInputFiles('#file', path('essay.docx'));
    await expect(draft(page)).toHaveValue(/Dampak Literasi/);
    await expect(page.locator('#result')).toHaveValue('');
    await page.locator('#clear').click();
    await expect(draft(page)).toHaveValue('');
    await expect(note(page)).toHaveText('');
  }
  await page.setInputFiles('#file', path('essay.docx'));
  await expect(note(page)).toContainText('sudah masuk');
  await draft(page).pressSequentially('x');
  await expect(note(page)).toHaveText('');
});

test('clearing during a slow PDF load wins', async ({ page }) => {
  await page.route('**/pdf.min.mjs', async (r) => { await new Promise((f) => setTimeout(f, 700)); await r.continue(); });
  await page.setInputFiles('#file', path('essay.pdf'));
  await expect(note(page)).toContainText('Membaca essay.pdf');
  await page.locator('#clear').click();
  await page.waitForTimeout(1500);
  await expect(draft(page)).toHaveValue('');
  await expect(note(page)).toHaveText('');
});

test('drop anywhere on the page; several files are refused; long file names fit', async ({ page }) => {
  const drop = (names) => page.evaluate((list) => {
    const data = new DataTransfer();
    for (const n of list) data.items.add(new File([`Isi ${n.slice(0, 5)}`], n, { type: 'text/plain' }));
    const fire = (type) => { const e = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }); document.querySelector('footer').dispatchEvent(e); return e.defaultPrevented; };
    return fire('dragover') && fire('drop');
  }, names);
  expect(await drop(['a.txt', 'b.txt'])).toBe(true);
  await expect(note(page)).toContainText('Satu berkas saja');
  await drop([`${'panjang'.repeat(30)}<b>.txt`]);
  await expect(draft(page)).toHaveValue('Isi panja');
  await expect(page.locator('body')).not.toHaveClass(/dropping/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('keyboard opens the file picker', async ({ page }) => {
  const chooser = page.waitForEvent('filechooser');
  await page.locator('#pick').focus();
  await page.keyboard.press('Enter');
  await chooser;
});
