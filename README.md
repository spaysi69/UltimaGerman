# UltimaGerman

A complete German course from A1 to B2 for the ÖSD exams (ZA1, ZA2, ZB1, ZB2). It teaches every unit step by step, like a private lesson, and follows the lessons of *DaF kompakt neu* up to B1 and adds its own B2 track. It runs as an Android app or in the browser. There is no account and no server.

## Run it

**On an Android phone:** copy `UltimaGerman.apk` (about 90 MB) to the phone and open it. The file isn't stored in this repository; `tools/build_apk.sh` makes it. Android asks once whether your browser may install apps; allow it. The app needs Android 8 or later and holds the whole course, so it works without internet. It has no permission to go online. It asks for the microphone only when you record yourself.

**On a computer, without a server:** build a copy that opens with a double-click, on any computer and without internet.

```bash
npm i esbuild && node tools/build_offline.mjs UltimaGerman-offline
```

**With a server:**

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Any static web host works too. On `https://` or `localhost` the course can be installed as an app, and everything you have opened once also works offline.

Your progress stays in your browser. Use the backup in **Settings** to keep a copy or to move it to another device, for example from the browser to the app. When the course runs as a claude.ai artifact, progress syncs to your account.

## How a day works

The first visit asks four questions: which exam, how much German you know, how much time you have, and your exam date. After that the start page shows a plan for the day: reviews, new words, the next step of your lesson, grammar, writing or speaking. Work through it in order. Each unit has seven parts: dialogue, lesson, words, grammar, everyday texts, writing, speaking.

The heart of each unit is a taught lesson, like an hour with a private teacher: the dialogue explained line by line, the language in small steps with spoken examples and exercises, an exam workshop, typical mistakes to correct, a conversation, a test, a writing and a speaking task with model answers, and homework. There are no points, streaks or lives.

## What is in it

| Part | Content |
|---|---|
| Lessons | 42 units with 42 taught lessons, 11 or 12 steps and 55 to 90 minutes each. Units 1–30 follow DaF kompakt neu, 31–42 are the B2 track |
| Exam workshops | 31 steps, each on one exam task: how it works, a plan for the minutes, a worked example, the traps |
| Real life | 73 more dialogues and texts from everyday life, one page for each unit: bank, police, flat viewing, package leaflet, booking, contracts, festivals, dialects |
| Words | 7,356 entries with gender, plural, principal parts, IPA, example and audio, 791 of them with a picture; FSRS spaced repetition. Rare words are marked as extra, so the core stays manageable |
| Grammar | 121 topics with spoken examples, the rule, steps, detailed explanations, typical mistakes, exam use and 1,119 exercises; mixed practice across topics |
| der, die, das | 72 rules with hit rates and exceptions, the reason for 82 % of the 4,022 course nouns, a finder for any noun, memory pictures, seven trainers |
| Quick practice | 20 generators: articles, endings, word stress, cases, verb forms, fixed prepositions, B2 cut-off text, B2 gap letter, dictation and more |
| Exams | 8 mock papers in the ÖSD format (A1, A2, three B1, three B2) with timer, audio, and the official pass rules |
| Reading | 135 texts. Tap any word, name or number, here and in the example sentences, for its meaning; small words link to their grammar lesson |
| Writing | Exam tasks, offline checker, model answers, criteria, examiner feedback from Claude |
| Speaking | Echo (shadowing) with recording, 15 groups of similar sounds, timed speaking, role plays |
| Reference | Verbs, adjectives and nouns with prepositions, connectors, phrases, Austrian German, idioms, verb tables |

## Limits

- The mock papers are original. They copy the format of the ÖSD exams, not their content. Do the official papers from [osd.at](https://osd.at/) as well.
- The recordings are computer voices.
- Scores for writing and speaking are estimates, from you or from Claude. Only certified examiners give real ones.
- The grammar attached to each lesson is this course's own sequence. The publisher's grammar overview is sorted by level, not by lesson. Lesson titles and section headings come from the publisher's answer key.

## Rebuild the data

All content is in `content/` as plain text. The scripts in `tools/` turn it into `data/` and `audio/`.

| Script | Makes |
|---|---|
| `build_content.py` | lessons, grammar, exams, reference lists |
| `build_vocab.py`, `verbforms.py` | word lists, verb tables, sentence bank |
| `build_reading.py` | reading library |
| `build_gender.mjs` | gender rules, the reason for every noun, the noun finder. Run it after `build_vocab.py` |
| `build_numbers.py`, `audio_jobs.py`, `encode_audio.py` | number items, list of clips to record, packed MP3 files |
| `build_pics.py` | pictures for words and menus, from `content/vocab/pics.txt` |
| `check_vocab.py` | checks the word lists |
| `build_offline.mjs` | a copy of the course that opens from your disk |
| `build_apk.sh` | the Android app from the course files and `android/`. It needs a JDK and Google's Android build tools, no Gradle |
| `checker/` | the offline grammar checker (Rust): `cargo build --release --target wasm32-unknown-unknown`, then `wasm-bindgen --target web` into `vendor/nlprule/` |

If you change files in `audio/`, `img/`, `fonts/` or `vendor/`, raise the version in `sw.js`.

See [docs/RESEARCH.md](docs/RESEARCH.md) for sources, exam facts and licences.
