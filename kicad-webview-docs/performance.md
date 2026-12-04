---
layout: webview-docs
title: "KiCad WebView 3D performance benchmarks"
description: "Compare Jumperless V5 3D wheel zoom and mobile pinch frame gaps in KiCad WebView 1.2.7, with GND selected and browser memory measured."
permalink: /kicad-webview/docs/performance/
doc_section: performance
---

{% include webview-jumperless-benchmarks.html %}

## What changed in 1.2.7

Dense, dimmed net inspection uses direct rendering and releases inactive post-processing buffers. A temporary 160,000-pixel drawing buffer limits raster work during zoom. Offscreen rigid highlight geometry is culled, while the net selection stays active. After the gesture, the viewer restores the saved geometry and full viewport resolution. Clearing the selection restores the configured post-processing preset.

## How to read the numbers

The paired tests compared 1.2.7 against the preceding local candidate with the first motion preview already enabled. Each series used the same saved Jumperless V5 board, the GND net, and the same desktop GPU. The desktop viewport was 1100 × 750 at DPR 1. The emulated touch viewport was 390 × 844 at DPR 2. The p95 frame gap describes the time between browser animation frames during input. The worst-trial figure compares the slowest trial’s p95 in each series.

The heap figure describes JavaScript heap after garbage collection. Peak process and GPU memory are outside that measurement. See the [versioned benchmark record](https://github.com/wayri/kicad-webview/blob/v1.2.7/docs/RENDERER-COMPARISON.md) for board revisions, renderer comparisons and the earlier tests.

[Try Jumperless with GND highlighted](/assets/demos/jumperless.html) · [See the WebView release notes](/kicad-webview/docs/releases/) · [Embed with a direct CDN script](/kicad-webview/docs/quick-start/)
