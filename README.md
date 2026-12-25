# Luwes

Makes AI text in **Bahasa Indonesia** or **English** read like a person wrote it, without changing the facts.

- **Website:** https://e-fredrik.github.io/luwes/
- **Claude skill and plugin:** this repository

*Luwes* is Indonesian for supple and natural.

## Use it in Claude Code

```bash
claude plugin marketplace add E-Fredrik/luwes
```

```bash
claude plugin install luwes@luwes-market
```

Then ask: "luweskan tulisan ini" or "make this sound human". You can also name a file: "luweskan esai.pdf".

## Use it as a Mac app

The app shows the same page as the website, plus a one-click rewrite through the Claude Code installed on your Mac. No API key: it uses the account you signed in with, and counts toward its limits.

```bash
mac/build-app.sh
```

Then move `mac/Luwes.app` to Applications. Needs macOS 14, Xcode and a signed-in [Claude Code](https://claude.com/claude-code).

## Use it in Claude on the web

Upload [`skills/luwes/SKILL.md`](skills/luwes/SKILL.md) in the Skills settings.

## How AI detectors decide

The companies do not publish their models. This is what their own pages, the research papers and open detectors show.

| Method | What it looks at | Who describes it |
|---|---|---|
| Predictability | How surprised a language model is by each word. AI text surprises it less. | [GPTZero](https://gptzero.me/news/how-ai-detectors-work) (its starting point), [Fast-DetectGPT](https://arxiv.org/abs/2310.05130), [Binoculars](https://arxiv.org/abs/2401.12070) |
| Trained classifier | A neural network trained on human and AI text. No rule list. | [ZeroGPT](https://www.zerogpt.com/detection-accuracy), [GPTZero](https://gptzero.me/technology), [Pangram](https://arxiv.org/abs/2402.14873) |
| Sentence scoring | Each sentence is scored, then combined into a percentage. | [GPTZero](https://gptzero.me/technology) |

ZeroGPT's terms forbid reverse engineering, automated testing and using its scores to build a humanizer. No ZeroGPT, GPTZero or Turnitin score was used here. The tests ran on open detectors on a laptop.

## What separates human from AI writing

Same-topic pairs: 176 English and 264 Indonesian. Human text is web text from 2020 or earlier ([C4](https://huggingface.co/datasets/allenai/c4)). AI text is from Claude Haiku. Medians:

| Habit | Human EN | AI EN | Human ID | AI ID |
|---|---|---|---|---|
| Sentence length variation (deviation / mean) | 0.50 | 0.27 | 0.52 | 0.27 |
| "A, B, and C" lists per 1,000 words | 6 | 19 | 6 | 16 |
| Commas per 1,000 words | 45 | 70 | 49 | 73 |
| Brackets, `?` and `!` per 1,000 words | 6 | 0 | 6 | 0 |

Old "AI word" lists age badly. In Indonesian, *merupakan*, *adalah* and *hal ini* now point to a **human** writer, while *terasa*, *sederhana*, *sekadar* and *justru* point to current AI.

## What QuillBot does, and what Luwes took from it

QuillBot's terms forbid trying to discover how its models work, and its site refuses automated requests, so the tool itself was not probed or tested. This comes from its help center and independent studies:

- **Method:** mostly word and phrase synonyms, some active/passive changes, sentence structure kept ([UKI study](https://ejournal.uki.ac.id/index.php/jet/article/download/5619/2978/22422), [DAMAGE](https://arxiv.org/abs/2501.03437), which audited 19 such tools).
- **Controls:** [modes](https://help.quillbot.com/hc/en-us/articles/35854318883351), a synonym slider, [freeze words](https://help.quillbot.com/hc/en-us/articles/35855113357847-What-is-Freeze-Words-in-QuillBot), [compare modes](https://help.quillbot.com/hc/en-us/articles/35855140458391-What-is-Compare-Modes-in-QuillBot).

An imitation of that method (Claude told to swap words sentence by sentence) was run on 12 English texts. The strongest detector still flagged 11 and the second one 10. Luwes therefore rebuilds sentences. It borrows locked words, a light-edit choice for your own writing, and several versions of one sentence.

## Test results

Claude Sonnet rewrote 36 new AI texts (18 per language, from Haiku, Sonnet and Opus) on topics not used to write the rules. Each detector's cutoff was set so about 5% of human blog posts are wrongly flagged. Texts flagged out of 18:

| Detector | Before | One pass | Two passes |
|---|---|---|---|
| EN: [desklib](https://huggingface.co/desklib/ai-text-detector-v1.01) (trained, strongest) | 18 | 9 | 4 |
| EN: [fakespot](https://huggingface.co/fakespot-ai/roberta-base-ai-text-detection-v1) (trained) | 16 | 5 | 3 |
| EN: Fast-DetectGPT with Qwen2.5-0.5B | 3 | 0 | 0 |
| EN: word predictability | 10 | 2 | 2 |
| EN: word choice | 10 | 6 | 6 |
| ID: Fast-DetectGPT with Qwen2.5-0.5B | 5 | 0 | 0 |
| ID: word predictability | 9 | 1 | 0 |
| ID: word choice | 17 | 7 | 4 |

Read these with care:

- **Not fully blind.** After reading the first 12 rewrites, the rules got one fix for shifted meaning and stacked "and"s. Those 12 were then rewritten and scored again.
- **No guarantee.** Commercial detectors differ and keep changing.
- **Small sample.** Repeat runs on the strongest English detector gave 3 or 4 of 6 on the same texts. On the newest 6 English texts the second pass only moved it from 3 to 2.
- An Indonesian detector trained for this project is not in the table. It still flagged 10 of 12 one-pass results, but it also flags 44% of Indonesian Wikipedia, so it is weak evidence either way.
- **Instant tidy barely moves detectors.** Only a full rewrite does.
- Rewrites sometimes shift the meaning a little, and the second pass can read slightly choppy. Always compare with the original.
- The website's habit score wrongly marked 9 of 156 unseen human texts. Part of its word list came from the same pairs it was fitted on. It is a writing aid, not proof.
- If your school or employer has a rule about AI use, follow it.

## Files

| Path | What it is |
|---|---|
| `skills/luwes/SKILL.md` | The rewriting rules. The website sends the same file. |
| `skills/luwes/scripts/engine.mjs` | Habit finder and instant tidy, for browser and terminal |
| `skills/luwes/scripts/pdf.mjs` | Prints the text of a PDF, for the plugin |
| `files.mjs` | Reads PDF, DOCX, ODT and TXT in the browser |
| `vendor/pdfjs/` | [pdf.js](https://github.com/mozilla/pdf.js) 6.5.438 by Mozilla, unchanged (Apache 2.0) |
| `mac/` | The Mac app: a Swift window around the same page. Tests: `mac/build-app.sh debug && mac/tests/run.sh` |
| `index.html`, `app.mjs`, `i18n.mjs`, `style.css` | The website, no build step |

```bash
node skills/luwes/scripts/engine.mjs draft.txt
```

Files keep only their text: formatting, pictures and footnotes in Word files are left out. Scanned PDFs need OCR first. The site takes up to 40,000 characters at a time.

Tests: `npm test` and `npm run e2e` (needs Google Chrome).

## Privacy

The site has no server, tracking or cookies. Your draft, and any file you open, stays in the browser tab unless you use an API key, in which case it goes straight to Google or Anthropic. The key is never saved. The Mac app sends the draft to Claude through Claude Code, with no tools and no saved session.

## Credits

MIT licensed, except `vendor/pdfjs` (Apache 2.0, Mozilla). The Indonesian pattern catalogue was inspired by [humanizer-indonesia](https://github.com/adhiprib/humanizer-indonesia) by Pribadi Mumpuni Adhi (MIT). Test texts came from [M4](https://github.com/mbzuai-nlp/M4) and C4 and are not included.
