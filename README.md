# FIRST NOTE: Badge Presentation Sprint

[![make.fun bounty](https://img.shields.io/badge/make.fun-bounty-7c3aed)](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52)
[![Built on make.fun](https://img.shields.io/badge/built%20on-make.fun-0ea5e9)](https://make.fun/r/mgwpv082)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Entry for the [FIRST NOTE: Badge Presentation Sprint](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52) bounty on [make.fun](https://make.fun/r/mgwpv082).

## What it is

A program that renders the **Detail Passport** profile screenshot for the
SYMPHONY Prelude **FIRST NOTE** badge: a gold-ringed stamp with a big quaver,
the name **HANSZY**, **Prelude Pass No 0042**, and the personal 8-note melody
**C – E – G – A – G – E – D – C** written out on a five-line staff with the
note names underneath — framed like a real Soundcheck profile page.

## How it works

`main.ts` draws the whole image pixel by pixel with pure Node stdlib:

- a small hand-written 5x7 bitmap font for all text (no downloaded fonts),
- hand-rolled canvas primitives (rects, circles, rings, ellipses, polygons),
- a from-scratch PNG encoder (zlib deflate + manual PNG chunks + CRC32).

No network, no files read, no secrets — deterministic output.

## Run

```sh
node main.ts
```

Writes `/output/entry.png` (1024x1024, well under the 1 MiB gate).

## The details in the image

| Detail | Value |
| --- | --- |
| Name | HANSZY |
| Prelude Pass | No 0042 |
| Personal melody | C – E – G – A – G – E – D – C |
| Badge | FIRST NOTE · EARNED |
| Program | SYMPHONY Prelude · Soundcheck · BNB Chain |

License: MIT.
