// Indonesian lives in index.html. This file holds the English copy and the messages for both.
export const EN = {
  title: 'Luwes: make AI text read like a person (Indonesian and English)',
  skip: 'Skip to the draft box', navHow: 'How detectors work', navProof: 'Test results', navClaude: 'Add to Claude',
  h1: 'AI writes in an even rhythm. People do not.',
  sub: 'Paste or upload your draft. Luwes shows the AI habits in it, then helps you rewrite it in Indonesian or English without changing the facts.',
  draft: 'Your draft', result: 'Result', pick: 'Upload PDF/Word', sample: 'Try a sample', clear: 'Clear', copy: 'Copy result',
  draftPh: 'Paste text here, or drop a PDF, Word, ODT or TXT file onto this page. The file is read in your browser and is not sent to a Luwes server. At least 60 words are needed for a score.',
  resultPh: 'The result appears here. You can also paste an answer from Claude, ChatGPT or Gemini here to compare.',
  modesTitle: 'Choose how to rewrite', textLang: 'Text language', auto: 'Detect automatically', register: 'Style', origin: 'This text is', originAi: 'AI-made, rewrite fully', originOwn: 'My own writing, light edit', freeze: 'Words that must not change (separate with commas)', freezePh: 'example: digital literacy, GDP', formal: 'Formal (assignments, reports)', casual: 'Casual (blogs, social media)',
  m1: 'With your own chat AI', m1d: 'Free, and it makes the biggest difference. Copy a prompt with the Luwes rules and your draft, paste it into any chat AI, then paste the answer into the Result box. After that, do a second pass to fix what is left.', m1b: 'Copy prompt and draft', m1c: 'Copy second-pass prompt', openIn: 'Open:',
  m2: 'Right here, with your own API key', m2d: 'Same rules, both passes in one go. The key is used only in this tab, goes straight to the provider, and is gone when you close or reload the page.', provider: 'Provider', model: 'Model', m2b: 'Rewrite', cancel: 'Cancel',
  m3: 'Instant tidy', m3d: 'No AI, runs in your browser. Removes stock phrases, dashes and hidden characters. Good for cleaning up, but in testing it barely changed detector scores.', m3b: 'Tidy',
  findTitle: 'AI habits found', findNote: 'This score measures writing habits. It is not a verdict. Of 156 human texts it had never seen, it still wrongly marked 9.',
  thHabit: 'Habit', thHuman: 'Typical human', thAi: 'Typical AI', lgWord: 'typical AI word', lgList: '"A, B, and C" list', lgContrast: '"not X but Y" pattern',
  howTitle: 'How detectors guess that text is AI', how0: 'ZeroGPT, GPTZero and Pangram do not open up their models. What can be studied is their own published explanations, research papers, and open detectors that work in similar ways. There are three main methods.',
  how1t: 'How easy the next word is to guess', how1: 'A language model reads the text and measures how surprised it is by each word. AI text is easy to guess because AI picks the most likely word. GPTZero started here, with the terms perplexity and burstiness.',
  how2t: 'A model trained on millions of examples', how2: 'This is the main method today. ZeroGPT says it uses deep learning trained on internet text, education text and its own AI-made text. Pangram trains on pairs of human and AI writing about the same topic. Models like these have no list of rules, so swapping a few words is not enough.',
  how3t: 'Scoring each sentence', how3: 'Each sentence gets a score, and those add up to a percentage. That is why one document can be flagged only in part.',
  how4t: 'Why Indonesian is different', how4: 'In our tests, two detectors trained on English caught only 0 to 5 percent of Indonesian AI text. Two multilingual ones did the opposite and flagged 78 to 100 percent of human writing. Read any score for Indonesian text with care.',
  how5t: 'Why ordinary paraphrasing is not enough', how5: 'Studies describe QuillBot as working sentence by sentence: it mostly swaps words and short phrases for synonyms, sometimes turns active into passive, and keeps the sentence structure. We imitated that method with Claude; we did not test QuillBot itself. The strongest English detector still flagged 11 of 12 texts. Luwes rebuilds the sentences and does not swap words one by one. We did borrow two good ideas from QuillBot: locking words, and choosing how much to change.',
  sources: 'Sources:', srcUki: 'QuillBot study (UKI)',
  proofTitle: 'Test results, including the failures', proof0: 'Claude Sonnet ran the Luwes rules on 36 new AI texts, 18 per language, on topics that were not used to write the rules. Each detector was set so that it wrongly flags about 5 percent of human blog posts.',
  pDet: 'Detector', pBefore: 'Flagged as AI before', pOne: 'One pass', pTwo: 'Two passes',
  lim1: 'There is no guarantee of passing. Detectors keep changing, and these were open detectors, not ZeroGPT, GPTZero or Turnitin.',
  lim2: 'One Indonesian detector that we trained ourselves is left out of the table. It still flagged 10 of 12 one-pass results, but it also wrongly flags 44 percent of Indonesian Wikipedia articles, so its number is weak evidence.',
  lim3: 'Writing your own rough draft still works best. The trained detectors flagged none of the 12 human texts in this test.',
  lim4: 'Read the result before you use it. AI sometimes shifts the meaning, such as "often" becoming "usually". After two passes a few sentences can also feel choppy.',
  lim5: 'If your school or employer has a rule about AI, a low score does not replace following it.',
  insTitle: 'Add it to Claude', ins0: 'For Claude Code, run these two commands in a terminal:', ins1: 'Then just ask, for example "make this sound human" or "luweskan tulisan ini".', ins2: 'For Claude on the web, download the skill file and upload it in the Skills settings:', insDl: 'download SKILL.md',
  src: 'Source code on GitHub', credit: 'MIT licensed. The Indonesian pattern catalogue was inspired by', credit2: 'by Pribadi Mumpuni Adhi (MIT).',
};

// Inside the Mac app the same page rewrites through Claude Code, so a few texts differ.
export const APP = {
  id: {
    m2: 'Lewat Claude Code di Mac ini', m2d: 'Satu klik, dua putaran, tanpa API key. Memakai akun Claude yang sudah masuk di Claude Code dan ikut menghabiskan kuotanya. Naskah dikirim ke Claude. API key sendiri juga bisa dipakai lewat pilihan Penyedia.',
    m3d: 'Tanpa AI, langsung di Mac ini. Membuang frasa klise, tanda pisah, dan karakter tersembunyi. Cocok untuk bersih-bersih, tetapi dalam pengujian hampir tidak mengubah skor detektor.',
    draftPh: 'Tempel teks di sini, atau tarik berkas PDF, Word, ODT, atau TXT ke jendela ini. Minimal 60 kata supaya bisa dinilai.',
    fileDone: (f, n) => `${f} sudah masuk${n ? ` (${n} halaman)` : ''}. Hanya teksnya yang diambil, tanpa format dan gambar. Cek sekilas, lalu klik Tulis ulang.`,
    resultPh: 'Klik Tulis ulang dan hasilnya muncul di sini. Jawaban dari chat AI lain juga bisa ditempel untuk dibandingkan.',
  },
  en: {
    m2: 'With Claude Code on this Mac', m2d: 'One click, both passes, no API key. It uses the Claude account signed in to Claude Code and counts toward its limits. Your draft is sent to Claude. You can also use your own API key by changing the provider.',
    m3d: 'No AI, runs on this Mac. Removes stock phrases, dashes and hidden characters. Good for cleaning up, but in testing it barely changed detector scores.',
    draftPh: 'Paste text here, or drop a PDF, Word, ODT or TXT file onto this window. At least 60 words are needed for a score.',
    fileDone: (f, n) => `${f} is loaded${n ? ` (${n} ${n === 1 ? 'page' : 'pages'})` : ''}. Only the text was taken, without formatting or pictures. Give it a quick check, then click Rewrite.`,
    resultPh: 'Click Rewrite and the result appears here. You can also paste an answer from another chat AI to compare.',
  },
};

export const MSG = {
  id: {
    of: (a, b) => `${a} dari ${b}`,
    rhythm: (l) => `Jumlah kata per kalimat: ${l}`, rhythmCap: 'Tiap batang adalah satu kalimat. Makin tidak rata, makin mirip tulisan orang.',
    short: (w, min) => `${w} kata. Perlu minimal ${min} kata untuk dinilai.`,
    info: (w, s, n) => `${w} kata, ${s} kalimat. Skor kebiasaan AI: ${n} dari 100.`,
    low: 'di bawah 50', high: 'di atas 50',
    m_score: 'Skor kebiasaan AI', m_variation: 'Variasi panjang kalimat', m_lists: 'Daftar "A, B, dan C" per 1.000 kata', m_commas: 'Koma per 1.000 kata', m_asides: 'Kurung, tanda tanya, dan tanda seru per 1.000 kata', m_aiWords: 'Kata khas AI per 1.000 kata',
    markedDraft: (n) => `Temuan di naskah asli (${n})`, markedResult: (n) => `Yang tersisa di hasil (${n})`,
    missing: (n) => `Periksa: angka ini ada di naskah tetapi hilang di hasil: ${n}.`, added: (n) => `Periksa: angka ini ada di hasil tetapi tidak ada di naskah: ${n}.`,
    frozenLost: (t) => `Periksa: kata yang Anda kunci ini hilang di hasil: ${t}.`,
    reading: (f) => `Membaca ${f}...`,
    fileDone: (f, n) => `${f} sudah masuk${n ? ` (${n} halaman)` : ''}. Hanya teksnya yang diambil, tanpa format dan gambar. Cek sekilas, lalu pilih cara menulis ulang di bawah.`,
    fileCut: (f, max) => `${f} terlalu panjang. Hanya bagian awal yang dimasukkan, sampai sekitar ${max} karakter. Kerjakan sisanya sebagai berkas terpisah.`,
    oneFile: 'Satu berkas saja sekali unggah.',
    f_big: 'Berkas ini terlalu besar. Batasnya 20 MB.', f_type: 'Jenis berkas ini belum bisa dibaca. Pakai PDF, DOCX, ODT, atau TXT.', f_oldWord: 'Berkas Word ini berformat lama (.doc) atau dikunci kata sandi. Buka di Word, lalu simpan sebagai .docx tanpa kata sandi.', f_locked: 'PDF ini dikunci kata sandi. Simpan salinan tanpa kata sandi, lalu coba lagi.', f_scan: 'PDF ini tidak berisi teks, kemungkinan hasil pindai atau foto. Ubah dulu dengan OCR, misalnya dengan membukanya di Google Docs.', f_blank: 'Berkas ini tidak berisi teks.', f_broken: 'Berkas ini rusak atau tidak bisa dibuka. Coba simpan ulang, atau tempel teksnya.', f_reader: 'Pembaca PDF gagal dimuat. Periksa koneksi, muat ulang halaman, lalu coba lagi.',
    empty: 'Tempel naskahnya dulu di kotak pertama.', noResult: 'Belum ada hasil untuk disalin.', copied: 'Hasil disalin.',
    promptCopied: 'Prompt disalin. Tempel ke chat AI, lalu tempel jawabannya ke kotak Hasil.',
    copyFail: 'Browser menolak menyalin. Pilih teksnya lalu salin manual.', rulesFail: 'Aturan Luwes gagal dimuat. Periksa koneksi lalu coba lagi.',
    tidied: 'Selesai dirapikan. Untuk perubahan yang lebih besar, pakai chat AI atau API key.', nothing: 'Tidak ada yang perlu dirapikan.',
    needKey: 'Isi API key dulu.', badKey: 'API key berisi karakter yang tidak wajar. Salin ulang dari halaman penyedianya.',
    needFirst: 'Isi kotak Hasil dulu dengan jawaban putaran pertama.',
    working: 'Putaran 1 dari 2: menulis ulang.', working2: 'Putaran 2 dari 2: memperbaiki kebiasaan yang tersisa.', onlyFirst: 'Putaran pertama selesai, tetapi putaran kedua gagal. Hasil putaran pertama tetap ada di kotak Hasil.', done: 'Selesai. Baca ulang dan cocokkan dengan naskah asli.', cut: 'Hasil terpotong karena naskahnya terlalu panjang. Coba per bagian.',
    cancelled: 'Dibatalkan.', timeout: (n) => `Tidak ada jawaban setelah ${n} menit. Coba lagi atau pilih model lain.`,
    e_network: 'Tidak bisa menghubungi penyedia. Periksa koneksi internet.', e_key: 'API key ditolak. Periksa key dan penyedianya.', e_limit: 'Kuota key ini habis atau permintaan terlalu sering. Coba lagi nanti.', e_noModels: 'Key ini tidak punya model yang bisa dipakai.', e_blank: 'Model tidak memberi jawaban. Coba model lain.', e_noCli: 'Claude Code tidak ditemukan di Mac ini. Pasang dulu dari claude.com/claude-code, lalu coba lagi.', e_login: 'Claude Code belum masuk. Buka Terminal, jalankan claude, ketik /login, lalu coba lagi.', e_cli: (d) => `Claude Code berhenti: ${d}`, e_other: (d) => `Penyedia menolak permintaan: ${d}`,
  },
  en: {
    of: (a, b) => `${a} of ${b}`,
    rhythm: (l) => `Words per sentence: ${l}`, rhythmCap: 'Each bar is one sentence. The more uneven, the more it reads like a person.',
    short: (w, min) => `${w} words. At least ${min} are needed for a score.`,
    info: (w, s, n) => `${w} words, ${s} sentences. AI habit score: ${n} of 100.`,
    low: 'below 50', high: 'above 50',
    m_score: 'AI habit score', m_variation: 'Sentence length variation', m_lists: '"A, B, and C" lists per 1,000 words', m_commas: 'Commas per 1,000 words', m_asides: 'Brackets, question and exclamation marks per 1,000 words', m_aiWords: 'Typical AI words per 1,000 words',
    markedDraft: (n) => `Found in your draft (${n})`, markedResult: (n) => `Still in the result (${n})`,
    missing: (n) => `Check: these numbers are in your draft but missing from the result: ${n}.`, added: (n) => `Check: these numbers are in the result but not in your draft: ${n}.`,
    frozenLost: (t) => `Check: these words you locked are missing from the result: ${t}.`,
    reading: (f) => `Reading ${f}...`,
    fileDone: (f, n) => `${f} is loaded${n ? ` (${n} ${n === 1 ? 'page' : 'pages'})` : ''}. Only the text was taken, without formatting or pictures. Give it a quick check, then choose how to rewrite below.`,
    fileCut: (f, max) => `${f} is too long. Only the first part was loaded, up to about ${max} characters. Do the rest as a separate file.`,
    oneFile: 'One file at a time, please.',
    f_big: 'This file is too big. The limit is 20 MB.', f_type: 'This file type cannot be read yet. Use PDF, DOCX, ODT or TXT.', f_oldWord: 'This Word file is in the old .doc format or has a password. Open it in Word and save it as .docx without a password.', f_locked: 'This PDF has a password. Save a copy without one and try again.', f_scan: 'This PDF has no text in it, so it is probably a scan or photo. Convert it with OCR first, for example by opening it in Google Docs.', f_blank: 'This file has no text in it.', f_broken: 'This file is damaged or cannot be opened. Save it again, or paste the text.', f_reader: 'The PDF reader did not load. Check your connection, reload the page and try again.',
    empty: 'Paste your draft in the first box.', noResult: 'There is no result to copy yet.', copied: 'Result copied.',
    promptCopied: 'Prompt copied. Paste it into your chat AI, then paste the answer into the Result box.',
    copyFail: 'Your browser blocked copying. Select the text and copy it yourself.', rulesFail: 'The Luwes rules did not load. Check your connection and try again.',
    tidied: 'Tidied. For a bigger change, use a chat AI or an API key.', nothing: 'Nothing needed tidying.',
    needKey: 'Enter an API key first.', badKey: 'The API key has unexpected characters. Copy it again from the provider.',
    needFirst: 'Put the first answer in the Result box first.',
    working: 'Pass 1 of 2: rewriting.', working2: 'Pass 2 of 2: fixing the habits that are left.', onlyFirst: 'The first pass worked but the second one failed. The first result is still in the Result box.', done: 'Done. Read it through and compare it with your draft.', cut: 'The result was cut off because the draft is too long. Try one part at a time.',
    cancelled: 'Cancelled.', timeout: (n) => `No answer after ${n} minutes. Try again or pick another model.`,
    e_network: 'Could not reach the provider. Check your internet connection.', e_key: 'The API key was rejected. Check the key and the provider.', e_limit: 'This key is out of quota or sending too many requests. Try again later.', e_noModels: 'This key has no usable models.', e_blank: 'The model gave no answer. Try another model.', e_noCli: 'Claude Code was not found on this Mac. Install it from claude.com/claude-code and try again.', e_login: 'Claude Code is not signed in. Open Terminal, run claude, type /login, then try again.', e_cli: (d) => `Claude Code stopped: ${d}`, e_other: (d) => `The provider refused the request: ${d}`,
  },
};

export const SAMPLE = {
  id: `Kecerdasan buatan semakin sering hadir di ruang kelas, dan menurut saya kehadirannya tidak perlu ditakuti, tetapi juga tidak boleh diterima begitu saja. Di satu sisi, AI bisa menjadi pendamping belajar yang sabar. Siswa dapat bertanya berulang kali tanpa rasa malu, mendapat penjelasan dengan berbagai cara, dan berlatih sesuai kecepatan masing-masing. Bagi guru, AI membantu meringankan pekerjaan administratif seperti menyusun soal atau rubrik penilaian, sehingga waktu mereka bisa dialihkan untuk membimbing siswa secara langsung.

Namun, risikonya nyata. Jika siswa menyerahkan seluruh tugas kepada AI, kemampuan berpikir kritis, menulis, dan memecahkan masalah akan tumpul. Pendidikan bukan sekadar menghasilkan jawaban yang benar, melainkan proses memahami dan bergulat dengan gagasan. Selain itu, jawaban AI kadang keliru namun terdengar meyakinkan, sehingga siswa perlu dilatih untuk memeriksa ulang informasi. Kesenjangan akses teknologi juga bisa memperlebar jarak antara sekolah yang maju dan yang tertinggal.

Karena itu, sekolah perlu menyusun aturan yang jelas: kapan AI boleh dipakai, bagaimana mencantumkannya, dan bagaimana menilai kemampuan siswa secara adil. Yang terpenting, AI harus diposisikan sebagai alat bantu, bukan pengganti guru maupun proses belajar itu sendiri. Dengan pendekatan yang bijak, AI dapat memperkaya pendidikan tanpa mengurangi makna belajar.`,
  en: `Artificial intelligence is already in our classrooms, whether educators invite it or not. Rather than banning it out of fear, schools should teach students to use it wisely, because the real danger lies not in the technology but in our failure to prepare young people for it.

Used well, AI can be a patient tutor that never tires of a struggling student's tenth question. It can adapt explanations to different learning styles, give instant feedback, and free teachers from grading drudgery so they can spend more time mentoring. For students without access to private tutoring, this could narrow gaps that have persisted for generations.

But the risks are real. If students outsource their thinking, they lose the very skills education is meant to build: reasoning, writing, and persistence through difficulty. A polished essay produced in seconds teaches nothing. Overreliance also threatens critical thinking, since AI can sound confident while being wrong.

The solution is thoughtful integration. Assignments should emphasize process over product, with drafts, discussions, and oral defenses that reveal genuine understanding. Students should learn to question AI outputs, verify claims, and recognize bias.

Ultimately, AI should be a tool that sharpens human minds, not a crutch that replaces them. Teachers remain irreplaceable, offering the empathy, judgment, and inspiration no algorithm can match. Our task is to keep humans firmly at the center of learning.`,
};

// Texts flagged out of 18 per language: before, after one pass, after two. Method in the README.
export const PROOF = [
  { id: 'Inggris: detektor terlatih kuat (desklib)', en: 'English: strong trained detector (desklib)', flagged: [18, 9, 4] },
  { id: 'Inggris: detektor terlatih kedua (fakespot)', en: 'English: second trained detector (fakespot)', flagged: [16, 5, 3] },
  { id: 'Inggris: Fast-DetectGPT', en: 'English: Fast-DetectGPT', flagged: [3, 0, 0] },
  { id: 'Inggris: kemudahan kata ditebak', en: 'English: how guessable the words are', flagged: [10, 2, 2] },
  { id: 'Inggris: pilihan kata', en: 'English: word choice', flagged: [10, 6, 6] },
  { id: 'Indonesia: Fast-DetectGPT', en: 'Indonesian: Fast-DetectGPT', flagged: [5, 0, 0] },
  { id: 'Indonesia: kemudahan kata ditebak', en: 'Indonesian: how guessable the words are', flagged: [9, 1, 0] },
  { id: 'Indonesia: pilihan kata', en: 'Indonesian: word choice', flagged: [17, 7, 4] },
];
