---
layout: wayricad-guide
title: "KiCad PCB Thermal Simulation and 3D Heat Flow | QuickTherm"
description: "Model PCB hotspots, steady-state temperatures and transient heating in KiCad. Explore coupled 3D cross sections and thermal-via profiles with QuickTherm."
permalink: /wayricad/quicktherm/
image: /assets/images/projects/wayricad-quick-therm.png
tool: "QuickTherm"
lang: en
---
# KiCad PCB Thermal Simulation and 3D Heat Flow

Use **QuickTherm** to study board and component temperature from declared dissipations, material properties and cooling. The saved-board workflow supports steady and transient studies. **Coupled 3D** opens prepared tetrahedral meshes for temperature views and sections through the board.

## First run in KiCad

1. Identify the parts dissipating heat and enter their power. Review the path into the board and any package thermal resistance used for junction estimates.
2. Set ambient and cooling conditions, including any intentional fixed-temperature contacts. Review the stackup and the thermal construction assumptions.
3. Probe the hottest locations at steady state or review transient playback. Use a cross section or a separately modeled via profile to see temperatures through depth.

[Open the QuickTherm user guide](https://github.com/wayri/WayriCAD/blob/develop/quick_therm_plugin/QUICK_THERM_USER_GUIDE.md) · [Download or install through PCM](/wayricad/#install)

<figure>
  <a href="/assets/images/projects/wayricad-quick-therm.png"><img src="/assets/images/projects/wayricad-quick-therm.png" width="1460" height="810" alt="QuickTherm 3D temperature field for a generated PCB demonstration"></a>
  <figcaption>QuickTherm computed demonstration using declared heat sources and cooling.</figcaption>
</figure>

## Interpret the results

A detailed circular through-via study can include the barrel, annular lands, fill and caps. Review its local boundaries before comparing it with the board field. Predicted temperatures depend on those inputs and mesh refinement.

[Quick PI](/wayricad/quick-pi/) can help estimate copper losses for a separately reviewed thermal study.
