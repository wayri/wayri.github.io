---
layout: webview-docs
title: "KiCad WebView Workspace | Live preview and simulation plots"
heading: Workspace and local preview
description: "Open KiCad schematic, PCB, 3D and BoM in one ribbon. Follow saved changes, control the camera and view simulation workbooks and CSV plots."
permalink: /kicad-webview/docs/workspace/
doc_section: workspace
---

KiCad WebView includes a single-ribbon workspace with Schematic, Layout, 3D and BoM. The drawing chooser opens listed sheets, boards, worksheets and manufacturing files. The properties panel stays compact and docks at the bottom on narrow screens. [Try the KERO workspace](/assets/lib/kicad-webview/releases/{{ site.data.webview_release.self_hosted }}/workspace.html).

## Start a local preview

From the matching source checkout with Node.js 22 or later, run the command below and open the printed localhost URL.

```sh
node scripts/workspace-preview.mjs /path/to/my-kicad-project
```

The server follows saves to the selected directory. The active drawing retains its camera on reload. To request a view change from a local tool, save a command such as `{"type":"tab","tab":"3d"}` to `.webview-view.json` in the project directory while the preview is open.

## Embed a workspace without Node.js

```html
<div id="design" style="height:70dvh;min-height:360px"></div>
<script type="module">
  import {WorkspaceViewer} from
    'https://cdn.jsdelivr.net/npm/@wayrisignals/kicad-webview@{{ site.data.webview_release.npm }}/dist/kivi-viewer.js';

  const viewer = new WorkspaceViewer('#design');
  if (await viewer.loadProject('./project.json')) {
    await viewer.applyViewCommand({type:'tab', tab:'3d'});
    await viewer.applyViewCommand({type:'camera3d', camera:'isometric'});
  }
</script>
```

A trusted host can call `refreshProject(manifest)` after a save notification and use `applyViewCommand` to select a view, adjust zoom or orbit, and open properties. The browser viewer can work with a static host. The local preview is the component that watches files.

## Simulation results

Open a modern JSON-format KiCad workbook or a plot CSV through **More**. A workbook provides saved commands, signals and measurements. CSV provides exported numeric samples. The plot shows a selectable real-valued trace on linear axes. A legacy workbook can be resaved from a recent KiCad release. The preview displays saved data without running a solver.

[Full workspace API, file coverage and command examples](https://github.com/wayri/kicad-webview/blob/main/docs/WORKSPACE.md) · [Measured BoM load and memory](/kicad-webview/docs/performance/#bom-import-in-200)
