# Year in the chair

An end-of-year review run as a chat-show interview: https://tuckypsyc.github.io/year-in-the-chair/

- 48 questions (about 75 minutes) or 25 (about 40 minutes), one at a time, with pause and resume.
- Answers stay in your browser. Nothing is sent to this site or its owner.
- The host reads questions aloud, and you can answer by voice. Speech is turned into text on the device: nothing said is sent anywhere.
- At the end you choose which answers to share, then copy or save a text file for your own AI to turn into a plan.

Everything is in `index.html`. To release an update, change `VERSION` in `index.html` and `version.json` to the same new value; open pages then offer the update. There is no build step, no account and no API key.

Questions adapted from the Modern Wisdom Annual Review template. This is a personal project, not made or endorsed by Modern Wisdom. The Caprasimo and Figtree fonts are used under the SIL Open Font Licence.

## Voices

The hosts' lines are recordings in `voices/`, made with [Kokoro](https://github.com/hexgrad/kokoro) (Apache 2.0). They are computer-generated and copy no real person. Each file is named by a hash of the exact words it says, so a changed line is silent until it is recorded again. The titles that mention the year are recorded for the 2026, 2027 and 2028 reviews.

## Voice answers

`stt/1/` holds [Moonshine Tiny](https://github.com/moonshine-ai/moonshine) (English, MIT licence) and [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT licence). They download once, about 50 MB, the first time someone answers by voice. If you replace a model file, put it in a new folder and update `STT` in `index.html` and the cache name and sizes in the worker.

## Setup links

`android/` and `apple/` are short pages with setup steps for each kind of phone. Both lead to the same interview.
