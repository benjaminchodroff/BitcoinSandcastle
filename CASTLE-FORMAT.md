# Castle files, version 1

A castle file holds one sandcastle. The game writes one with **More → Export** and reads one with **More → Import**. Any other tool may make them too.

- It is JSON, in UTF-8, at most 2 MB. The usual file name ends in `.sandcastle.json`.
- [`castle.schema.json`](castle.schema.json) is the machine-readable version of this page.
- [`examples/pyramid.mjs`](examples/pyramid.mjs) makes a castle in a few lines, using nothing from the game. Its result is [`examples/pyramid.sandcastle.json`](examples/pyramid.sandcastle.json).
- To check a file exactly as the game does: `npm run check -- my-castle.sandcastle.json`

## A tiny castle

One red grain, in the middle of the plot:

```json
{
  "format": "bitcoin-sandcastle",
  "version": 1,
  "name": "One Grain",
  "size": [48, 48, 56],
  "kinds": [{ "colour": "red", "grain": "fine", "wet": 0.5, "packed": "firm" }],
  "cells": [[1176, 0], [1, 1]]
}
```

## Fields

| Field | Needed | What it is |
|---|---|---|
| `format` | yes | Always `"bitcoin-sandcastle"` |
| `version` | yes | `1` |
| `name` | no | Letters and digits of any language, with single spaces between words. At most 24 characters, in Unicode NFC; the game keeps the first 20. No punctuation or emoji. `""` means no name |
| `size` | yes | Always `[48, 48, 56]`: cells along x, along y, and up |
| `kinds` | yes | The kinds of sand used, 1 to 400 of them |
| `cells` | yes | The sand above the beach |
| `below` | no | The beach under the plot. Only needed if someone has dug into it |

### Kinds of sand

| Field | Values | If left out |
|---|---|---|
| `colour` | `yellow`, `white`, `red`, `black`, or `beach` (the colour of the beach it stands on) | must be given |
| `grain` | `fine`, `coarse` | `fine` |
| `wet` | 0 (dry) to 1 (soaked). The game writes steps of 1/8 | 0.5 |
| `packed` | `loose`, `firm` (from a bucket or stencil), `hard` (patted), `drip` (dribbled) | `firm` |

### Cells

The plot is a grid, 48 cells by 48 cells, and 56 high. Each cell is empty or holds one grain. Cells are listed one row at a time: x runs fastest, then y, then z. So the cell at (x, y, z) is number `z × 2304 + y × 48 + x`, counting from 0.

- **x** runs from the Left side (0) to the Right side (47).
- **y** runs from the Back, nearest the sea (0), to the Front (47).
- **z** runs from the first layer on the beach (0) up to 55. One painted layer in the game is two cells.

They are written as runs: `[how many, which kind]`. Kind `0` is empty, `1` is the first entry in `kinds`, `2` the second, and so on. Runs may cross from one row or layer to the next. Together they may cover at most 129,024 cells. Anything after the last run is empty.

### Below

Written like `cells`, for the 8 layers of beach under the plot, from the deepest layer up. It must cover all 18,432 cells. Untouched beach is the kind `beach`; a hole is `0`. Leave the field out if nobody has dug.

## What the game accepts

A file is refused, with a reason, if any rule above is broken. Nothing in the plot changes when that happens. There must also be at least one grain, unless `below` is given.

**The sand still obeys the game.** A file can describe anything that fits the grid, but as soon as it is on a plot, dry sand slumps, overhangs fall and towers that are too heavy crack. The check tool shows what is left after 30 seconds. Good building sand is `wet` 0.5, `firm` or `hard`.

A file changes only the castle and its name. It holds nothing about who made it, which plot it stood on, or any payment. It cannot be imported into a castle that is finished.

## New versions

- **Small additions** keep the same version. So readers must ignore fields they do not know, and a file must still make sense without them.
- **Anything an older reader would get wrong** (a new colour, another grid size) raises `version`. The game refuses versions newer than its own and says so.
- **Every version stays readable for good.** `tests/castles` holds files of each version, and publishing stops if one no longer opens whole.

This is not the short text the game keeps on the phone, which is private to the game and may change. See `js/build/sand.js`.
