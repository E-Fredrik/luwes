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

Then ask: "luweskan tulisan ini" or "make this sound human".

For Claude on the web, upload [`skills/luwes/SKILL.md`](skills/luwes/SKILL.md) in the Skills settings.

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

## Test results

Claude Sonnet rewrote 24 new AI texts (12 per language, from Haiku, Sonnet and Opus) on topics not used to write the rules. Each detector's cutoff was set so about 5% of human blog posts are wrongly flagged.

| Detector | Flagged before | After |
|---|---|---|
| EN: [desklib](https://huggingface.co/desklib/ai-text-detector-v1.01) (trained, strongest) | 12/12 | 6/12 |
| EN: [fakespot](https://huggingface.co/fakespot-ai/roberta-base-ai-text-detection-v1) (trained) | 12/12 | 2/12 |
| EN: Fast-DetectGPT with Qwen2.5-0.5B | 3/12 | 0/12 |
| EN: word predictability | 7/12 | 1/12 |
| EN: word choice | 8/12 | 4/12 |
| ID: our own trained detector (XLM-R) | 10/12 | 10/12 |
| ID: Fast-DetectGPT with Qwen2.5-0.5B | 3/12 | 0/12 |
| ID: word predictability | 5/12 | 0/12 |
| ID: word choice | 11/12 | 4/12 |

Read these with care:

- **No guarantee.** Commercial detectors differ and keep changing.
- **Small sample.** One rewrite per text. Repeat runs on the strongest English detector gave 3 or 4 of 6 on the same texts.
- The Indonesian trained detector also flags 44% of Indonesian Wikipedia, so its score is weak evidence either way.
- **Instant tidy barely moves detectors.** Only a full rewrite does.
- Rewrites sometimes shift the meaning a little. Always compare with the original.
- The website's habit score wrongly marked 9 of 156 unseen human texts. Part of its word list came from the same pairs it was fitted on. It is a writing aid, not proof.
- If your school or employer has a rule about AI use, follow it.

## Files

| Path | What it is |
|---|---|
| `skills/luwes/SKILL.md` | The rewriting rules. The website sends the same file. |
| `skills/luwes/scripts/engine.mjs` | Habit finder and instant tidy, for browser and terminal |
| `index.html`, `app.mjs`, `i18n.mjs`, `style.css` | The website, no build step |

```bash
node skills/luwes/scripts/engine.mjs draft.txt
```

Tests: `npm test` and `npm run e2e` (needs Google Chrome).

## Privacy

The site has no server, tracking or cookies. Your draft stays in the browser tab unless you use an API key, in which case it goes straight to Google or Anthropic. The key is never saved.

## Credits

MIT licensed. The Indonesian pattern catalogue was inspired by [humanizer-indonesia](https://github.com/adhiprib/humanizer-indonesia) by Pribadi Mumpuni Adhi (MIT). Test texts came from [M4](https://github.com/mbzuai-nlp/M4) and C4 and are not included.
