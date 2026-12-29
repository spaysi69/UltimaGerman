# Sources, exam facts and licences

## Exam format

The papers, timings and pass rules follow these documents (read in December 2026):

- [ZB2 model test](https://osd.at/wp-content/uploads/2026/08/ZB2-Modellsatz-Homepage-LV.pdf)
- [ZB1 model test](https://osd.at/wp-content/uploads/2026/08/ZB1-Modellsatz-Homepage-MA.pdf)
- [ZB1 practice materials, volume 1](https://osd.at/wp-content/uploads/2026/09/ZB1-Uebungsmaterialien-Band-1_WEB.pdf)
- [ZA1 model booklet](https://osd.at/wp-content/uploads/2024/09/ZA1-Modellsatzbroschure_WEB.pdf)
- [ÖSD questions and answers](https://osd.at/en/faq-en/)
- [Goethe B1 model test](https://www.goethe.de/pro/relaunch/prf/materialien/B1/b1_modellsatz_erwachsene.pdf) (ÖSD B1 and Goethe B1 are one joint exam)
- [B2 listening described by Lexdeutsch](https://www.lexdeutsch.com/oesd-b2/horen) and [by CIB](https://www.cib.or.at/oesd/deutsch-b2-hoeren/)

| Exam | To pass |
|---|---|
| ZB1 | Each of the four modules 60 of 100 |
| ZB2 | Written 42 of 70 with Lesen 10, Hören 10, Schreiben 15; speaking 18 of 30 |
| ZA2 | 45 of 90, written 35, speaking 10, small minimums per part |
| ZA1 | Written 38 of 75, speaking 12 of 25; Lesen 6, Hören 6, Schreiben 4 ([score sheet, June 2026](https://osd.at/wp-content/uploads/2026/08/ZA1-GB_Ver.3.0_05_06_26.pdf)) |

Regulations change. Check [osd.at](https://osd.at/) before you register. How the ZB2 writing criteria are weighted inside a task is an estimate.

## Textbook

Lesson titles and section headings of *DaF kompakt neu* are taken from the publisher's [answer key to the coursebook A1–B1](https://www.klett-sprachen.de/downloads/13506/loesungen-zum-kursbuch-a1-b1/pdf). The [grammar overview in English](https://www.klett-sprachen.de/downloads/21733/daf-kompakt-neu-a1-b1-grammatikerklaerungen-auf-englisch/pdf) gives the level of each topic, not the lesson.

## Method

| Choice | Evidence |
|---|---|
| Spaced repetition with [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) | Spaced practice in second-language learning: medium to large gains across 48 experiments |
| Ear training with several voices, then speaking | Pronunciation teaching d ≈ 0.8 (65 studies); high-variability training g ≈ 0.6 to 0.9 |
| Equal time for input, output, language study and fluency | Paul Nation's four strands |
| Time plan | [Goethe-Institut guidance](https://www.goethe.de/ins/gb/en/sta/lon/kur/faq.html): 600 to 800 teaching units up to B2 |

## Data and software

| Source | Used for | Licence |
|---|---|---|
| [Tatoeba](https://tatoeba.org) | example and dictation sentences | CC BY 2.0 FR |
| [Klexikon](https://klexikon.zum.de) | reading texts, adapted | CC BY-SA 4.0 |
| [german-nouns](https://github.com/gambolputty/german-nouns) | gender and plural check | CC BY-SA 4.0 |
| [german-verbs-dict](https://github.com/RosaeNLG/rosaenlg) | list of existing verbs | Apache-2.0 |
| [ipa-dict](https://github.com/open-dict-data/ipa-dict) | IPA | MIT |
| [LanguageTool](https://languagetool.org) through [nlprule](https://github.com/bminixhofer/nlprule) | offline checker, word tags | LGPL-2.1; MIT or Apache-2.0 |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | review schedule | MIT |
| [Open Images](https://storage.googleapis.com/openimages/web/index.html) | photos, authors in `img/credits.json` | CC BY 2.0 |
| [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) | pictures for 703 words | MIT |
| [Barlow](https://github.com/jpt/barlow), [Gabarito](https://github.com/naipefoundry/gabarito) | typefaces | OFL 1.1 |
| [Supertonic](https://github.com/supertone-inc/supertonic) | voices for the recordings | MIT code, OpenRAIL-M model |

Reading texts from Klexikon and everything derived from them stay under CC BY-SA 4.0.

## Checks

- **Verb forms.** The verb dictionary had wrong forms for 117 of the first 1,028 course verbs: old spelling (*muß*), split prefixes (*holt über*), wrong strong forms (*geloschen*). `tools/verbforms.py` now makes every form from a hand-checked table. 19,532 forms were compared with LanguageTool's dictionary. The remaining differences were gaps in that dictionary or accepted variants.
- **German texts.** Lessons, exams and model answers were proofread with LanguageTool.
- **Offline checker.** It finds 29 of 30 planted learner mistakes and raises 13 false alarms in 22,440 words of correct German. It still misses many mistakes in real texts.
- **Recordings.** The clips were played to a speech recogniser ([Whisper small](https://github.com/k2-fsa/sherpa-onnx)) and compared with their text. Dialogues and exam recordings differ by 0.2 to 1.7 percent of letters; lines the recogniser skipped were played again alone and were right. Every word clip and every sound-pair clip was checked on its own, and unclear ones were recorded again. Sound pairs that stayed unclear were removed.
- **Word clips.** All 4,577 were checked this way. About 130 were recorded again: 42 because dictionary notation such as "pl." was read aloud, the rest because the recogniser heard something else. A few short or dialect words ("irren", "ehren", "Hendl") still sound a little unclear.
