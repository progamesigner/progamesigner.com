---
project: bragi
lang: en
summary: "A phone-first narrator for board games. Photograph a script, fix the text, and it reads each passage aloud, then waits for the host."
role: Design, build, operate
diagram:
  caption: From photo to narration
  steps:
    - { label: Photo, detail: "A script or card, taken on the phone" }
    - { label: Gemini OCR, detail: "Text becomes an editable draft" }
    - { label: Proofread, detail: "The host fixes mistakes before anyone hears them" }
    - { label: Narrate, detail: "Gemini TTS reads one passage, then waits" }
facts:
  - { value: "7", label: interface languages }
  - { value: "30", label: narration voices }
  - { value: "346", label: end-to-end tests }
  - { value: "0", label: "scripts, images or audio kept on Bragi's own server" }
---

## Problem

Story-driven board games ask one player to read long passages aloud while also running the table. The host loses the flow, and everyone else waits.

## Constraints

One person, one phone, at the table. No user accounts and no full game-master platform.

Sign-in takes a one-time code that the administrator sets up, so a visitor to the live site sees only the sign-in screen.

Bragi's server keeps no scripts, images or audio, and its logs leave out images, scripts and credentials. The draft stays in the browser on the device. Google keeps each uploaded photo in Gemini Files for 48 hours, and clearing the draft in Bragi does not delete it there.

## How it works

Take a photo of a script or card. The phone rotates and compresses the image, and Gemini turns it into an editable draft, so mistakes are fixed before anyone hears them.

Bragi splits the text into passages and notes a tone for each one, which the host can change. After every passage it stops and waits for the host to continue.

## Decisions

- Pause after every passage: the host stays in control of pacing, which matters more than hands-free playback.
- A pronunciation fix changes only what is spoken. The text on screen stays as written.
- Voice previews are generated ahead of time, one for each of the 30 voices in each of the 7 languages, so a tap plays at once without calling Gemini.

## Outcome

Three releases shipped in October 2026: v1.0.0 on the 8th, v1.1.0 on the 10th and v1.2.0 on the 11th. The v1.1.0 release was verified on real iOS Safari and Android Chrome devices. The live site runs on Cloudflare Workers.
