---
layout: webview-docs
title: "Embed a KiCad PCB and 3D Viewer on GitHub Pages"
heading: "Embed a KiCad PCB on GitHub Pages"
description: "Publish an interactive KiCad schematic, PCB layout or 3D board on GitHub Pages. Copy a working HTML example with no Node.js, build step or rendering server."
permalink: /embed-kicad-on-github-pages/
doc_section: github-pages
---

Add a KiCad PCB viewer to GitHub Pages with a plain HTML file and the **KiCad WebView** JavaScript library. Visitors can zoom and inspect the layout, then switch to an interactive 3D board. The browser loads the saved design files from your static site.

[Try the interactive KERO Encoder example](/assets/demos/github-pages-kicad-embed.html) · <a href="/assets/demos/github-pages-kicad-embed.html" download="index.html">Download the example HTML</a>

## 1. Put the page and design in the same publishing folder

Save the example as `index.html` and put your board next to it under `designs/`. Use the root of your publishing branch or its `docs/` directory, depending on the repository’s Pages configuration.

```text
docs/
├── index.html
└── designs/
    └── board.kicad_pcb
```

Before publishing, make sure the design and any companion files are cleared for public viewing. A public Pages URL can expose the files directly. [Configure your publishing folder in GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-from-a-branch).

## 2. Load your board with a relative path

In the downloaded file, replace the KERO board URL with `./designs/board.kicad_pcb`. The relative path keeps the repository name in a project site such as `https://example.github.io/my-board/`. A path starting with `/` instead resolves from the account site’s root.

For a layout-only embed, the page can be as short as this:

```html
<div id="pcb" style="height: clamp(360px, 65vh, 720px)"></div>
<script src="https://wayri.github.io/assets/lib/kicad-webview/releases/{{ site.data.webview_release.self_hosted }}/kicad-webview.min.js"></script>
<script>
  const viewer = new KiCadWebView.Viewer('#pcb');
  viewer.load('./designs/board.kicad_pcb', { view: 'pcb' });
</script>
```

If you use Markdown on a platform that removes script tags, publish the HTML example as its own page and link to it. Sites that allow iframes can use the [iframe embed](/kicad-webview/docs/hosting/).

## 3. Add the files the viewer needs

| What you want to show | Saved input |
| --- | --- |
| PCB layout or 3D board | A `.kicad_pcb` file. To start in 3D, pass `{ view: '3d' }`. |
| Schematic and subsheets | A `.kicad_sch` file. Package subsheets with their saved relative paths in a project ZIP or manifest. |
| Schematic, layout, 3D and BoM together | A project ZIP or manifest with the [workspace viewer](/kicad-webview/docs/workspace/). |
| Fabrication drawings | Gerber layers and Excellon drill files, individually or in a supported ZIP. |

## When the embed is blank or lacks 3D detail

- **File not found.** Open the board URL directly, check the published folder and verify the filename’s case. Use the raw board file URL instead of a GitHub file-preview page.
- **Cross-origin request blocked.** Put the design next to the viewer page or use a file host that allows the page’s origin through CORS.
- **Board renders but components are approximate.** Include supported 3D assets with the project. The viewer can show stand-ins when the corresponding component models are missing.
- **JavaScript or WebGL unavailable.** Link to a static PCB image or drawing PDF alongside the interactive view, so the documentation remains useful.

KiCad WebView is a free, MPL-2.0 browser library maintained by Wayri for read-only inspection. For installation and API usage, see the [official WebView documentation](/kicad-webview/docs/). For a schematic-only embed, revision review or assembly guide, see the [KiCad viewer comparison](/kicad-viewer/#compare-viewers).
