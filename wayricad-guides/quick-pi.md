---
layout: wayricad-guide
title: "KiCad PCB Voltage Drop and Power Integrity | Quick PI"
description: "Run PCB DC voltage-drop, current-density and copper-loss studies in KiCad. Set source and load pads, inspect the return path and review power-delivery results."
permalink: /wayricad/quick-pi/
image: /assets/images/projects/wayricad-quick-pi.png
tool: "Quick PI"
lang: en
---
# KiCad PCB Voltage Drop and Power Integrity

Use **Quick PI** to find where a PCB power rail loses voltage or concentrates current. It uses saved traces, pads, vias and filled copper in supported DC models. Explicit source and load groups help when several pins on the same connector share a rail.

## First run in KiCad

1. Save the routed PCB and refill its zones. Choose a power rail and confirm the source and sink pads. Give independent loads separate sink groups.
2. Enter the supply voltage and load assumptions. Review return settings and any modeled series components before running.
3. Check load voltages, current-density hotspots and copper losses. Compare mesh levels and probe a constriction before drawing conclusions from a peak.

[Open the Quick PI user guide](https://github.com/wayri/WayriCAD/blob/develop/quick_pi_plugin/README.md) · [Download or install through PCM](/wayricad/#install)

<figure>
  <a href="/assets/images/projects/wayricad-quick-pi.png"><img src="/assets/images/projects/wayricad-quick-pi.png" width="1344" height="821" alt="Quick PI workspace showing saved PCB copper and source and load setup"></a>
  <figcaption>Quick PI setup on Berkeley Lab’s public Marble board. The preview shows input geometry.</figcaption>
</figure>

## Interpret the results

DC drop, AC impedance and transient power steps answer different questions. Review the stated material, return and load assumptions for each study. Where available, use the export to preserve inputs together with the result.

[Trace RLC](/wayricad/trace-rlc/) explains route-section parasitics. [QuickTherm](/wayricad/quicktherm/) follows a thermal study with separately reviewed losses and cooling inputs.
