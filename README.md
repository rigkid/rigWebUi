# rigWebUi

Tiny, zero-dependency web UI library for [RigWorks](https://github.com/rigkid/RigWorks) documents.

![preview](preview.png)

Designed so **ESP32 AP web pages** (`RigKit/examples/example-esp32`), [**RigViewer**](https://github.com/rigkid/RigViewer), and [**RigPlayer**](https://github.com/rigkid/RigPlayer) speak the exact same `rig.ui.*` grammar with one cohesive look and an ~8 KB gzipped (unminified) flash footprint.

## What it ships

- `src/rig-ui.mjs` — zero-dependency ES module:
  - `mountRigUi(hostEl, source, adapter, opts)` — renders `rig.ui.panel`, `rig.ui.group` (nested, vertical/horizontal, collapsible), `rig.ui.control` (slider with inline editable number + `ArrowUp`/`ArrowDown` stepping + Ctrl/double-click to type, number, toggle, segmented/dropdown enum, color with editable `#hex` + optional alpha, text), and `rig.ui.action` (hiding unknown action ids when `adapter.hasAction` is set). Accepts either a raw RigWorks JSON document (`doc.entities`) or a pre-parsed Viewer/Player state.
  - `createDocumentAdapter(getDoc, { onCommit, onAction })` — binds a raw RigWorks JSON document directly (used by ESP32 over `/api/state` and `/api/action`).
  - `createUi(hostEl, { layout, theme })` — low-level imperative widget builder (`panel`, `group`, `slider`, `number`, `toggle`, `choice`, `color`, `text`, `passwordRow`, `button`, `separator`, `status`).
  - `mountPrefs(hostEl, prefs, { onPatch, onStaPass, onError })` — renders RigKit host preference sections (`/api/preferences`) with the same widgets.
  - `THEMES` / `setTheme(name, targetEl)` — optional built-in CSS themes (`"dark"`, `"light"`, `"imgui"`, `"amber"`).
- `src/rig-ui.css` — themeable stylesheet scoped under `.rui-*` with CSS custom properties (`--rui-*`), `[data-rui-theme="..."]` presets, and two layouts (`.rui-dock` for desktop floating panels, `.rui-flow` for responsive mobile / ESP32 AP pages). Override any `--rui-*` variable for custom host themes.

## Checks

```bash
npm test
npm run size
```
