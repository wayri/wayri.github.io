---
layout: webview-docs
title: KiCad WebView documentation
description: KiCad WebView setup, npm installation, direct browser scripts and versioned API reference.
permalink: /kicad-webview/docs/
doc_section: overview
---

KiCad WebView is a browser library for read-only inspection of saved electronics designs. Embed a drawing, open a project workspace, or export a design and viewer into one HTML file. A static HTTPS host is enough; visitors need no npm or Node.js runtime. KiCad WebView is **free to use, including commercially, under MPL-2.0**. Paid help with embedding, customization, maintenance, or support is optional; you do not need to buy services to use the library. See [licensing and optional support](/kicad-webview/docs/license/).

The current self-hosted **{{ site.data.webview_release.self_hosted }} SDK** and npm/CDN **{{ site.data.webview_release.npm }} package** are available. The self-hosted SDK adds the [single-ribbon workspace and live preview](/kicad-webview/docs/workspace/). Both builds support portable HTML reviews, linked views and saved-result overlays. [Compare PCB viewer benchmarks](/kicad-webview/docs/performance/#layout-comparison) or [see Jumperless 3D zoom and pinch results](/kicad-webview/docs/performance/#benchmarks). [SDK release and matching source](https://github.com/wayri/kicad-webview/releases/tag/v{{ site.data.webview_release.self_hosted }}) · [Versioned files and checksums](/assets/lib/kicad-webview/releases/{{ site.data.webview_release.self_hosted }}/RELEASE.json) · [npm/CDN source](https://github.com/wayri/kicad-webview/tree/v{{ site.data.webview_release.npm }}). [Use a direct script, browser module or npm package](/kicad-webview/docs/quick-start/). The historical **0.1.0-beta.2 SDK** remains archived with its [release manifest](/assets/lib/kicad-webview/releases/0.1.0-beta.2/RELEASE.json) and [matching source](https://github.com/wayri/kicad-webview/tree/v0.1.0-beta.2).

## Stable core embed API 1.0

The published SDK **{{ site.data.webview_release.npm }}** implements the stable core embed API **1.0**. Use the [API reference](/kicad-webview/docs/api/) for ESM, classic scripts and runtime options. See [stability and upgrades](/kicad-webview/docs/api-stability/) for saved views, version checks and compatibility aliases.

Net and pad cross-selection preserve the 3D camera; explicit part selection still frames the part. Cleaner copper-depth smoothing and selected-net gold vias make assembled and expanded Dim views easier to read. [Try Photoreal Fast](/assets/demos/photoreal-fast.html) or [read the release evidence](/kicad-webview/docs/releases/).

<span id="080-keep-detail-linked-to-the-design"></span>

## Keep detail linked to the design

Resizable Properties, contextual previews, shared field palettes, explicit variables, bounded numeric expressions and horizontal tables are released in the matching SDK. [Try the drawing demo](/assets/demos/drawing-fidelity.html), [inspect a linked preview](/kicad-webview/docs/panels-and-insets/) or [read the release evidence](/kicad-webview/docs/releases/).

## WayriCAD results on the 3D board

Open saved Quick PI fields, Quick SI curves and QuickTherm frames beside their matching PCB. Introduced in self-hosted 0.4.0 and retained in the current SDK, exact source hashes gate native 2D/3D PCB registration. Choose a saved result layer, link field probes with board selections and inspect recorded thermal frames. Exported names/UUIDs enable supported net/route cross-highlighting. The independent 3D field scene remains available separately; unsupported elevation or placement stays explicit. [Try the demo](/assets/demos/wayricad-results.html) or [read the integration guide and limits](/kicad-webview/docs/wayricad-results/). No solver runs in the browser.

## Inspection controls introduced in 0.2.1

Choose dim, bright or isolated highlights with source or accent colors; search saved layers and use PCB focus/fit/restore; select 3D copper layers and navigate layers per project pane. Mobile integrations reuse parsing, avoid unchanged toolbar rebuilding and suspend off-screen 3D drawing. Initial settings also carry into custom elements, viewer URLs and self-contained HTML exports. [Read the release notes and measurement limits](/kicad-webview/docs/releases/), or [try the released controls](/assets/demos/embed.html?example=olimex&view=pcb&theme=dark).

## Choose a starting point

| Your goal | Start here |
| --- | --- |
| Explore saved parts and board statistics | [BoM and board data](/kicad-webview/docs/bom-analytics/) |
| Bring WayriCAD results into a webpage | [WayriCAD results](/kicad-webview/docs/wayricad-results/) |
| See the latest improvements | [What’s new & releases](/kicad-webview/docs/releases/) |
| Embed a PCB on GitHub Pages or a static website | [Copy a working HTML example](/kicad-webview/docs/quick-start/#github-pages) |
| Choose between WebView, KiCanvas, Prism and Huaqiu | [Compare KiCad viewers by workflow](/kicad-viewer/#compare-viewers) |
| Inspect a PCB, schematic, 3D board or fabrication files | [User guide](/kicad-webview/docs/user-guide/) |
| Integrate the library into an application | [API & exports](/kicad-webview/docs/api/) |
| Link views, present a design or drive a virtual display | [Examples](/kicad-webview/docs/examples/) |
| Attach a virtual screen, LED, button or knob to 3D geometry | [Interactive models & displays](/kicad-webview/docs/model-interaction/) |
| Host files, configure an iframe or understand platform limits | [Hosting & integrations](/kicad-webview/docs/hosting/) |
| Resolve a blank view, model warning or blocked source | [Troubleshooting](/kicad-webview/docs/troubleshooting/) |
| Check licensing and identify the supplied files | [License & release files](/kicad-webview/docs/license/) |

## What the viewer does

The release reads supported saved KiCad schematics and PCB layouts, provides PCB/3D inspection, navigates listed project files and hierarchy, and displays supported Gerber/Excellon fabrication geometry. It can show externally calculated analysis data when that data matches the loaded source. A separate beta Altium adapter mounts an external online provider for an authorized public archive URL; it does not parse native Altium files locally.

The API includes independent viewers, an advanced project workspace, saved-identity selection links, source-bound view URLs, presentation carousels, a project-tree diagram and caller-scripted virtual controls. See the [complete public export inventory](/kicad-webview/docs/api/).

## What a rendered view establishes

The display represents saved source data within the renderer’s supported scope. It does **not** run native KiCad, edit the design, execute firmware, perform ERC/DRC, certify manufacturing readiness or solve electrical, thermal or electromagnetic models. Missing models can become labelled stand-ins. A calculated overlay must retain its own assumptions, source identity and validation evidence.

The current [IRCA product demonstrations](/kicad-webview/) and [capability demos](/kicad-webview/#capability-demos) use a separately maintained site bundle. They include later features such as continuous FEM triangle overlays and the focused display interaction mode. Their presence on the site does not add those APIs to this immutable release. Follow the release-specific signatures here.

## Availability and permission

Use a [classic script or ES module](/kicad-webview/docs/quick-start/), or open the [browser-only HTML exporter](/assets/demos/export.html). The [historical beta.2 ZIP](/assets/lib/kicad-webview/downloads/kicad-webview-0.1.0-beta.2.zip) is also available. The public [npm package](https://www.npmjs.com/package/@wayrisignals/kicad-webview) is available as **{{ site.data.webview_release.npm }}**. [Direct CDN examples](/kicad-webview/docs/quick-start/#classic-script) need no Node.js or npm installation. The npm package excludes legacy board fixtures and fixture-backed demo pages.

The owner-authored software in this release is open source under **MPL-2.0**. Commercial use and integration do not need individual approval. Preserve license notices and provide the matching covered source as required when distributing builds. Design files and third-party components retain their separate terms. Read [License & release files](/kicad-webview/docs/license/) and [Acknowledgements](/kicad-webview/docs/acknowledgements/).



[Try the KERO linked schematic, PCB and 3D workspace](/kicad-webview/docs/source-preview/). Stable npm/CDN: {{ site.data.webview_release.npm }}.
