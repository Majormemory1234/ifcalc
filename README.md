# IFCalc

A modern static rebuild of the old Flash "Intermittent Fasting Calculator" / `IFCalc.swf`.

The original SWF was a Flex 4 / ActionScript 3 application. This repository rebuilds the calculator as a dependency-free HTML/CSS/JavaScript site for GitHub Pages.

## Features

- Basic body metrics: imperial/metric conversion, BMR, TDEE, BMI, waist-to-height ratio, fat/LBM estimates.
- BMR formulas matching the SWF bytecode: Mifflin-St Jeor, Harris-Benedict, Katch-McArdle, average, simple multiplier, custom BMR.
- TDEE calculation modes: activity multiplier, simple multiplier, custom TDEE.
- Rest/workout calorie cycling presets from the original app.
- Protein presets and rest/workout macro splits with live gram/calorie/% calculations.
- Goal projection table with XML and CSV export text.
- Modern responsive UI, no Flash, no build step, no external CDN dependency.

## Local use

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 4173
```

Then open http://127.0.0.1:4173/.

## Test

```bash
npm test
```

## Provenance

The local SWF inspected during the rebuild was:

- File: `C:\Users\UnknownDevice11\Downloads\IFCalc.swf`
- SHA-256: `65f72ce5a365cd496e44b4113a6d0ee34790f39fbc8c3de83acdee80fec1b4d6`
- SWF: compressed Flash v10, Flex 4 application, 274,403 bytes compressed / 632,973 bytes uncompressed

See `docs/reverse-engineering-notes.md` for recovered formulas and implementation notes.
