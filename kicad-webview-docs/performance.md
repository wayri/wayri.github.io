---
layout: webview-docs
title: "KiCad PCB Viewer Benchmarks | WebView, KiCanvas and Prism"
description: "Compare PCB load time, zoom response, GPU draw time and RAM across KiCad WebView, KiCanvas, Huaqiu ECAD Viewer and KiCad Prism on three boards."
permalink: /kicad-webview/docs/performance/
doc_section: performance
---

{% assign matrix = site.data.webview_layout_benchmark %}
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Dataset",
  "@id": {{ '/kicad-webview/docs/performance/#layout-dataset' | absolute_url | jsonify }},
  "name": "KiCad PCB Layout viewer benchmark",
  "description": {{ page.description | jsonify }},
  "url": {{ '/kicad-webview/docs/performance/#layout-comparison' | absolute_url | jsonify }},
  "creator": {"@type": "Person", "name": {{ site.author | jsonify }}},
  "distribution": {
    "@type": "DataDownload",
    "encodingFormat": "application/json",
    "contentUrl": {{ matrix.raw | jsonify }}
  },
  "citation": {{ matrix.method | jsonify }}
}
</script>

{% include webview-layout-comparison.html %}

## Earlier measurements

### BoM import in 2.0.0

| Saved board | Parts | Baseline → 2.0.0 median BoM | Baseline → 2.0.0 median peak process RAM |
| --- | ---: | ---: | ---: |
| KERO Encoder | 79 | 29.4 → 26.2 ms | 60.0 → 57.3 MiB |
| Berkeley Lab Marble | 1,006 | 432.8 → 394.7 ms | 448.2 → 387.6 MiB |

Three alternating fresh Node.js processes per build loaded the same source. The serialized BoM reports matched. Peak process RAM includes the runtime and source input. Browser frame timing and GPU work are measured separately above. [Fixtures and method](https://github.com/wayri/kicad-webview/blob/v2.0.0/docs/WORKSPACE.md#bom-import-benchmark).

{% include webview-jumperless-benchmarks.html %}

### Historical 3D tests in 1.2.7

Dense, dimmed net inspection uses direct rendering and releases inactive post-processing buffers. A temporary 160,000-pixel drawing buffer limits raster work during zoom. Offscreen rigid highlight geometry is culled, while the net selection stays active. After the gesture, the viewer restores the saved geometry and full viewport resolution. Clearing the selection restores the configured post-processing preset.

## How to read the 3D numbers

The paired tests compared 1.2.7 against the preceding local candidate with the first motion preview already enabled. Each series used the same saved Jumperless V5 board, the GND net, and the same desktop GPU. The desktop viewport was 1100 × 750 at DPR 1. The emulated touch viewport was 390 × 844 at DPR 2. The p95 frame gap describes the time between browser animation frames during input. The worst-trial figure compares the slowest trial’s p95 in each series.

The heap figure describes JavaScript heap after garbage collection. Peak process and GPU memory are outside that measurement. See the [versioned benchmark record](https://github.com/wayri/kicad-webview/blob/v1.2.7/docs/RENDERER-COMPARISON.md) for board revisions, renderer comparisons and the earlier tests.

[Try Jumperless with GND highlighted](/assets/demos/jumperless.html) · [See the WebView release notes](/kicad-webview/docs/releases/) · [Embed with a direct CDN script](/kicad-webview/docs/quick-start/)
