# UltimaGerman

A complete German course from A1 to B2 for the ÖSD exams (ZA1, ZA2, ZB1, ZB2). It follows the lessons of *DaF kompakt neu* up to B1 and adds its own B2 track. Everything runs in the browser. There is no account and no server.

## Run it

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Any static web host works too. On `https://` or `localhost` the course can be installed as an app, and everything you have opened once also works offline.

Your progress stays in your browser. Use **Set-up → Export** to back it up or move it to another device. When the course runs as a claude.ai artifact, progress syncs to your account.

## What is in it

| Part | Content |
|---|---|
| Course map | 42 stations: 1–30 follow DaF kompakt neu, 31–42 are the B2 track |
| Words | 4,260 entries with gender, plural, principal parts, IPA, example and audio; FSRS spaced repetition |
| Grammar | 66 topics, 485 exercises |
| Drills | 19 generators: articles, endings, cases, verb forms, fixed prepositions, B2 cut-off text, B2 gap letter, dictation and more |
| Exams | 8 mock papers in the ÖSD format (A1, A2, three B1, three B2) with timer, audio, and the official pass rules |
| Reading | 135 texts with a tap-a-word dictionary |
| Writing | Exam tasks, offline checker, model answers, criteria, examiner feedback from Claude |
| Speaking | Shadowing, minimal pairs, timed speaking, role plays |
| Reference | Verbs, adjectives and nouns with prepositions, connectors, phrases, Austrian German, idioms, verb tables |

## Limits

- The mock papers are original. They copy the format of the ÖSD exams, not their content. Do the official papers from [osd.at](https://osd.at/) as well.
- The recordings are computer voices.
- Scores for writing and speaking are estimates, from you or from Claude. Only certified examiners give real ones.
- The grammar attached to each lesson is this course's own sequence. Titles of lessons 1, 2, 5, 8 and 11 could not be confirmed against the book.

## Rebuild the data

All content is in `content/` as plain text. The scripts in `tools/` turn it into `data/` and `audio/`.

| Script | Makes |
|---|---|
| `build_content.py` | lessons, grammar, exams, reference lists |
| `build_vocab.py`, `verbforms.py` | word lists, verb tables, sentence bank |
| `build_reading.py` | reading library |
| `build_numbers.py`, `audio_jobs.py`, `encode_audio.py` | number items, list of clips to record, packed MP3 files |
| `check_vocab.py` | checks the word lists |

If you change files in `audio/`, `img/`, `fonts/` or `vendor/`, raise the version in `sw.js`.

See [docs/RESEARCH.md](docs/RESEARCH.md) for sources, exam facts and licences.
