import { test, expect } from '@playwright/test';
import { SAMPLE } from '../i18n.mjs';

const draft = (p) => p.locator('#draft');
const result = (p) => p.locator('#result');
const status = (p) => p.locator('#status');

test.beforeEach(async ({ page }) => {
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.problems.push(m.text()); });
  await page.goto('./');
});
test.afterEach(async ({ page }) => { expect(page.problems).toEqual([]); });

test('paste, tidy, compare, copy', async ({ page }) => {
  await draft(page).fill(SAMPLE.id);
  await expect(page.locator('#draftInfo')).toContainText('dari 100');
  await expect(page.locator('#marked mark').first()).toBeVisible();
  await page.getByRole('button', { name: 'Rapikan', exact: true }).click();
  await expect(result(page)).not.toHaveValue('');
  await expect(page.locator('#markedTitle')).toContainText('hasil');
  await page.getByRole('button', { name: 'Salin hasil' }).click();
  await expect(status(page)).toHaveText('Hasil disalin.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await result(page).inputValue());
});

test('copy prompt carries the rules, the register and the whole draft', async ({ page }) => {
  await draft(page).fill(SAMPLE.en);
  await page.locator('#register').selectOption('casual');
  await page.locator('#copyPrompt').click();
  await expect(status(page)).toContainText('Prompt disalin');
  const t = await page.evaluate(() => navigator.clipboard.readText());
  expect(t).toContain('## Never change');
  expect(t).toContain('AI draft in English. Write in a casual register');
  expect(t).not.toContain('description:');
  expect(t).not.toContain('pdf.mjs');
  expect(t.replace(/\r/g, '')).toContain(SAMPLE.en);
});

test('empty and too-short drafts', async ({ page }) => {
  for (const b of ['#copyPrompt', '#tidy', '#runApi']) {
    await page.locator(b).click();
    await expect(status(page)).toHaveText('Tempel naskahnya dulu di kotak pertama.');
  }
  await draft(page).fill('   \n ');
  await page.locator('#tidy').click();
  await expect(status(page)).toHaveClass('error');
  await page.locator('#copy').click();
  await expect(status(page)).toHaveText('Belum ada hasil untuk disalin.');
  await draft(page).fill('Terlalu pendek untuk dinilai.');
  await expect(page.locator('#draftInfo')).toContainText('Perlu minimal 60 kata');
});

test('pasted HTML stays text', async ({ page }) => {
  await draft(page).fill(`<img src=x onerror="window.pwned=1"> ${SAMPLE.en}`);
  await page.locator('#tidy').click();
  await expect(page.locator('#marked')).toContainText('<img src=x');
  expect(await page.locator('#marked img').count()).toBe(0);
  expect(await page.evaluate(() => window.pwned)).toBeUndefined();
});

test('language switch keeps text, survives reload', async ({ page }) => {
  await draft(page).fill(SAMPLE.id);
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('AI writes in an even rhythm. People do not.');
  await expect(draft(page)).toHaveValue(SAMPLE.id);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('even rhythm');
  await expect(draft(page)).toHaveValue(SAMPLE.id);
  await page.locator('#clear').click();
  await expect(page.locator('#findings')).toBeHidden();
});

test('lost and invented numbers are pointed out', async ({ page }) => {
  await draft(page).fill(`${SAMPLE.id} Ada 64 juta unit pada 2024.`);
  await result(page).fill(`${SAMPLE.id} Ada 65 juta unit pada 2024.`);
  await expect(page.locator('#numbers')).toContainText('hilang di hasil: 64.');
  await expect(page.locator('#numbers')).toContainText('tidak ada di naskah: 65.');
});

test('very long text', async ({ page }) => {
  await draft(page).fill(`${SAMPLE.id}\n\n`.repeat(30).slice(0, 20000));
  await page.locator('#tidy').click();
  await expect(status(page)).toContainText('Selesai dirapikan');
});

test('own writing, frozen words: prompt, tidy and warning', async ({ page }) => {
  await draft(page).fill(`Peran UMKM sangat krusial. ${SAMPLE.id}`);
  await page.locator('#origin').selectOption('own');
  await page.locator('#freeze').fill(' krusial , "UMKM";krusial, ');
  await page.locator('#copyPrompt').click();
  await expect(status(page)).toContainText('Prompt disalin');
  const t = await page.evaluate(() => navigator.clipboard.readText());
  expect(t).toContain("the writer's own draft, so do the light edit only");
  expect(t).toContain('Frozen words, keep them exactly as written: "krusial"');
  expect(t).toContain('Edit this text:');
  await page.locator('#tidy').click();
  await expect(result(page)).toHaveValue(/sangat krusial\./);
  await expect(page.locator('#frozen')).toBeHidden();
  await result(page).fill(`Peran UMKM sangat penting. ${SAMPLE.id}`);
  await expect(page.locator('#frozen')).toContainText('hilang di hasil: krusial.');
});

const mockGemini = async (page, reply, delay = 0) => {
  const seen = [];
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const r = route.request();
    if (r.url().includes('/models?')) return route.fulfill({ json: { models: [{ name: 'models/gemini-9-pro', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-embedding', supportedGenerationMethods: ['embedContent'] }] } });
    seen.push({ url: r.url(), key: r.headers()['x-goog-api-key'], body: r.postDataJSON() });
    if (delay) await new Promise((f) => setTimeout(f, delay));
    return route.fulfill(reply).catch(() => {});
  });
  return seen;
};
const ok = (text) => ({ json: { candidates: [{ content: { parts: [{ text: 'hidden plan', thought: true }, { text }] }, finishReason: 'STOP' }] } });

test('own Gemini key: exactly two passes even on double click, key never stored', async ({ page }) => {
  const seen = await mockGemini(page, ok('Hasil baru.'), 300);
  await draft(page).fill(SAMPLE.id);
  await page.locator('#key').fill(' test-key-123 ');
  await page.locator('#runApi').dblclick();
  await expect(result(page)).toHaveValue('Hasil baru.');
  await expect(status(page)).toContainText('Selesai.');
  expect(seen).toHaveLength(2);
  expect(seen[1].body.contents[0].parts[0].text).toMatch(/SOURCE:[\s\S]*CURRENT REWRITE:\nHasil baru\.[\s\S]*HABITS STILL FOUND/);
  expect(seen[0].url).toContain('gemini-9-flash:generateContent');
  expect(seen[0].url).not.toContain('test-key');
  expect(seen[0].key).toBe('test-key-123');
  expect(seen[0].body.contents[0].parts[0].text).toContain(SAMPLE.id);
  expect(await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }, document.cookie]))).not.toContain('test-key');
  await page.reload();
  await expect(page.locator('#key')).toHaveValue('');
});

test('second pass fails: first result is kept and said so', async ({ page }) => {
  let n = 0;
  await mockGemini(page, ok('Putaran satu.'));
  await page.route('**/*:generateContent', (route) => (++n === 1 ? route.fallback() : route.fulfill({ status: 503, body: 'busy' })));
  await draft(page).fill(SAMPLE.id);
  await page.locator('#key').fill('abc');
  await page.locator('#runApi').click();
  await expect(status(page)).toContainText('putaran kedua gagal');
  await expect(result(page)).toHaveValue('Putaran satu.');
  await expect(page.locator('#runApi')).toBeEnabled();
});

test('own writing gets one light pass only', async ({ page }) => {
  const seen = await mockGemini(page, ok('Disunting ringan.'));
  await draft(page).fill(SAMPLE.id);
  await page.locator('#origin').selectOption('own');
  await page.locator('#key').fill('abc');
  await page.locator('#runApi').click();
  await expect(status(page)).toContainText('Selesai.');
  expect(seen).toHaveLength(1);
});

test('second-pass prompt needs a first result, then carries both texts', async ({ page }) => {
  await draft(page).fill(SAMPLE.en);
  await page.locator('#copySecond').click();
  await expect(status(page)).toContainText('Isi kotak Hasil dulu');
  await result(page).fill('It is a crucial tool for reading, writing, and thinking.');
  await page.locator('#copySecond').click();
  await expect(status(page)).toContainText('Prompt disalin');
  const t = await page.evaluate(() => navigator.clipboard.readText());
  expect(t).toContain('## Second pass');
  expect(t).toContain('three-item lists 1');
  expect(t).toContain('"crucial"');
});

test('own Claude key by keyboard only', async ({ page }) => {
  let sent;
  await page.route('https://api.anthropic.com/**', async (route) => {
    const r = route.request();
    if (r.url().includes('/models')) return route.fulfill({ json: { data: [{ id: 'claude-opus-x' }, { id: 'claude-sonnet-x' }] } });
    sent = r;
    return route.fulfill({ json: { content: [{ type: 'text', text: 'New text.' }], stop_reason: 'end_turn' } });
  });
  await draft(page).fill(SAMPLE.en);
  await page.locator('#provider').selectOption('claude');
  await page.locator('#key').focus();
  await page.keyboard.type('test-key');
  await page.keyboard.press('Enter');
  await expect(result(page)).toHaveValue('New text.');
  expect(sent.postDataJSON().model).toBe('claude-sonnet-x');
  expect(sent.headers()['anthropic-dangerous-direct-browser-access']).toBe('true');
});

test('API failures say what to do and never wipe the result', async ({ page }) => {
  await draft(page).fill(SAMPLE.id);
  await result(page).fill('Punya saya.');
  await page.locator('#runApi').click();
  await expect(status(page)).toHaveText('Isi API key dulu.');
  await page.locator('#key').fill('kunci–salah');
  await page.locator('#runApi').click();
  await expect(status(page)).toContainText('karakter yang tidak wajar');
  const cases = [
    [{ status: 400, json: { error: { message: 'API key not valid. Please pass a valid API key.' } } }, 'API key ditolak'],
    [{ status: 429, json: { error: { message: 'quota' } } }, 'Kuota'],
    [{ status: 500, body: 'oops' }, 'menolak permintaan: 500'],
    [{ json: { candidates: [] } }, 'tidak memberi jawaban'],
  ];
  await page.locator('#key').fill('abc');
  for (const [reply, text] of cases) {
    await page.unrouteAll();
    await mockGemini(page, reply);
    await page.locator('#runApi').click();
    await expect(status(page)).toContainText(text);
    await expect(result(page)).toHaveValue('Punya saya.');
  }
  await page.unrouteAll();
  await page.route('https://generativelanguage.googleapis.com/**', (r) => r.abort());
  await page.locator('#runApi').click();
  await expect(status(page)).toContainText('Tidak bisa menghubungi');
});

test('cancel stops a slow rewrite and the button works again', async ({ page }) => {
  await mockGemini(page, ok('Terlambat.'), 1500);
  await draft(page).fill(SAMPLE.id);
  await page.locator('#key').fill('abc');
  await page.locator('#runApi').click();
  await page.locator('#cancelApi').click();
  await expect(status(page)).toHaveText('Dibatalkan.');
  await expect(page.locator('#runApi')).toBeEnabled();
  await page.waitForTimeout(1800);
  await expect(result(page)).toHaveValue('');
});

test('nothing overflows sideways, install section and skill file work', async ({ page, request, baseURL }) => {
  await page.locator('#sample').click();
  await page.locator('#tidy').click();
  for (const l of ['Indonesia', 'English']) {
    await page.getByRole('button', { name: l, exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
  await expect(page.locator('#proofBody tr')).toHaveCount(8);
  const r = await request.get(new URL('skills/luwes/SKILL.md', baseURL).href);
  expect(await r.text()).toContain('name: luwes');
});
