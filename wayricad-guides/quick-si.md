---
layout: wayricad-guide
title: "KiCad Signal Integrity and Return-Path Analysis | Quick SI"
description: "Check routed signal delay, return paths, differential timing and reflections in KiCad. Review termination and supported lossy channel models with Quick SI."
permalink: /wayricad/quick-si/
image: /assets/images/projects/wayricad-quick-si.png
tool: "Quick SI"
lang: en
---
# KiCad Signal Integrity and Return-Path Analysis

Use **Quick SI** to investigate whether routing, reference changes or termination could degrade a signal. Start with one routed signal and its real pins. The saved-board workflow supports deeper channel studies, while Native Live can refresh supported electrical checks after edits in KiCad 10.

## First run in KiCad

1. Set the source and receiver pads and verify the chosen path. Enter the source/load assumptions and edge timing.
2. Inspect reference layers and return-path transitions along the route. Review pair delay and skew where the route provides the required evidence.
3. For a lossy channel, review each line section and any explicit series component or via model. Identify unresolved sections before interpreting the frequency response.

[Open the Quick SI user guide](https://github.com/wayri/WayriCAD/blob/develop/signal_integrity_advisor_plugin/USER_GUIDE.md) · [Download or install through PCM](/wayricad/#install)

<figure>
  <a href="/assets/images/projects/wayricad-quick-si.png"><img src="/assets/images/projects/wayricad-quick-si.png" width="1300" height="900" alt="Quick SI PCB route inspection with driver and reflection controls"></a>
  <figcaption>Quick SI route screening with declared line and driver assumptions.</figcaption>
</figure>

## Interpret the results

Read delay, reflection and model coverage alongside the plots. A screened result depends on the supplied drivers, receivers and route model. An eye or an impedance plot does not establish protocol compliance.

Use [Trace RLC](/wayricad/trace-rlc/) to investigate the geometry, reference plane and parasitics of individual route sections.
