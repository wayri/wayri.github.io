---
layout: webview-docs
title: "KiCad WebView JavaScript API Reference | Embed SDK 1.0"
heading: API reference
permalink: /kicad-webview/docs/api/
doc_section: api
description: "JavaScript and TypeScript API reference for @wayrisignals/kicad-webview: Viewer, ProjectViewer, linked views, BoM, Gerbers and saved analysis results."
---

This reference covers the self-hosted **KiCad WebView {{ site.data.webview_release.self_hosted }}** SDK and its stable **embed API 1.0**. Use ESM or the classic `KiCadWebView` global in ordinary web pages. See [API stability and upgrades](/kicad-webview/docs/api-stability/) for version and compatibility details.

```js
import { Viewer, EMBED_API_VERSION } from
  'https://wayri.github.io/assets/lib/kicad-webview/releases/{{ site.data.webview_release.self_hosted }}/kivi-viewer.js';
console.log(EMBED_API_VERSION); // '1.0'
```

No package manager is required. Types in this reference use TypeScript notation to explain the JavaScript inputs; they do not require a TypeScript build.

## Public exports

The table lists the full {{ site.data.webview_release.npm }} browser entry point. npm/CDN currently serve {{ site.data.webview_release.npm }}. The npm package also provides focused `/lite`, `/hierarchy`, `/bom`, `/results` and `/html` imports and experimental `/integrations` and `/slack` adapters.

| Export | Purpose and detailed contract |
| --- | --- |
| `BOMViewer`, `buildBOM`, `analyzeBoard`, `bomToCSV` | Saved BoM, board statistics and linked selection. [BoM and board data guide](/kicad-webview/docs/bom-analytics/). |
| `Viewer`, `KiCadViewer` | The same compact viewer class. [Construction, loading, inspection, cameras, layers, analysis and events](/kicad-webview/docs/api-viewer/#viewer). |
| `registerKiCadViewer` | Register the optional HTML custom element. [Signature and attributes](/kicad-webview/docs/api-viewer/#registerkicadviewer). |
| `ProjectViewer`, `AdvancedKiCadViewer` | The same two-pane project wrapper. [Methods, options and events](/kicad-webview/docs/api-project/#projectviewer). |
| `WorkspaceViewer`, `parseSimulationWorkbook`, `parseSimulationCSV` | [Unified viewer, workbook and plot tools](/kicad-webview/docs/workspace/). |
| `ViewerInset` | [Mount a contextual drawing inside a host-controlled panel](/kicad-webview/docs/panels-and-insets/). |
| `attachReviewPanel`, `parseReview` | [Mount and validate saved review comments](/kicad-webview/docs/api-utilities/#review-comments). |
| `EMBED_API_VERSION` | [Contract identifier](#embed-api-version). |
| `ViewerCarousel` | [Explicit, cancellable drawing presentations](/kicad-webview/docs/api-project/#viewercarousel). |
| `linkViewers` | [Saved-identity selection linking](/kicad-webview/docs/api-project/#linkviewers). |
| `captureViewState` | [Snapshot native views and exact source hashes](/kicad-webview/docs/api-project/#view-state). |
| `restoreViewState` | [Restore validated, source-matched views](/kicad-webview/docs/api-project/#view-state). |
| `validateViewState` | [Validate and copy a view-state object](/kicad-webview/docs/api-project/#view-state). |
| `createViewLink` | [Encode state in an HTTP(S) URL fragment](/kicad-webview/docs/api-project/#view-state). |
| `parseViewLink` | [Read an optional view-state fragment](/kicad-webview/docs/api-project/#view-state). |
| `DemoController` | [Scripted LEDs, displays, buttons, knobs and scoped keys](/kicad-webview/docs/api-utilities/#democontroller). |
| `ProjectTree` | [Interactive independent schematic hierarchy](/kicad-webview/docs/api-utilities/#hierarchy). |
| `buildProjectHierarchy` | [Build hierarchy data from saved source strings](/kicad-webview/docs/api-utilities/#hierarchy). |
| `loadProjectHierarchy` | [Load a bounded project hierarchy](/kicad-webview/docs/api-utilities/#hierarchy). |
| `hierarchyToSVG` | [Export a script-free hierarchy diagram](/kicad-webview/docs/api-utilities/#hierarchy). |
| `AltiumViewer` | [Opt-in online provider adapter](/kicad-webview/docs/api-utilities/#altiumviewer). |
| `isAltiumPath`, `parsePrjPcb`, `convertSchDoc`, `convertPcbDoc`, `convertAltiumFileSet` | Experimental local Altium import helpers. |
| `extractPowerTree`, `renderPowerTreePanel`, `powerTreeToSVG` | Extract, display and export a saved-board power-tree estimate. |
| `findDifferentialPair`, `parseBusSpecification`, `buildSchematicBusIndex` | Inspect saved differential-pair names and schematic bus data. |
| `readZip` | [Validated in-memory archive reader](/kicad-webview/docs/api-utilities/#archives-cam-and-analysis). |
| `parseManufacturing` | [Gerber/Excellon parser dispatch](/kicad-webview/docs/api-utilities/#archives-cam-and-analysis). |
| `parseAnalysis` | [Validate imported scalar fields](/kicad-webview/docs/api-utilities/#archives-cam-and-analysis). |
| `createStandaloneHTML` | [Generate a self-contained viewer document](/kicad-webview/docs/api-utilities/#standalone-html-module). |
| `analysisSourceHash` | [Hash the exact saved PCB text](/kicad-webview/docs/api-utilities/#archives-cam-and-analysis). |
| `WayriCADResultsViewer` | [Saved WayriCAD results: contract, source identity and display limits](/kicad-webview/docs/wayricad-results/). |
| `parseWayriCADResults` | [Saved WayriCAD results: contract, source identity and display limits](/kicad-webview/docs/wayricad-results/). |
| `classifyWayriCADSource` | [Saved WayriCAD results: contract, source identity and display limits](/kicad-webview/docs/wayricad-results/). |
| `getWayriCADSourceLinks` | [Saved WayriCAD results: contract, source identity and display limits](/kicad-webview/docs/wayricad-results/). |
| `createWayriCADSurface` | [Saved WayriCAD results: contract, source identity and display limits](/kicad-webview/docs/wayricad-results/). |
| `getWayriCADFrame` | [Saved WayriCAD results: contract, source identity and display limits](/kicad-webview/docs/wayricad-results/). |
| `probeWayriCADPlot` | [Saved WayriCAD results: contract, source identity and display limits](/kicad-webview/docs/wayricad-results/). |
| `getWayriCADPointHistory` | [Saved WayriCAD results: contract, source identity and display limits](/kicad-webview/docs/wayricad-results/). |

`createStandaloneHTML` is exported by the main entry and the separate [`/html` module](/kicad-webview/docs/api-utilities/#standalone-html-module).

## Embed API version

```ts
const EMBED_API_VERSION: '1.0'
```

This identifier tracks the stable core embed contract. Pin the SDK package version to reproduce a particular implementation. Check the relevant feature and browser requirements independently.

## Shared conventions

- Targets are a CSS selector or a browser `HTMLElement`. Give the mount a real height. A container can have one viewer owner; dispose it before reusing the container.
- Themes are `'light' | 'dark'`. Native drawing views are `'pcb' | 'schematic' | '3d' | 'manufacturing'`, subject to the loaded source kind.
- Saved drawing coordinates are millimetres. A 2D camera's zoom is CSS pixels per millimetre. 3D camera vectors are board-centred millimetres.
- Attach event listeners before loading. Events are native `CustomEvent`s; read their `detail` rather than DOM attributes.
- A successful asynchronous source operation returns `true`. Superseded or disposed work returns `false`; current failures reject and emit an error event. Check the return value as well as catching rejection.
- Use `AbortSignal` where offered. Cancelling work does not undo successful earlier steps in a multi-step presentation or restore operation.
- These APIs display saved designs and supplied results. They do not edit a native design, run native KiCad ERC/DRC, execute firmware or run an engineering solver.

## Release boundaries

The IRCA showcase uses a site-specific runtime for `modelsready`, `setDemoInteraction` and display anchor `faceSelection` / `minFaceAreaMm2`. These are outside the published SDK {{ site.data.webview_release.npm }}. See [release notes](/kicad-webview/docs/releases/) for published features and subsequent source improvements.

The downloadable release uses [MPL-2.0](/kicad-webview/docs/license/); commercial use and integration need no individual approval. Keep its notices and matching-source link when distributing builds. The [source repository](https://github.com/wayri/kicad-webview) is public; input designs and third-party dependencies have separate terms.
