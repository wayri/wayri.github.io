---
layout: wayricad-guide
title: "KiCad Trace Impedance and RLC Extraction | Trace RLC"
description: "Inspect routed KiCad traces, differential pairs, vias and reference planes. Use the saved PCB stackup to estimate impedance and section parasitics."
permalink: /wayricad/trace-rlc/
image: /assets/images/projects/wayricad-trace-rlc.png
tool: "Trace RLC"
lang: en
---
# KiCad Trace Impedance and RLC Extraction

Use **Trace RLC** when you need the electrical properties of an actual KiCad route. It follows saved copper between chosen endpoints and checks the stackup, conductor shape and reference-plane evidence section by section. Supported results include characteristic impedance, resistance, inductance and capacitance.

## First run in KiCad

1. Save the PCB and refill zones. Review copper thickness, dielectric thickness and permittivity in Board Setup.
2. Choose a routed path, its endpoint pads and the applicable reference geometry. Review the layer and tuning-profile evidence before accepting the model.
3. Inspect individual sections at transitions and plane gaps. For a differential pair, compare the pair impedance and section coverage. For a via, distinguish the traversed barrel from any residual stub.

[Open the Trace RLC user guide](https://github.com/wayri/WayriCAD/blob/develop/trace_impedance_plugin/ReadMe.md) · [Download or install through PCM](/wayricad/#install)

<figure>
  <a href="/assets/images/projects/wayricad-trace-rlc.png"><img src="/assets/images/projects/wayricad-trace-rlc.png" width="1180" height="760" alt="Trace RLC route and layer inspection on Berkeley Lab’s public Marble PCB"></a>
  <figcaption>Trace RLC on Berkeley Lab’s public Marble board.</figcaption>
</figure>

## Interpret the results

Use the section view to find where modeled impedance changes. A trace, via and plane result can have different modeling assumptions. Missing reference or discontinuity inputs leave affected terms unresolved. See the [method and limitations](https://github.com/wayri/WayriCAD/blob/develop/trace_impedance_plugin/ReadMe.md#solver-methods) before using extracted values in a separate circuit model.

[Quick SI](/wayricad/quick-si/) is the next step when the question is delay, reflections or the response of the combined routed channel.
