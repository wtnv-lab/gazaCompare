# Gaza Damage Analysis

[日本語](README.md) | **English**

This project uses satellite data to compare changes in Gaza's urban areas and farmland through maps and area charts. It analyzes and visualizes land cover from Sentinel-2 optical imagery and Dynamic World, alongside changes in Sentinel-1 SAR (synthetic aperture radar) backscatter, using **Google Earth Engine (GEE)**.

**[Open the public app in English](https://hiroshimaarchive.projects.earthengine.app/view/gazaanalysis#lang=en;)**

[Public GEE Apps Gallery](https://hiroshimaarchive.projects.earthengine.app/)

Compare the pre-war period in 2023, the period following the October 2025 ceasefire, and autumn 2026, from the whole Gaza Strip to individual cities and neighborhoods. The app helps identify the extent of change and locations for further examination alongside reporting and testimony from the ground. Satellite data alone cannot establish rubble quantities, building safety, or the recovery of people's lives.

## Article and television report

Analysis using this project was featured on Nippon Television's *news every.* on December 9, 2026.

- **note article (Japanese):** [Reading Gaza's changes and the Yellow Line through satellite data — Watanave Laboratory](https://note.com/hwtnv/n/nf1d13fcba64a), published December 10, 2026.
- **YouTube report (Japanese):** [Gaza: A family of 11 living in a house on the verge of collapse, three years after the start of large-scale attacks — every. Special Report](https://www.youtube.com/watch?v=0xsgG1HvLac). [The satellite analysis begins at 05:17.](https://www.youtube.com/watch?v=0xsgG1HvLac&t=317)

The article uses screenshots from the public app to discuss changes in land cover across Gaza, changes around the Yellow Line, and SAR and seasonal vegetation comparisons not covered in the broadcast. A decrease in brown areas and an increase in gray areas describe changes in classification; they do not directly measure rubble removal or the recovery of residents' lives. The analytical conditions and limits of interpretation are explained below and in the [methodology (Japanese)](docs/LAND_COVER_METHOD.md).

## Using the app

Use the **日本語 / English** selector at the top of the interface to switch languages. The selected location, indicator, map position, and display settings are retained. Switching languages does not recalculate statistics; existing charts are translated using the same values.

1. Open the [public app in English](https://hiroshimaarchive.projects.earthengine.app/view/gazaanalysis#lang=en;). It initially shows the whole Gaza Strip in land-cover mode.
2. Select a location and indicator in the left panel. Locations include Gaza City, Deir al-Balah, Jabalia, Khan Younis, and Rafah.
3. Choose which periods to show in the map display controls. One map fills the map area; two or three maps share it equally. Map positions and zoom levels are linked.
4. Switch the background to Sentinel-2 optical imagery and adjust transparency to compare the classification or SAR overlays with optical imagery. Transparency of 0% is fully opaque; 100% is fully transparent.
5. Press the statistics button when you need numerical results. The app displays area charts and the conditions used for the calculation.

Panning, zooming, changing the number of maps, changing the background, and adjusting transparency do not recalculate areas. Statistics cover the selected whole Gaza Strip or a predefined area around an individual location, rather than the current map viewport.

The 20 m analysis display shows results on the same fixed grid used for area calculations. The normal map is an overview evaluated at the display scale, so its visible colored areas do not correspond exactly to the calculated values. Further explanations are available in the app's methods, limitations, and sources panel.

### The three comparison periods

| Map | Period | Standard Sentinel-2 compositing window (UTC; end time excluded) |
| --- | --- | --- |
| Left | Pre-war (T0) | 2023-09-13 00:00 to 2023-10-07 00:00 |
| Center | After the ceasefire took effect (T1) | 2025-10-10 09:00 to 2025-11-03 09:00 |
| Right | Latest (T2) | 2026-10-19 00:00 to 2026-11-12 00:00 |

Each period is a composite of multiple days after cloud and quality filtering, not a photograph from a single day or the instant the ceasefire took effect. **“Latest” is a fixed setting with a cutoff of November 12, 2026; it does not update automatically.**

Standard difference views compare T0→T1 in the center and T1→T2 on the right. Seasonal vegetation change, long-term SAR change, and post-ceasefire change use their own reference and evaluation windows. Actual SAR acquisition dates and the periods for each mode are documented in the [methodology (Japanese)](docs/LAND_COVER_METHOD.md).

## What the app compares

### Land cover and optical imagery

Land cover combines the Sentinel-2 vegetation index (NDVI) with Dynamic World class probabilities. Maps and stacked charts use the following four display categories. The table follows the top-to-bottom order of the legend and chart stacks.

| Display category | Color | Interpretation |
| --- | --- | --- |
| Built surfaces (buildings, roads, etc.) | Gray-beige `#c9c3b8` | Areas meeting the built-surface classification conditions. This does not establish that buildings remain intact or that recovery has occurred. |
| Water | Light blue `#409db5` | Areas meeting the water classification conditions. |
| Bare ground / rubble / unclassified | Brown `#c46d3b` | A combined display of bare-like surfaces and uncertain classifications. Soil, sand, and rubble are not distinguished. |
| Vegetation | Green `#25854c` | Areas with NDVI at or above the threshold. These are not direct boundaries of tree canopies or agricultural parcels. |

**The entire brown category must not be interpreted as rubble area, destroyed area, or uninhabitable area.** Dynamic World has no dedicated rubble class. Brown includes locations with observations but insufficient evidence to assign a class. It is distinct from the dark gray used for insufficient observations.

Built-surface and bare-like classifications use Sentinel-2 and Dynamic World data from matching observation days. In addition to a mean class probability of at least 0.60, they require daily support on at least two days and on at least two-thirds of valid days. Pixels that do not meet these conditions and do not qualify as vegetation or water are retained internally as uncertain. These are provisional, conservative settings for this implementation, not a guarantee of classification accuracy in Gaza.

The newly bare ground / rubble mode highlights in red locations that changed from vegetation, built surfaces, or water to the bare-like class, restricted to locations with a resolved class in both periods. Transitions involving uncertain classifications are treated separately. Newly classified area is neither net increase nor rubble production; areas leaving the category must also be considered.

Switch to the natural-color composite or optical background to compare the classification with Sentinel-2 RGB imagery.

### Comparing changes with SAR

SAR measures the strength of radar signals returned from the surface. Its indicators are calculated separately from optical land cover and can be overlaid for comparison.

| Indicator | Comparison |
| --- | --- |
| SAR difference (12-day pairs) | Composites two acquisitions 12 days apart from the same satellite and orbit within each period, then displays the VV backscatter difference between periods. |
| SAR change (long-term reference) | Uses the pre-war year as a reference and displays change candidates supported by multiple observations within separate 60-day windows after the ceasefire and in the latest period. |
| Post-ceasefire change | Displays the direct VV difference between the post-ceasefire and latest 60-day windows, alongside transitions in candidates defined against the pre-war reference. |
| SAR difference + land-cover change | Overlays red outlines for VV changes of +3 dB or more and blue outlines for changes of −3 dB or less on colors showing the land-cover class after a change and brown areas of uncertainty. |
| SAR Urban + cover change | Overlays outlines of the class after a land-cover change, together with brown outlines that include uncertain classifications, on a SAR Urban RGB display combining VV and VH. |
| SAR Urban difference + cover change | Overlays dark purple outlines of differences in the Urban display on colors showing the land-cover class after a change and brown areas of uncertainty. Increases and decreases are not distinguished. |

Backscatter increases and decreases can reflect building geometry and orientation, surface roughness, moisture, and other factors. **Red and blue cannot be directly equated with destruction, clearance, or recovery.** Differences between Sentinel-1A and Sentinel-1D have not been corrected. The app uses GRD intensity data; it does not analyze phase or coherence.

SAR Urban enhances the backscatter display. It is not a classification of buildings or rubble, nor a measure of height. The charts in both Urban modes summarize **the land-cover class after a change × VV difference** within the area where both periods have resolved classifications. They do not report areas by Urban RGB color or the area enclosed by the Urban difference outlines.

### Seasonal vegetation change

The app compares NDVI decreases and increases against the same calendar period in 2017–2022. Within a dedicated 48-day window, it selects the two distinct days with the highest clear-sky quality scores for each pixel. Historical reference values use the same procedure and require valid observations in at least four years.

This view accounts for seasonal timing when examining vegetation change. It still includes the effects of rainfall, cultivation, irrigation, and other factors. An NDVI decline alone cannot attribute change to an attack, and the percentage of decline cannot be treated as the percentage of farmland lost.

### Comparing areas around the Yellow Line

Enable the IDF control-area overlay dated 2026/10/12 in the map display controls to show a pale yellow fill with a yellow outline. The region is approximately traced from a supplied Al Jazeera / AJ Labs reference graphic. It is off by default and its opacity is independent of the indicator transparency control.

The same reference region is shown across all three periods. It is not a verified record of control at each period or the precise current boundary. **The region is not used for classification or area calculations, and the app does not calculate change rates inside versus outside it.** See the [tracing record (Japanese)](docs/CONTROL_AREA_TRACE.md) for georeferencing and positional limitations.

## Understanding areas and comparison conditions

- Land-cover areas are calculated on a fixed 20 m grid in EPSG:32636, within the common area where all three periods meet the optical observation requirements. They are weighted by the non-water fraction from ESA WorldCover 2021; areas mapped as water in 2021 are excluded from the analysis population.
- Each individual location uses the intersection of a circle centered on that location with the Gaza boundary. The radius is 3.5 km for Gaza City and Deir al-Balah, and 1 km for the other six locations. The circles themselves are not displayed on the map.
- SAR-only modes, combined optical/SAR views, and seasonal vegetation analysis use different spatial populations, denominators, weights, and periods. Areas from different indicators cannot be compared as equivalent measures of damage.
- The app distinguishes insufficient observations, uncertain classification despite available observations, and zero change within a classifiable area. Change statistics separately report the area with resolved classes in both periods and the area involving uncertainty.
- The current statistics identifier is `land_cover_v3_consensus`. Conditions differ from `land_cover_v2` and from earlier results calculated with smaller location radii. Recalculate all periods using the same method and extent before comparing results.

Observation selection, classification rules, area denominators, missing data, and output fields are documented in the [methodology (Japanese)](docs/LAND_COVER_METHOD.md). Independent validation of classification accuracy and area error using high-resolution imagery or other reference data has not been carried out. The app does not measure rubble weight or volume, or changes in terrain elevation.

## Running and checking the code

The source for the current app is **[app/gaza_sentinel_land_cover.js](app/gaza_sentinel_land_cover.js)**.

1. Open the [GEE Code Editor](https://code.earthengine.google.com/) and select a Google Cloud project with Earth Engine access.
2. Paste the full contents of `app/gaza_sentinel_land_cover.js` and press **Run**.
3. Select a location and indicator as in the public app, then calculate statistics when needed. The Code Editor also prints statistical values to its Console.

The app runs as a single JavaScript file. Its default settings require no private assets, npm dependencies, or build step. The current version outputs results to the UI and Console; it does not provide CSV or GeoTIFF Export functions. Updates to GitHub are not automatically deployed to the public GEE app.

Use the following commands for local checks:

```bash
node --check app/gaza_sentinel_land_cover.js
node --check app/gaza_sentinel_three_epochs.js
node tests/land_cover_logic.test.js
node tests/land_cover_i18n.test.js
git diff --check
```

Syntax checks and local tests are distinct from checks of rendering, aggregation, and memory limits in GEE. The application relies on GEE's `ee`, `ui`, and related APIs and is not designed to run directly in Node.js. The [GEE acceptance record (Japanese)](docs/GEE_ACCEPTANCE.md) distinguishes implementation versions, completed checks, and outstanding checks. Verification of an older method is not treated as verification of the current method.

The earlier application, **[app/gaza_sentinel_three_epochs.js](app/gaza_sentinel_three_epochs.js)**, is retained with a January 2025 ceasefire reference. Its reference date, aggregation extent, and processing differ from the current app. Rendering, aggregation, and Export completion in the final integrated state of that earlier app remain unverified in GEE. Consult the [handoff document (Japanese)](docs/HANDOFF.md) when using it.

## Detailed documentation

| File | Contents |
| --- | --- |
| [Methodology (Japanese)](docs/LAND_COVER_METHOD.md) | Current observation periods, classification, SAR, aggregation, missing data, and incompatibility with older results |
| [Control-area tracing record (Japanese)](docs/CONTROL_AREA_TRACE.md) | Reference graphic, tracing method, and positional limitations |
| [Reference-region GeoJSON](data/provided_control_area_trace.geojson) | Coordinates and source information also embedded in the GEE script |
| [GEE acceptance record (Japanese)](docs/GEE_ACCEPTANCE.md) | Manual procedures, observed results, and outstanding checks |
| [Local tests](tests/land_cover_logic.test.js) | Classification rules, missing-data handling, and area consistency |
| [Development guidance (Japanese)](AGENTS.md) | Development and code-review rules |
| [Earlier-version handoff (Japanese)](docs/HANDOFF.md) and [initial development brief (Japanese)](docs/CODEX_START.md) | Specifications and development history of the application using the January 2025 reference |

## Data and credits

- **Image analysis and visualization:** Hidenori Watanave Laboratory, The University of Tokyo
- **Analysis platform:** [Google Earth Engine](https://earthengine.google.com/)
- **Satellite data:** Copernicus Sentinel-1 / Sentinel-2, covering 2017–2026 including the historical reference for seasonal comparisons.
- **Land-cover data:** [Dynamic World](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_DYNAMICWORLD_V1) (Google / National Geographic Society / World Resources Institute, CC BY 4.0)
- **Supporting datasets:** ESA WorldCover 2021, Google Cloud Score+, FAO GAUL 2015
- **SAR Urban display formula:** [Urban Areas Script](https://custom-scripts.sentinel-hub.com/custom-scripts/sentinel-1/urban_areas/) by Monja B. Šebela, applied here to GEE σ0 data.
- **Control-area reference graphic:** Al Jazeera / AJ Labs, approximately traced from the supplied graphic dated October 12, 2026.

Contains modified Copernicus Sentinel data (2017–2026)

This dataset is produced for the Dynamic World Project by Google in partnership with National Geographic Society and the World Resources Institute.

No public license has been specified for the source code. The code, datasets, and reference graphics have separate terms of use. Consult the [methodology (Japanese)](docs/LAND_COVER_METHOD.md), [tracing record (Japanese)](docs/CONTROL_AREA_TRACE.md), and the respective providers for data terms and attribution. Retain attribution notices, including those for background maps, when using images.
