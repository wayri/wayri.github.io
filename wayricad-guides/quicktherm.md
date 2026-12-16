---
layout: wayricad-guide
title: "KiCad PCB Thermal Simulation and 3D Heat Flow | QuickTherm"
description: "Model PCB hotspots, steady-state temperatures and transient heating in KiCad. Compare sealed air and vacuum cooling, thermal vias and 3D sections in QuickTherm."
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

## Where does the heat go in vacuum?
{: #enclosure }

On KiCad’s `complex_hierarchy` demo board, QuickTherm predicted **52.9 °C in sealed air** and **48.5 °C in vacuum with chassis contacts**. The second run added a conductive path to the chassis. The lower peak depends on that path.

1. Run a saved-board study. This example assigns U101 a 1 W load and 6 K/W package-to-board resistance.
2. Open **Enclosure** and choose **Sealed still air**. Use 25 °C walls, a 2 mm grid, two equivalent 35 µm copper planes and projected radiation. Run and toggle **AirSlice**.
3. Switch to **Vacuum + chassis** and give the two 5 mm contacts a combined conductance of 0.5 W/K. Keep the other settings. Use **Contacts** to inspect the candidate pair.

<figure>
  <a href="/assets/images/projects/wayricad-550-air.png"><img src="/assets/images/projects/wayricad-550-air.png" width="1280" height="860" loading="lazy" style="max-width:100%;height:auto" alt="Air temperature slice above U101 in the sealed enclosure"></a>
  <figcaption>Sealed air · 0.362 W leaves by convection and 0.638 W by radiation. The final heat imbalance was about 0.010 W.</figcaption>
</figure>

<figure>
  <a href="/assets/images/projects/wayricad-550-contact.png"><img src="/assets/images/projects/wayricad-550-contact.png" width="1280" height="860" loading="lazy" style="max-width:100%;height:auto" alt="Vacuum model showing the two contact heat flows and package hotspot"></a>
  <figcaption>Vacuum · The contacts carry 0.300 W and 0.326 W. Radiation accounts for 0.374 W. Each view has its own temperature scale.</figcaption>
</figure>

Check the heat balance and repeat with a finer grid. This steady estimate uses a single board cell through the thickness and simplified package shapes. It omits detailed traces, vias, STEP solids and heatsinks. Verify that the proposed contacts fit. Use **File → Save study and report** to keep the JSON and HTML for each run.

## Interpret the results

A detailed circular through-via study can include the barrel, annular lands, fill and caps. Review its local boundaries before comparing it with the board field. Predicted temperatures depend on those inputs and mesh refinement.

[Quick PI](/wayricad/quick-pi/) can help estimate copper losses for a separately reviewed thermal study.
