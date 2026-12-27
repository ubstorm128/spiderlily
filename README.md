# Lycoris Radiata

An interactive 3D WebGL / Three.js red spider lily (*Lycoris radiata*) meadow woven from **22,000 instanced text particles** displaying *"I love you"* across **117 languages**.

## Features

- **117-Language Glyph Atlas** ([languageData.json](languageData.json), [wordShaders.js](wordShaders.js)) — Dynamically renders all 117 phrases onto a multi-script Canvas 2D texture atlas mapped onto instanced billboarded quads.
- **Parametric Red Spider Lily Field** ([petalCoordinates.js](petalCoordinates.js)) — Generates 22,000 positioned particles across:
  - A central hero bloom sculpted from 26 interlocking 3D oval, elliptical, and circular ribbon loops, subtle golden-amber core pollen flecks, a slender mossy-emerald stem, and 48 multi-tier sweeping stamens with glowing anther tips.
  - 14 surrounding foreground and midground blooms wrapping around the hero with receding depth.
- **Dual-Pass GLSL Rendering** ([main.js](main.js), [wordShaders.js](wordShaders.js)) — Renders stems in a `NormalBlending` pass (preventing red/green additive yellow blowout) beneath an `AdditiveBlending` pass for glowing crimson petals, filament curves, and pinpoint anther tips.
- **Interactive Controls & Code Drawer** ([index.html](index.html), [styles.css](styles.css)) — Orbit/zoom freely into the petals to read each script, switch between `Hero`, `Macro`, and `Field` camera presets, toggle auto-orbit, toggle background audio (`M`), hide the HUD (`H`), or inspect `languageData.json`, `petalCoordinates.js`, and `wordShaders.js` inside the built-in `</> Code` drawer.
- **Background Audio** ([fool.mp3](fool.mp3)) — Looping ambient soundtrack with smooth fade-in and automatic playback unlock on first interaction.

## Open this link on your Browser
**https://ubstorm128.github.io/spiderlily/index.html**

## Run Locally?

Zero build step required — serve the directory with any static HTTP server:

```bash
python -m http.server 4173 --bind 127.0.0.1
```

Then open **http://127.0.0.1:4173** in your browser.

## Project Structure

```
.
├── index.html           # Viewport markup, Three.js import map, HUD & code drawer
├── styles.css           # Dark obsidian styling, glass controls, syntax highlighting
├── main.js              # Three.js scene, OrbitControls, dual-pass meshes & camera presets
├── languageData.json    # 117 language entries ("lang" + "text")
├── petalCoordinates.js  # Parametric 3D spider lily field generator (22,000 particles)
├── wordShaders.js       # Canvas 2D phrase atlas & custom GLSL vertex/fragment shaders
└── fool.mp3             # Looping background audio track
```
