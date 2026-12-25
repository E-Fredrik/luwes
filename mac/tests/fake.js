// Runs inside the real app window against fake-claude.sh. Returns one line per check.
const $ = (id) => document.getElementById(id);
const out = [];
const check = (name, ok, got = '') => out.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` -> ${String(got).slice(0, 300)}`}`);
const wait = async (f, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await new Promise((r) => setTimeout(r, 30)); } return false; };
const type = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input')); };
const problems = [];
addEventListener('error', (e) => problems.push(e.message)); addEventListener('unhandledrejection', (e) => problems.push(String(e.reason)));
const go = async (text) => { type('draft', text); $('runApi').click(); await wait(() => !$('runApi').disabled); return $('status').textContent; };
const drop = (name, bytes) => { const d = new DataTransfer(); d.items.add(new File([bytes], name)); document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: d })); };

await wait(() => document.documentElement.classList.contains('app'));
document.querySelector('[data-ui=id]').click();
check('one-click button, no key field', $('runApi').offsetHeight > 0 && $('keyWrap').hidden && $('model').value === 'sonnet' && $('provider').value === 'cli');
$('runApi').click(); check('empty draft', /Tempel naskahnya/.test($('status').textContent), $('status').textContent);

type('freeze', 'literasi "digital"');
const s = await go('Naskah biasa.'); const r = $('result').value;
check('two passes', /Selesai/.test(s) && /second=1/.test(r), s + r);
check('no key in env, empty folder, no tools', /env=0 pwd=0 tools=\[tools\|\|\]/.test(r), r);
check('rules, frozen word and flags sent', /## Never change/.test(r) && /Frozen words.*literasi/.test(r) && /--safe-mode/.test(r) && !/pdf\.mjs/.test(r), r);
$('origin').value = 'own'; await go('Naskah saya.'); check('own writing: one pass', /second=0/.test($('result').value)); $('origin').value = 'ai';

type('result', 'Punya saya.');
for (const [word, want] of [['MASUK', /belum masuk/], ['KUOTA', /hit your limit/], ['SAMPAH', /bukan json/], ['CRASH', /segfault/], ['KOSONG', /tidak memberi jawaban/]]) {
  const got = await go(word); check(`${word}: says why, keeps the result`, want.test(got) && $('result').value === 'Punya saya.', got);
}
check('noisy program does not hang', /Selesai/.test(await go('BERISIK')) && $('result').value === 'Tetap selesai.', $('status').textContent);
const cut = await go('PANJANG ' + 'é"\\ '.repeat(7900)); check('39,600 characters reach Claude; cut-off is reported', /terpotong/.test(cut) && /^panjang 3\d{4}$/.test($('result').value), cut + $('result').value);

type('draft', 'LAMA'); $('runApi').click(); $('runApi').click(); await new Promise((f) => setTimeout(f, 700));
check('busy bar and cancel show', !$('busy').hidden && !$('cancelApi').hidden && $('runApi').disabled);
$('cancelApi').click(); check('cancel is quick', await wait(() => !$('runApi').disabled, 1500) && $('status').textContent === 'Dibatalkan.', $('status').textContent);
$('runApi').click(); $('cancelApi').click(); check('cancel at once', await wait(() => !$('runApi').disabled, 1500) && $('status').textContent === 'Dibatalkan.', $('status').textContent);

drop('esai.pdf', Uint8Array.from(atob(file), (c) => c.charCodeAt(0)));
check('PDF drop is read', await wait(() => /sudah masuk \(2 halaman\)/.test($('fileNote').textContent)) && /Kegiatan nomor 8/.test($('draft').value) && !/Makalah Contoh/.test($('draft').value), $('fileNote').textContent);
check('habits shown', !$('findings').hidden && /dari 100/.test($('draftInfo').textContent));
$('tidy').click(); check('tidy', $('result').value.length > 1000 && /apikan/.test($('status').textContent), $('status').textContent);

$('provider').value = 'gemini'; $('provider').dispatchEvent(new Event('change'));
check('Gemini asks for a key', !$('keyWrap').hidden && $('modelWrap').hidden); $('runApi').click(); check('needs key', /Isi API key/.test($('status').textContent));
type('key', 'salah'); $('runApi').click(); await wait(() => !$('runApi').disabled, 15000); check('Google reached, wrong key refused', /API key ditolak/.test($('status').textContent), $('status').textContent);
$('provider').value = 'claude'; $('provider').dispatchEvent(new Event('change')); type('key', 'salah'); $('runApi').click(); await wait(() => !$('runApi').disabled, 15000); check('Anthropic reached, wrong key refused', /API key ditolak/.test($('status').textContent), $('status').textContent);
$('provider').value = 'cli'; $('provider').dispatchEvent(new Event('change')); check('back to Claude Code', await wait(() => $('keyWrap').hidden && $('model').value === 'sonnet'));

document.querySelector('[data-ui=en]').click(); check('English copy', $('runApi').textContent === 'Rewrite' && /one click/i.test(document.querySelector('[data-i18n=m2d]').textContent) && /window/.test($('draft').placeholder));
document.querySelector('[data-ui=id]').click();
check('nothing overflows', document.documentElement.scrollWidth <= document.documentElement.clientWidth, document.documentElement.scrollWidth);
const secret = await fetch('luwes://app/../../Info.plist').then((x) => x.status, () => 'refused'); check('files outside the page are refused', secret === 'refused', secret);
check('no page errors', !problems.length, problems.join(' | '));
return out.join('\n');
