/*
 * Gaza / Sentinel-1 + Sentinel-2 / three observation windows
 * Google Earth Engine Code Editor JavaScript (ES5). Prepared 2026-11-12.
 * Paste this entire file into https://code.earthengine.google.com/ and Run.
 * An Earth Engine-enabled Google Cloud project is required.
 *
 * IMPORTANT: this is an exploratory change-detection workflow, not a validated
 * building-damage classifier. The output is changed surface/structure area
 * within a fixed 2021 built-up footprint; it is NOT destroyed-building count,
 * damage probability, or proof of the cause/date of a change. S1 GRD has no
 * interferometric phase; this script does NOT calculate coherence.
 *
 * Sentinel-1 dates are chosen from ACTUAL acquisitions, not arbitrary windows.
 * T0/T2: latest acquisition strictly before the target + one repeat 12 days earlier.
 * T1: first acquisition at/after the ceasefire + one repeat 12 days later.
 * Each pair uses ONE satellite, pass and relative orbit, with 12-day gap checked
 * to +/-10 minutes. A missing repeat is an error, never an invented observation.
 * All epochs share the same relative orbit/pass. S1A ended operations in 2026;
 * T0/T1 use A, T2 considers D/C separately. Different satellites are NOT assumed
 * intercalibrated. Their cross-platform dB differences remain exploratory.
 * Orbital phasing changed: differences BETWEEN years need not be multiples of12.
 * T1 target: 2025-01-19 11:15 Gaza = 09:15 UTC. The pair is post-ceasefire,
 * not an instantaneous observation of damage at the ceasefire itself.
 * T1 refers specifically to the January 2025 ceasefire. The T1-to-T2 interval
 * includes renewed hostilities; it is not a continuously peaceful period.
 * Sentinel-2 retains separate 24-day cloud-filtered observation windows.
 * RGB/SWIR may display pixels with one valid day; analytical images, indices
 * and statistics still require at least two valid days. Display does not fill
 * missing reflectance or weaken the cloud/quality masks.
 * Map layers are scale-dependent previews without forced 20 m reprojection.
 * Their pairwise masks and native built-up mask are for visual inspection.
 * Quantitative results/exports retain the fixed 20 m grid, fractional built-up
 * weights and three-epoch common support. They are evaluated only on request.
 * Compact map captions can be hidden together. A shared transparency slider
 * updates change-layer opacity only; it does not request numerical statistics.
 *
 * Current-window caution: OCHA reported heavy rain/flooding from 2026-11-06.
 * For a separate sensitivity run change T2.s1Anchor to 2026-11-06T00:00:00Z,
 * and T2's optical window to [2026-10-13, 2026-11-06).
 * Do not replace the current estimate with that pre-rain result silently.
 *
 * JavaScript syntax, local date-selection cases and a static code review were
 * checked during preparation. Earth Engine server evaluation, actual available
 * acquisitions, coverage and output values still require execution in the
 * user's authorized Earth Engine project.
 *
 * Main references:
 * https://developers.google.com/earth-engine/guides/sentinel1
 * https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S1_GRD
 * https://sentiwiki.copernicus.eu/web/s1-products
 * https://sentiwiki.copernicus.eu/web/s1-applications
 * https://sentinels.copernicus.eu/-/sentinel-1-orbital-reconfiguration-dates
 * https://sar-mpc.eu/about/faq/
 * https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED
 * https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED
 * https://developers.google.com/earth-engine/datasets/catalog/ESA_WorldCover_v200
 * https://developers.google.com/earth-engine/datasets/catalog/FAO_GAUL_2015_level0
 * https://www.ochaopt.org/content/humanitarian-situation-update-257-gaza-strip
 * https://www.ochaopt.org/content/humanitarian-situation-update-273-gaza-strip
 * https://www.ochaopt.org/content/humanitarian-situation-report-heavy-rains-gaza-strip-8-november-2026
 *
 * Credits: Copernicus Sentinel data; ESA WorldCover 2021 v200; FAO GAUL 2015.
 * WorldCover is CC BY 4.0. GAUL 2015 has its own non-commercial use terms.
 * Replace the boundary with an appropriately licensed official boundary when
 * the intended dissemination requires it. No third-party damage data required.
 */

// -------------------- 1. SETTINGS --------------------
var CFG = {
  roiAsset: '', // Optional polygon FeatureCollection: projects/PROJECT/assets/gaza
  crs: 'EPSG:32636',
  scale: 20,
  // ONE platform within each pair; same pass/relative orbit across all epochs.
  // Different satellites are NOT assumed to be radiometrically intercalibrated.
  s1Pass: 'DESCENDING',
  s1RelativeOrbit: null, // null: select the best common relative orbit.
  s1RepeatDays: 12,
  s1PairSize: 2, // This script implements exactly two repeats per epoch.
  repeatToleranceMinutes: 10,
  maxAnchorOffsetDays: 12,
  s1SearchCycles: 3, // Search metadata only; do not composite this entire window.
  minS1Days: 2,
  minS2Days: 2,
  minS2DisplayDays: 1, // RGB/SWIR display only; analytical masks remain minS2Days.
  cloudScoreThreshold: 0.65,
  changeThresholdDb: 3,
  sensitivityThresholdsDb: [2, 3, 4], // Exploratory settings, NOT damage classes.
  ndviBaselineThreshold: 0.30,
  ndviDeclineThreshold: 0.20,
  exportFolder: 'Gaza_Sentinel_ThreeEpochs',
  epochs: [
    {id: 'T0', label: '侵攻前', s1Platforms: ['A'],
      s1Anchor: '2023-10-07T00:00:00Z', s1Direction: 'before',
      start: '2023-09-13T00:00:00Z', end: '2023-10-07T00:00:00Z'},
    {id: 'T1', label: '2025年1月の停戦発効後', s1Platforms: ['A'],
      s1Anchor: '2025-01-19T09:15:00Z', s1Direction: 'after',
      start: '2025-01-19T09:15:00Z', end: '2025-02-12T09:15:00Z'},
    {id: 'T2', label: '現在に近い観測', s1Platforms: ['D', 'C'],
      s1Anchor: '2026-11-12T00:00:00Z', s1Direction: 'before',
      start: '2026-10-19T00:00:00Z', end: '2026-11-12T00:00:00Z'}
  ]
};
// Every interval is [start, end): end is excluded. All timestamps are UTC.

// BEGIN PURE S1 DATE SELECTION -- also exercised by the local test file.
function groupS1Acquisitions(records) {
  var groups = {};
  records.forEach(function(r) {
    var day = new Date(r.time).toISOString().slice(0, 10);
    var key = r.platform + ':' + r.orbit + ':' + day;
    if (!groups[key]) groups[key] = {day: day, time: r.time, platform: r.platform,
      orbit: Number(r.orbit), sceneIds: []};
    groups[key].time = Math.min(groups[key].time, r.time);
    groups[key].sceneIds.push(r.scene_id);
  });
  return Object.keys(groups).map(function(key) { return groups[key]; });
}
function chooseS1Pair(acquisitions, targetMs, direction, options) {
  var dayMs = 86400000, tolerance = options.toleranceMinutes * 60000;
  if (direction !== 'before' && direction !== 'after') return {ok: false, reason: 'INVALID_DIRECTION'};
  if (!isFinite(targetMs)) return {ok: false, reason: 'INVALID_TARGET'};
  if (!acquisitions.length) return {ok: false, reason: 'NO_ACQUISITIONS'};
  var mixed = acquisitions.some(function(a) {
    return a.platform !== options.platform || Number(a.orbit) !== Number(options.orbit);
  });
  if (mixed) return {ok: false, reason: 'MIXED_PLATFORM_OR_ORBIT'};
  var eligible = acquisitions.filter(function(a) {
    return direction === 'before' ? a.time < targetMs : a.time >= targetMs;
  }).sort(function(a, b) { return a.time - b.time; });
  if (!eligible.length) return {ok: false, reason: 'NO_ACQUISITION_ON_REQUIRED_SIDE'};
  var anchor = direction === 'before' ? eligible[eligible.length - 1] : eligible[0];
  var offsetMs = Math.abs(targetMs - anchor.time);
  if (offsetMs > options.maxAnchorOffsetDays * dayMs + tolerance) {
    return {ok: false, reason: 'NEAREST_ACQUISITION_TOO_FAR', anchorTime: anchor.time};
  }
  var partnerTime = anchor.time + (direction === 'before' ? -1 : 1) * options.repeatDays * dayMs;
  var partners = eligible.filter(function(a) {
    return a.day !== anchor.day && Math.abs(a.time - partnerTime) <= tolerance;
  }).sort(function(a, b) {
    return Math.abs(a.time - partnerTime) - Math.abs(b.time - partnerTime) || a.time - b.time;
  });
  // Never move to an older anchor just because the nearest anchor lacks a repeat.
  if (!partners.length) return {ok: false, reason: 'NEAREST_ACQUISITION_MISSING_12_DAY_PARTNER',
    anchorTime: anchor.time, expectedPartnerTime: partnerTime};
  var pair = [anchor, partners[0]].sort(function(a, b) { return a.time - b.time; });
  return {ok: true, platform: options.platform, orbit: Number(options.orbit),
    targetUtc: new Date(targetMs).toISOString(), direction: direction,
    acquisition1Utc: new Date(pair[0].time).toISOString(),
    acquisition2Utc: new Date(pair[1].time).toISOString(),
    anchorUtc: new Date(anchor.time).toISOString(),
    gapDays: (pair[1].time - pair[0].time) / dayMs, anchorOffsetDays: offsetMs / dayMs,
    days: pair.map(function(a) { return a.day; }),
    sceneIds: pair[0].sceneIds.concat(pair[1].sceneIds)};
}
function chooseS1Plan(recordsByEpoch, epochs, options) {
  var grouped = recordsByEpoch.map(groupS1Acquisitions), orbitSet = {}, diagnostics = [];
  grouped[0].forEach(function(a) { orbitSet[a.orbit] = true; });
  var orbits = Object.keys(orbitSet).map(Number).filter(function(orbit) {
    return options.relativeOrbit === null || orbit === options.relativeOrbit;
  }).sort(function(a, b) { return a - b; });
  var candidates = [];
  orbits.forEach(function(orbit) {
    var pairs = [], priorities = [];
    epochs.forEach(function(ep, i) {
      var valid = [];
      ep.s1Platforms.forEach(function(platform, priority) {
        var acquisitions = grouped[i].filter(function(a) { return a.orbit === orbit && a.platform === platform; });
        var pair = chooseS1Pair(acquisitions, Date.parse(ep.s1Anchor), ep.s1Direction,
          {platform: platform, orbit: orbit, repeatDays: options.repeatDays,
            toleranceMinutes: options.toleranceMinutes, maxAnchorOffsetDays: options.maxAnchorOffsetDays});
        diagnostics.push({epoch: ep.id, platform: platform, orbit: orbit, ok: pair.ok,
          reason: pair.ok ? 'VALID_12_DAY_PAIR' : pair.reason,
          anchorUtc: pair.anchorUtc || (pair.anchorTime ? new Date(pair.anchorTime).toISOString() : null),
          actualGapDays: pair.ok ? pair.gapDays : null,
          expectedPartnerUtc: pair.expectedPartnerTime ? new Date(pair.expectedPartnerTime).toISOString() : null});
        if (pair.ok) valid.push({pair: pair, priority: priority});
      });
      valid.sort(function(a, b) { return a.pair.anchorOffsetDays - b.pair.anchorOffsetDays || a.priority - b.priority; });
      if (valid.length) { pairs.push(valid[0].pair); priorities.push(valid[0].priority); }
    });
    if (pairs.length === epochs.length) {
      candidates.push({orbit: orbit, pairs: pairs,
        totalOffsetDays: pairs.reduce(function(sum, p) { return sum + p.anchorOffsetDays; }, 0),
        platformPriority: priorities.reduce(function(sum, p) { return sum + p; }, 0)});
    }
  });
  candidates.sort(function(a, b) {
    return a.totalOffsetDays - b.totalOffsetDays || a.platformPriority - b.platformPriority || a.orbit - b.orbit;
  });
  return {candidates: candidates, diagnostics: diagnostics};
}
// END PURE S1 DATE SELECTION

var GRID = [CFG.scale, 0, 0, 0, -CFG.scale, 0];
var PROJ = ee.Projection(CFG.crs, GRID);
var roiFeatures = CFG.roiAsset ? ee.FeatureCollection(CFG.roiAsset) :
  ee.FeatureCollection('FAO/GAUL/2015/level0')
    .filter(ee.Filter.eq('ADM0_NAME', 'Gaza Strip'));
var roi = roiFeatures.geometry();
var roiSource = CFG.roiAsset || 'FAO/GAUL/2015/level0:Gaza Strip';
var pairDefs = [
  {id: 'T0_T1', label: '侵攻前 → 2025年1月の停戦後', a: 0, b: 1},
  {id: 'T1_T2', label: '2025年1月の停戦後 → 現在', a: 1, b: 2},
  {id: 'T0_T2', label: '侵攻前 → 現在', a: 0, b: 2}
];

// -------------------- 2. INTERFACE --------------------
var side = ui.Panel({style: {width: '340px', padding: '10px'}});
side.add(ui.Label('Gaza | 三時点の変化',
  {fontWeight: 'bold', fontSize: '20px', margin: '0 0 8px 0'}));
var status = ui.Label('観測を確認中…', {color: '#174a72'});
side.add(status);
var controls = ui.Panel();
side.add(controls);
var details = ui.Panel({style: {shown: false}});
var detailToggle = ui.Checkbox({label: '詳細・集計を表示', value: false,
  onChange: function(shown) { details.style().set('shown', shown); }});
side.add(detailToggle);
side.add(details);
var resultsPanel = ui.Panel();
details.add(resultsPanel);
details.add(ui.Label('SARは12日間隔の2撮像，光学画像は24日間の合成。時刻はUTC。',
  {fontSize: '11px'}));
var metadataPanel = ui.Panel();
details.add(metadataPanel);
var detailControls = ui.Panel();
details.add(detailControls);
// Specify the initial view when each map is created, before linking the maps.
var maps = [0, 1, 2].map(function() {
  return ui.Map({center: {lon: 34.40, lat: 31.42, zoom: 10}});
});
var mapVisible = [true, true, true];
var mapVisibilityToggles = [];
var mapView = {lon: 34.40, lat: 31.42, zoom: 10};
var mapLayoutUpdating = false;
function visibleMaps() {
  return maps.filter(function(m, i) { return mapVisible[i]; });
}
var mapTitles = [];
var mapEpochLabels = CFG.epochs.map(function(ep, i) {
  var month = ep.s1Anchor.slice(0, 4) + '年' + Number(ep.s1Anchor.slice(5, 7)) + '月';
  return ep.id + '｜' + (i === 0 ? '侵攻前' : month + (i === 1 ? '・停戦後' : ''));
});
function compactDates(first, last, separator) {
  var a = first.slice(0, 10).replace(/-/g, '/');
  var b = last.slice(0, 10).replace(/-/g, '/');
  if (a.slice(0, 4) === b.slice(0, 4)) b = b.slice(5);
  return a + separator + b;
}
maps.forEach(function(m, i) {
  m.setOptions('ROADMAP');
  m.setControlVisibility({all: false, zoomControl: true, scaleControl: true});
  m.style().set({stretch: 'both', backgroundColor: '#eeeeee'});
  var title = ui.Label(mapEpochLabels[i] + '\n観測を確認中…',
    {position: 'top-center', fontWeight: 'bold', backgroundColor: '#ffffff',
      padding: '4px 6px', fontSize: '11px', whiteSpace: 'pre'});
  m.add(title);
  mapTitles.push(title);
  // onChangeBounds supplies client-side lon/lat/zoom; no EE evaluation is needed.
  m.onChangeBounds(function(view) {
    if (mapVisible[i] && !mapLayoutUpdating) {
      mapView = {lon: view.lon, lat: view.lat, zoom: view.zoom};
    }
  });
});
var linkedMaps = ui.Map.Linker(maps, 'change-bounds');
var mapRow = ui.Panel({widgets: maps, layout: ui.Panel.Layout.flow('horizontal'),
  style: {stretch: 'both'}});
ui.root.widgets().reset([side, mapRow]);
ui.root.setLayout(ui.Panel.Layout.flow('horizontal'));
function setMapVisibility(index, shown) {
  if (!shown && visibleMaps().length === 1) {
    mapVisibilityToggles[index].setValue(true, false);
    return;
  }
  var view = {lon: mapView.lon, lat: mapView.lat, zoom: mapView.zoom};
  mapVisible[index] = shown;
  var displayed = visibleMaps();
  // Reuse each epoch's map/layers. Detach hidden maps from view synchronization.
  mapLayoutUpdating = true;
  try {
    linkedMaps.reset([]);
    mapRow.widgets().reset(displayed);
    displayed.forEach(function(m) { m.setCenter(view.lon, view.lat, view.zoom); });
    linkedMaps.reset(displayed);
  } finally {
    mapLayoutUpdating = false;
  }
  mapVisibilityToggles.forEach(function(toggle, i) {
    toggle.setDisabled(displayed.length === 1 && mapVisible[i]);
  });
}

// -------------------- 3. COLLECTIONS / PREFLIGHT --------------------
function withDay(img) {
  return img.set('day_utc', ee.Date(img.get('system:time_start')).format('YYYY-MM-dd'));
}
function inEpoch(collection, epoch) {
  return collection.filterDate(epoch.start, epoch.end);
}
function uniqueDays(collection) {
  return ee.List(collection.aggregate_array('day_utc')).distinct().sort();
}
var s1Base = ee.ImageCollection('COPERNICUS/S1_GRD').filterBounds(roi)
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('resolution_meters', 10))
  .filter(ee.Filter.eq('orbitProperties_pass', CFG.s1Pass))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'));
s1Base = s1Base.map(withDay);
var s2Base = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED').filterBounds(roi).map(withDay);
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
function s1SearchCollection(ep) {
  var anchor = ee.Date(ep.s1Anchor), horizon = CFG.s1RepeatDays * CFG.s1SearchCycles;
  var start = ep.s1Direction === 'before' ? anchor.advance(-horizon, 'day') : anchor;
  var end = ep.s1Direction === 'before' ? anchor : anchor.advance(horizon, 'day');
  return s1Base.filterDate(start, end)
    .filter(ee.Filter.inList('platform_number', ep.s1Platforms));
}
function s1PreflightRecords(ep) {
  var c = s1SearchCollection(ep);
  return c.toList(c.size()).map(function(item) {
    var image = ee.Image(item);
    return ee.Dictionary({scene_id: image.get('system:index'), time: image.get('system:time_start'),
      platform: image.get('platform_number'), orbit: image.get('relativeOrbitNumber_start')});
  });
}
var preflight = ee.Dictionary({roi_count: roiFeatures.size(),
  s1_records: CFG.epochs.map(s1PreflightRecords),
  s2_counts: CFG.epochs.map(function(ep) { return uniqueDays(inEpoch(s2Base, ep)).size(); })});

// -------------------- 4. GRID / DAILY MOSAICS --------------------
function onGrid(image) {
  return image.reproject({crs: CFG.crs, crsTransform: GRID});
}
function aggregateToGrid(image) {
  var average = image.reduceResolution({reducer: ee.Reducer.mean(), maxPixels: 64})
    .reproject({crs: CFG.crs, crsTransform: GRID});
  // A tiny cloud-free part of a 20 m cell must not count as a full observation.
  var sourceValid = image.mask().reduce(ee.Reducer.min()).unmask(0, false);
  var coverage = sourceValid.reduceResolution({reducer: ee.Reducer.mean(), maxPixels: 64})
    .reproject({crs: CFG.crs, crsTransform: GRID});
  return average.updateMask(coverage.gte(0.999));
}
function dailyMosaics(collection, defaultProjection) {
  var days = uniqueDays(collection);
  return ee.ImageCollection.fromImages(days.map(function(day) {
    var dayImages = collection.filter(ee.Filter.eq('day_utc', day));
    // Slices/granules from one UTC day do not count as independent observations.
    return dayImages.sort('system:index').mosaic().setDefaultProjection(defaultProjection)
      .set('day_utc', day).set('system:time_start', ee.Date(day).millis())
      .set('source_ids', dayImages.aggregate_array('system:index'));
  }));
}
function s1Power(image) {
  var db = image.select(['VV', 'VH']);
  db = db.updateMask(db.mask().reduce(ee.Reducer.min()));
  // Preserve the source UTM projection; a constant-first expression can lose it.
  var power = db.divide(10).multiply(Math.LN10).exp().rename(['VV', 'VH']);
  return aggregateToGrid(power).copyProperties(image, image.propertyNames());
}
function s1PowerForMap(image) {
  // Map requests use Earth Engine's scale-dependent pyramids. Do not force the
  // analysis grid or aggregate every source pixel for an overview map tile.
  var db = image.select(['VV', 'VH']);
  db = db.updateMask(db.mask().reduce(ee.Reducer.min()));
  return db.divide(10).multiply(Math.LN10).exp().rename(['VV', 'VH'])
    .copyProperties(image, image.propertyNames());
}
var s2Bands = ['B2', 'B3', 'B4', 'B8', 'B11', 'B12'];
function maskS2(image) {
  var scl = image.select('SCL');
  var clear = image.select('cs').gte(CFG.cloudScoreThreshold)
    .and(scl.neq(0)).and(scl.neq(1)).and(scl.neq(3))
    .and(scl.neq(8)).and(scl.neq(9)).and(scl.neq(10)).and(scl.neq(11));
  var reflectance = image.select(s2Bands).multiply(0.0001).updateMask(clear);
  // All displayed/quantified bands need actual observations, not filled values.
  return reflectance.updateMask(reflectance.mask().reduce(ee.Reducer.min()))
    .copyProperties(image, image.propertyNames());
}
function s2At20(image) {
  // Aggregate native 10 m bands; retain native 20 m SWIR information.
  var ten = aggregateToGrid(image.select(['B2', 'B3', 'B4', 'B8']));
  var twenty = onGrid(image.select(['B11', 'B12']));
  return ten.addBands(twenty).copyProperties(image, image.propertyNames());
}
function ratio(image, a, b, name) {
  // expression avoids normalizedDifference's automatic negative-value masking.
  var x = image.select(a), y = image.select(b), denom = x.add(y);
  return x.subtract(y).divide(denom).updateMask(denom.abs().gt(0.00001)).rename(name);
}
function summarizeEpoch(epoch, orbit, selectedPair) {
  var raw1 = s1Base.filter(ee.Filter.eq('relativeOrbitNumber_start', orbit))
    .filter(ee.Filter.eq('platform_number', selectedPair.platform))
    .filter(ee.Filter.inList('system:index', selectedPair.sceneIds));
  var d1 = dailyMosaics(raw1.map(s1Power), PROJ);
  var c1 = d1.select('VV').count().rename('s1_days').setDefaultProjection(PROJ);
  var meanPower = d1.mean().setDefaultProjection(PROJ);
  var db = meanPower.max(1e-10).log10().multiply(10).rename(['VV', 'VH'])
    .updateMask(c1.gte(CFG.minS1Days)).clip(roi);
  var nativeSarProjection = ee.Image(raw1.first()).select('VV').projection();
  var d1Map = dailyMosaics(raw1.map(s1PowerForMap), nativeSarProjection);
  var c1Map = d1Map.select('VV').count().setDefaultProjection(nativeSarProjection)
    .unmask(0, false).clip(roi);
  var dbMap = d1Map.mean().setDefaultProjection(nativeSarProjection)
    .max(1e-10).log10().multiply(10).rename(['VV', 'VH'])
    .updateMask(c1Map.gte(CFG.minS1Days)).clip(roi);
  var raw2 = inEpoch(s2Base, epoch);
  var cleaned2 = raw2.linkCollection(csPlus, ['cs']).map(maskS2);
  // Metadata diagnostic only: absent Cloud Score+ is not a cloudy observation.
  var raw2Ids = ee.List(raw2.aggregate_array('system:index')).distinct();
  var csWindowIds = ee.List(csPlus.filterBounds(roi).filterDate(epoch.start, epoch.end)
    .aggregate_array('system:index')).distinct();
  var csMissingIds = raw2Ids.removeAll(csWindowIds);
  var csMatchedCount = raw2Ids.size().subtract(csMissingIds.size());
  var d2 = dailyMosaics(cleaned2.map(s2At20), PROJ);
  var c2 = d2.select('B4').count().rename('s2_days').setDefaultProjection(PROJ)
    .unmask(0, false).clip(roi);
  var opticalMedian = d2.median().setDefaultProjection(PROJ);
  var optical = opticalMedian
    .updateMask(c2.gte(CFG.minS2Days)).clip(roi);
  var s2Display = opticalMedian
    .updateMask(c2.gte(CFG.minS2DisplayDays)).clip(roi);
  // RGB retains native 10 m sampling; do not describe SWIR as native 10 m.
  var nativeProjection = ee.Image(raw2.first()).select('B4').projection();
  var d2rgb = dailyMosaics(cleaned2.select(['B4', 'B3', 'B2']), nativeProjection);
  var rgbCount = d2rgb.select('B4').count().setDefaultProjection(nativeProjection)
    .unmask(0, false).clip(roi);
  var rgbMedian = d2rgb.median().setDefaultProjection(nativeProjection);
  var rgb = rgbMedian
    .updateMask(rgbCount.gte(CFG.minS2Days)).clip(roi);
  var rgbDisplay = rgbMedian
    .updateMask(rgbCount.gte(CFG.minS2DisplayDays)).clip(roi);
  var nativeOpticalProjection = ee.Image(raw2.first()).select('B11').projection();
  var d2Map = dailyMosaics(cleaned2, nativeOpticalProjection);
  var c2Map = d2Map.select('B4').count().setDefaultProjection(nativeOpticalProjection)
    .unmask(0, false).clip(roi);
  var opticalMapMedian = d2Map.median().setDefaultProjection(nativeOpticalProjection);
  var opticalMap = opticalMapMedian.updateMask(c2Map.gte(CFG.minS2Days)).clip(roi);
  var opticalMapDisplay = opticalMapMedian
    .updateMask(c2Map.gte(CFG.minS2DisplayDays)).clip(roi);
  return {epoch: epoch, selectedPair: selectedPair, raw1: raw1, raw2: raw2, s1: db, s1Count: c1,
    s2: optical, s2Display: s2Display, s2Count: c2, rgb: rgb, rgbDisplay: rgbDisplay, rgbCount: rgbCount,
    s1Map: dbMap, s1MapCount: c1Map,
    s2Map: opticalMap, s2MapDisplay: opticalMapDisplay, s2MapCount: c2Map,
    ndviMap: ratio(opticalMap, 'B8', 'B4', 'NDVI'),
    mndwiMap: ratio(opticalMap, 'B3', 'B11', 'MNDWI'),
    csSourceCount: raw2Ids.size(), csMatchedCount: csMatchedCount, csMissingIds: csMissingIds,
    ndvi: ratio(optical, 'B8', 'B4', 'NDVI'),
    mndwi: ratio(optical, 'B3', 'B11', 'MNDWI')};
}

// -------------------- 5. AREA / OBSERVATION METADATA --------------------
function safePct(numerator, denominator) {
  return ee.Algorithms.If(ee.Number(denominator).gt(0),
    ee.Number(numerator).divide(denominator).multiply(100), null);
}
function actualMetadata(c, sensor, ep, orbit, pair) {
  return ee.Feature(null, {sensor: sensor, epoch: ep.id,
    window_start_utc: sensor === 'S2' ? ep.start : null,
    window_end_exclusive_utc: sensor === 'S2' ? ep.end : null,
    actual_first_utc: ee.Date(c.aggregate_min('system:time_start')).format("YYYY-MM-dd'T'HH:mm:ss'Z'"),
    actual_last_utc: ee.Date(c.aggregate_max('system:time_start')).format("YYYY-MM-dd'T'HH:mm:ss'Z'"),
    available_unique_days: uniqueDays(c).size(), source_granules: c.size(),
    relative_orbit: sensor === 'S1' ? orbit : null,
    platform: sensor === 'S1' ? pair.platform : 'S2 A/B/C as available',
    target_anchor_utc: sensor === 'S1' ? pair.targetUtc : null,
    acquisition_1_utc: sensor === 'S1' ? pair.acquisition1Utc : null,
    acquisition_2_utc: sensor === 'S1' ? pair.acquisition2Utc : null,
    actual_pair_gap_days: sensor === 'S1' ? pair.gapDays : null,
    anchor_offset_days: sensor === 'S1' ? pair.anchorOffsetDays : null,
    date_note: sensor === 'S1' ? 'Two actual same-platform repeats; earliest slice times represent each acquisition' :
      'Available optical source acquisition dates; not per-pixel clear-observation dates'});
}
function sourceInventory(collection, sensor, ep, orbit, pair) {
  return ee.FeatureCollection(collection.toList(collection.size()).map(function(obj) {
    var img = ee.Image(obj);
    return ee.Feature(null, {sensor: sensor, epoch: ep.id,
      scene_id: img.get('system:index'),
      acquisition_utc: ee.Date(img.get('system:time_start')).format("YYYY-MM-dd'T'HH:mm:ss'Z'"),
      window_start_utc: sensor === 'S2' ? ep.start : null,
      window_end_exclusive_utc: sensor === 'S2' ? ep.end : null,
      target_anchor_utc: sensor === 'S1' ? pair.targetUtc : null,
      acquisition_1_utc: sensor === 'S1' ? pair.acquisition1Utc : null,
      acquisition_2_utc: sensor === 'S1' ? pair.acquisition2Utc : null,
      relative_orbit: sensor === 'S1' ? orbit : null,
      platform: sensor === 'S1' ? img.get('platform_number') : img.get('SPACECRAFT_NAME'),
      note: sensor === 'S2' ? 'Window inventory; some/all pixels may be cloud-masked' :
        'Same-day slices mosaicked; not independent observations'});
  }));
}

// -------------------- 6. BUILD ANALYSIS AFTER SUCCESSFUL PREFLIGHT --------------------
function buildAnalysis(orbit, selectedPairs) {
  var epochs = CFG.epochs.map(function(ep, i) { return summarizeEpoch(ep, orbit, selectedPairs[i]); });
  var mapDateTitles = selectedPairs.map(function(p, i) {
    return 'S1' + p.platform + ' ' + compactDates(p.acquisition1Utc, p.acquisition2Utc, '・') +
      '\nS2期間 ' + compactDates(CFG.epochs[i].start, CFG.epochs[i].end, '〜') + '未満';
  });
  var wc = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map');
  var builtFraction = aggregateToGrid(wc.eq(50).toFloat()).clip(roi);
  var wcVeg = wc.eq(10).or(wc.eq(20)).or(wc.eq(30)).or(wc.eq(40));
  var vegFraction = aggregateToGrid(wcVeg.toFloat()).clip(roi);
  var pixelKm2 = ee.Image.pixelArea().divide(1e6);
  var builtWeights = pixelKm2.multiply(builtFraction).rename('built_km2');
  var s1Common = epochs[0].s1.mask().reduce(ee.Reducer.min());
  var s2Common = epochs[0].ndvi.mask();
  [1, 2].forEach(function(i) {
    s1Common = s1Common.and(epochs[i].s1.mask().reduce(ee.Reducer.min()));
    s2Common = s2Common.and(epochs[i].ndvi.mask());
  });
  s1Common = s1Common.clip(roi);
  s2Common = s2Common.clip(roi);
  var observedBuiltWeights = builtWeights.updateMask(s1Common);
  // Fixed reference: 2021 vegetation class AND a valid green T0 observation.
  var referenceVeg = vegFraction.multiply(epochs[0].ndvi.gt(CFG.ndviBaselineThreshold));
  var vegWeights = pixelKm2.multiply(referenceVeg);
  var observedVegWeights = vegWeights.updateMask(s2Common);
  var meta = [], inventory = ee.FeatureCollection([]);
  epochs.forEach(function(ep) {
    meta.push(actualMetadata(ep.raw1, 'S1', ep.epoch, orbit, ep.selectedPair));
    meta.push(actualMetadata(ep.raw2, 'S2', ep.epoch, orbit).set({
      cs_source_scene_count: ep.csSourceCount,
      cs_matched_scene_count: ep.csMatchedCount,
      cs_unmatched_scene_count: ep.csMissingIds.size(),
      cs_unmatched_scene_ids: ep.csMissingIds.join('|'),
      cs_note: 'Metadata-ID match only; absent QA is distinct from cloud or pixel-quality rejection'
    }));
    inventory = inventory.merge(sourceInventory(ep.raw1, 'S1', ep.epoch, orbit, ep.selectedPair))
      .merge(sourceInventory(ep.raw2, 'S2', ep.epoch, orbit));
  });
  var metadata = ee.FeatureCollection(meta);
  var comparisons = pairDefs.map(function(p) {
    var delta = epochs[p.b].s1.subtract(epochs[p.a].s1).updateMask(s1Common)
      .rename(['dVV', 'dVH']);
    var magnitude = delta.abs().reduce(ee.Reducer.max()).rename('max_abs_dB');
    var dNDVI = epochs[p.b].ndvi.subtract(epochs[p.a].ndvi)
      .updateMask(s2Common).rename('dNDVI');
    return {def: p, delta: delta, magnitude: magnitude, dNDVI: dNDVI};
  });
  // The display branch deliberately avoids analytical resampling and the
  // third epoch in pairwise difference tiles. Statistics use comparisons above.
  var mapComparisons = pairDefs.map(function(p) {
    var delta = epochs[p.b].s1Map.subtract(epochs[p.a].s1Map).rename(['dVV', 'dVH']);
    return {def: p, delta: delta,
      magnitude: delta.abs().reduce(ee.Reducer.max()).rename('max_abs_dB'),
      dNDVI: epochs[p.b].ndviMap.subtract(epochs[p.a].ndviMap).rename('dNDVI')};
  });
  var s1MapCommon = epochs[0].s1Map.mask().reduce(ee.Reducer.min());
  var s2MapCommon = epochs[0].ndviMap.mask();
  [1, 2].forEach(function(i) {
    s1MapCommon = s1MapCommon.and(epochs[i].s1Map.mask().reduce(ee.Reducer.min()));
    s2MapCommon = s2MapCommon.and(epochs[i].ndviMap.mask());
  });
  var builtForMap = wc.eq(50).clip(roi);
  var thresholdValues = CFG.sensitivityThresholdsDb.slice();
  if (thresholdValues.indexOf(CFG.changeThresholdDb) < 0) thresholdValues.push(CFG.changeThresholdDb);
  thresholdValues.sort(function(a, b) { return a - b; });
  // Construct this graph only on request (viewport button or full-Gaza CSV task).
  // One multi-band reduction replaces repeated reductions for each statistic.
  function buildStatistics(region, scopeLabel) {
    var sumImages = [
      builtWeights.rename('built_total'),
      observedBuiltWeights.rename('built_observed'),
      vegWeights.rename('vegetation_reference'),
      observedVegWeights.rename('vegetation_observed')
    ];
    comparisons.forEach(function(c) {
      thresholdValues.forEach(function(threshold, thresholdIndex) {
        sumImages.push(observedBuiltWeights.updateMask(c.magnitude.gte(threshold))
          .rename(c.def.id + '_candidate_' + thresholdIndex));
      });
      sumImages.push(observedVegWeights.updateMask(c.dNDVI.lte(-CFG.ndviDeclineThreshold))
        .rename(c.def.id + '_ndvi_decline'));
      sumImages.push(c.delta.select('dVV').multiply(observedBuiltWeights)
        .rename(c.def.id + '_dVV_weighted'));
      sumImages.push(c.delta.select('dVH').multiply(observedBuiltWeights)
        .rename(c.def.id + '_dVH_weighted'));
      sumImages.push(c.dNDVI.multiply(observedVegWeights)
        .rename(c.def.id + '_dNDVI_weighted'));
      // Quantify signed VV on the fixed grid; the map is a continuous preview.
      sumImages.push(observedBuiltWeights.updateMask(c.delta.select('dVV').gte(CFG.changeThresholdDb))
        .rename(c.def.id + '_vv_increase'));
      sumImages.push(observedBuiltWeights.updateMask(c.delta.select('dVV').lte(-CFG.changeThresholdDb))
        .rename(c.def.id + '_vv_decrease'));
    });
    // Each band retains its own mask. The single-input sum reducer operates
    // independently on each band (31 bands for three thresholds and three pairs).
    var sums = ee.Image.cat(sumImages).reduceRegion({
      reducer: ee.Reducer.sum(), geometry: region,
      crs: CFG.crs, crsTransform: GRID, tileScale: 8,
      maxPixels: 1e8, bestEffort: false
    });
    function sumValue(name) {
      var value = sums.get(name, 0);
      return ee.Number(ee.Algorithms.If(value, value, 0));
    }
    function divideOrNull(numerator, denominator) {
      return ee.Algorithms.If(denominator.gt(0), numerator.divide(denominator), null);
    }
    var builtTotal = sumValue('built_total');
    var builtObserved = sumValue('built_observed');
    var vegTotal = sumValue('vegetation_reference');
    var vegObserved = sumValue('vegetation_observed');
    // All comparisons already use the shared three-epoch valid masks, so their
    // weighted-mean denominators are the same observedBuilt/observedVeg areas.
    var rows = [];
    comparisons.forEach(function(c) {
      var pairFrom = selectedPairs[c.def.a], pairTo = selectedPairs[c.def.b];
      var vegDecline = sumValue(c.def.id + '_ndvi_decline');
      var vvIncrease = sumValue(c.def.id + '_vv_increase');
      var vvDecrease = sumValue(c.def.id + '_vv_decrease');
      var vvWithinThreshold = builtObserved.subtract(vvIncrease).subtract(vvDecrease).max(0);
      thresholdValues.forEach(function(threshold, thresholdIndex) {
        var candidate = sumValue(c.def.id + '_candidate_' + thresholdIndex);
        rows.push(ee.Feature(null, {
          scope_label: scopeLabel, comparison: c.def.id, comparison_label: c.def.label, threshold_db: threshold,
          built_reference_year: 2021, built_total_km2: builtTotal,
          built_observed_km2: builtObserved, built_observed_pct: safePct(builtObserved, builtTotal),
          candidate_km2: ee.Algorithms.If(builtObserved.gt(0), candidate, null),
          candidate_pct_of_observed: safePct(candidate, builtObserved),
          mean_dVV_db: divideOrNull(sumValue(c.def.id + '_dVV_weighted'), builtObserved),
          mean_dVH_db: divideOrNull(sumValue(c.def.id + '_dVH_weighted'), builtObserved),
          vv_signed_threshold_db: CFG.changeThresholdDb,
          vv_increase_km2: ee.Algorithms.If(builtObserved.gt(0), vvIncrease, null),
          vv_decrease_km2: ee.Algorithms.If(builtObserved.gt(0), vvDecrease, null),
          vv_within_threshold_km2: ee.Algorithms.If(builtObserved.gt(0), vvWithinThreshold, null),
          vv_increase_pct_of_observed: safePct(vvIncrease, builtObserved),
          vv_decrease_pct_of_observed: safePct(vvDecrease, builtObserved),
          vv_within_threshold_pct_of_observed: safePct(vvWithinThreshold, builtObserved),
          vegetation_reference_km2: vegTotal, vegetation_observed_km2: vegObserved,
          vegetation_observed_pct: safePct(vegObserved, vegTotal),
          mean_dNDVI: divideOrNull(sumValue(c.def.id + '_dNDVI_weighted'), vegObserved),
          ndvi_decline_km2: ee.Algorithms.If(vegObserved.gt(0), vegDecline, null),
          ndvi_decline_pct_of_observed: safePct(vegDecline, vegObserved),
          ndvi_decline_threshold: CFG.ndviDeclineThreshold,
          s2_from_start_utc: CFG.epochs[c.def.a].start, s2_from_end_exclusive_utc: CFG.epochs[c.def.a].end,
          s2_to_start_utc: CFG.epochs[c.def.b].start, s2_to_end_exclusive_utc: CFG.epochs[c.def.b].end,
          s1_from_platform: pairFrom.platform, s1_to_platform: pairTo.platform,
          s1_from_target_utc: pairFrom.targetUtc, s1_to_target_utc: pairTo.targetUtc,
          s1_from_acquisition_1_utc: pairFrom.acquisition1Utc, s1_from_acquisition_2_utc: pairFrom.acquisition2Utc,
          s1_to_acquisition_1_utc: pairTo.acquisition1Utc, s1_to_acquisition_2_utc: pairTo.acquisition2Utc,
          s1_from_pair_gap_days: pairFrom.gapDays, s1_to_pair_gap_days: pairTo.gapDays,
          s1_from_anchor_offset_days: pairFrom.anchorOffsetDays, s1_to_anchor_offset_days: pairTo.anchorOffsetDays,
          s1_cross_platform: pairFrom.platform !== pairTo.platform ? 1 : 0,
          s1_intercalibration_applied: 0, s1_intercalibration_assumed: 0,
          s1_repeat_days: CFG.s1RepeatDays, s1_pair_size: CFG.s1PairSize,
          repeat_tolerance_minutes: CFG.repeatToleranceMinutes,
          s1_relative_orbit: orbit, s1_pass: CFG.s1Pass,
          min_s1_days: CFG.minS1Days, min_s2_days: CFG.minS2Days,
          cloud_score_cs_threshold: CFG.cloudScoreThreshold,
          grid_crs: CFG.crs, grid_scale_m: CFG.scale, roi_source: roiSource,
          interpretation: 'Uncalibrated change candidate area; not confirmed damage or building count; cross-platform radiometric differences possible'
        }));
      });
    });
    return ee.FeatureCollection(rows);
  }
  print('Settings (dates are UTC / end excluded)', CFG);
  // Detailed metadata are fetched by the details button; full inventory is in CSV.

  // Raster includes explicit valid masks. Missing data are exported as -9999.
  var raster = builtFraction.rename('built_fraction_2021')
    .addBands(referenceVeg.rename('vegetation_reference_fraction'))
    .addBands(s1Common.rename('s1_common_valid'))
    .addBands(s2Common.rename('s2_common_valid'));
  epochs.forEach(function(ep) {
    raster = raster.addBands(ep.s1.rename([ep.epoch.id + '_VV_db', ep.epoch.id + '_VH_db']))
      .addBands(ep.ndvi.rename(ep.epoch.id + '_NDVI'))
      .addBands(ep.mndwi.rename(ep.epoch.id + '_MNDWI'))
      .addBands(ep.s1Count.rename(ep.epoch.id + '_s1_valid_days'))
      .addBands(ep.s2Count.rename(ep.epoch.id + '_s2_valid_days'));
  });
  comparisons.forEach(function(c) {
    raster = raster.addBands(c.delta.rename([c.def.id + '_dVV', c.def.id + '_dVH']))
      .addBands(c.magnitude.rename(c.def.id + '_max_abs_dB'))
      .addBands(c.dNDVI.rename(c.def.id + '_dNDVI'));
  });

  // -------------------- 7. DISPLAY / EXPORT CONTROLS --------------------
  controls.add(ui.Label('表示する時点', {fontWeight: 'bold'}));
  var visibilityRow = ui.Panel({layout: ui.Panel.Layout.flow('horizontal')});
  ['T0 侵攻前', 'T1 2025/1', 'T2 2026/11'].forEach(function(label, i) {
    var toggle = ui.Checkbox({label: label, value: true,
      onChange: function(shown) { setMapVisibility(i, shown); },
      style: {fontSize: '11px', margin: '4px 6px 8px 0'}});
    mapVisibilityToggles.push(toggle);
    visibilityRow.add(toggle);
  });
  controls.add(visibilityRow);
  var baseSelect = ui.Select({items: ['S2 自然色 RGB', 'S2 SWIR・NIR・赤', 'S1 VV (dB)',
    'S2 NDVI', 'S2 MNDWI（水分・水域の参考）', 'S1 有効観測日数',
    'S2 有効観測日数（表示用）', 'S2 RGB 有効観測日数（10m）'],
    value: 'S2 自然色 RGB', onChange: draw});
  var displayModeLabel = '表示用（有効' + CFG.minS2DisplayDays + '日以上）';
  var analysisModeLabel = '解析条件（有効' + CFG.minS2Days + '日以上）';
  var s2DisplayMode = ui.Select({items: [displayModeLabel, analysisModeLabel],
    value: displayModeLabel, onChange: draw});
  var overlaySelect = ui.Select({items: ['変化候補', 'ΔVV（減少＝青・増加＝赤）',
    'ΔNDVI（減少＝茶・増加＝緑）', '共通観測範囲', 'なし'],
    value: 'ΔVV（減少＝青・増加＝赤）', onChange: draw});
  // Client-side display state; preserve it when rebuilding map layers.
  var changeOpacity = 0.85;
  var changeLayers = [];
  var transparencySlider = ui.Slider({min: 0, max: 100, value: 15, step: 1,
    onChange: function(value) {
      changeOpacity = 1 - value / 100;
      changeLayers.forEach(function(layer) { layer.setOpacity(changeOpacity); });
    }, style: {stretch: 'horizontal', margin: '0 8px 4px 8px'}});
  var mapTitleToggle = ui.Checkbox({label: '地図内の情報を表示', value: true,
    onChange: function(shown) {
      mapTitles.forEach(function(title) { title.style().set('shown', shown); });
    }});
  controls.add(ui.Label('背景レイヤー', {fontWeight: 'bold'})).add(baseSelect);
  controls.add(ui.Label('変化レイヤー', {fontWeight: 'bold'})).add(overlaySelect);
  controls.add(ui.Label('T1：T0→T1 ｜ T2：T1→T2', {fontSize: '11px'}));
  controls.add(ui.Label('透明度（0%＝不透明・100%＝透明）', {fontSize: '11px'}))
    .add(transparencySlider);
  var vvLegend = ui.Label('ΔVV：青 −6 ｜ 白 0 ｜ 赤 +6 dB（連続値）',
    {fontSize: '11px'});
  controls.add(vvLegend);
  controls.add(mapTitleToggle);
  // Reserved for the requested on-demand viewport statistics control.
  var analysisRequests = ui.Panel();
  controls.add(analysisRequests);
  detailControls.add(ui.Label('RGB / SWIR の表示条件')).add(s2DisplayMode);
  detailControls.add(ui.Label('有効観測日数レイヤーの凡例', {fontSize: '11px'}));
  detailControls.add(ui.Panel({widgets: [
    ui.Label('0日：灰', {backgroundColor: '#999999', color: '#ffffff', padding: '3px', fontSize: '10px'}),
    ui.Label('1日：黄', {backgroundColor: '#fdd835', color: '#222222', padding: '3px', fontSize: '10px'}),
    ui.Label('2日以上：緑', {backgroundColor: '#2ca25f', color: '#ffffff', padding: '3px', fontSize: '10px'})
  ], layout: ui.Panel.Layout.flow('horizontal')}));
  detailControls.add(ui.Label('日数を確認するときは変化レイヤーを「なし」にしてください。', {fontSize: '11px'}));
  detailControls.add(ui.Label('変化候補：max(|ΔVV|, |ΔVH|) ≥ ' + CFG.changeThresholdDb +
    ' dB', {fontSize: '11px'}));
  detailControls.add(ui.Label('灰色：欠測・有効日数不足', {fontSize: '11px'}));
  function addChangeLayer(map, image, viz, name) {
    var layer = ui.Map.Layer(image, viz, name, true, changeOpacity);
    map.layers().add(layer);
    changeLayers.push(layer);
  }
  function draw() {
    var overlay = overlaySelect.getValue();
    changeLayers = [];
    transparencySlider.setDisabled(overlay === 'なし' || overlay === '共通観測範囲');
    vvLegend.style().set('shown', overlay === 'ΔVV（減少＝青・増加＝赤）');
    maps.forEach(function(m, i) {
      m.layers().reset();
      var ep = epochs[i], selected = baseSelect.getValue(), image, viz;
      var relaxedDisplay = s2DisplayMode.getValue() === displayModeLabel;
      if (selected === 'S2 自然色 RGB') {
        image = relaxedDisplay ? ep.rgbDisplay : ep.rgb;
        viz = {bands: ['B4', 'B3', 'B2'], min: 0, max: 0.30, gamma: 1.1};
      } else if (selected === 'S2 SWIR・NIR・赤') {
        image = relaxedDisplay ? ep.s2MapDisplay : ep.s2Map;
        viz = {bands: ['B12', 'B8', 'B4'], min: 0, max: 0.40};
      } else if (selected === 'S1 VV (dB)') {
        image = ep.s1Map.select('VV'); viz = {min: -22, max: 1};
      } else if (selected === 'S2 NDVI') {
        image = ep.ndviMap; viz = {min: -0.2, max: 0.8, palette: ['b59b79', 'fff6df', '238b45']};
      } else if (selected === 'S2 MNDWI（水分・水域の参考）') {
        image = ep.mndwiMap; viz = {min: -0.6, max: 0.6, palette: ['b79c76', 'ffffff', '2171b5']};
      } else if (selected === 'S1 有効観測日数') {
        image = ep.s1MapCount; viz = {min: 0, max: 2, palette: ['999999', 'fdd835', '2ca25f']};
      } else if (selected === 'S2 RGB 有効観測日数（10m）') {
        image = ep.rgbCount; viz = {min: 0, max: 2, palette: ['999999', 'fdd835', '2ca25f']};
      } else {
        image = ep.s2MapCount; viz = {min: 0, max: 2, palette: ['999999', 'fdd835', '2ca25f']};
      }
      // Missing observations must not resemble an unchanged basemap surface.
      var available = image.mask().reduce(ee.Reducer.min()).unmask(0, false).clip(roi);
      var missing = available.not().selfMask();
      m.addLayer(ee.Image.constant(1).clip(roi), {min: 0, max: 1, palette: ['eeeeee', 'eeeeee']},
        '解析域の中立背景');
      m.addLayer(image, viz, selected);
      m.addLayer(missing, {palette: ['999999']}, '欠測・観測日数不足', true);
      // Fixed display comparisons only; CSV/GeoTIFF still include all three pairs.
      var c = i === 1 ? mapComparisons[0] : (i === 2 ? mapComparisons[1] : null);
      var comparisonTitle = '';
      if (overlay === '共通観測範囲') comparisonTitle = '三時点の共通観測範囲';
      else if (i > 0 && overlay === 'ΔVV（減少＝青・増加＝赤）') {
        comparisonTitle = 'ΔVV T' + c.def.a + '→T' + c.def.b;
      } else if (i > 0 && overlay === 'ΔNDVI（減少＝茶・増加＝緑）') {
        comparisonTitle = 'ΔNDVI T' + c.def.a + '→T' + c.def.b;
      } else if (i > 0 && overlay === '変化候補') {
        comparisonTitle = '変化候補 T' + c.def.a + '→T' + c.def.b;
      }
      mapTitles[i].setValue(mapEpochLabels[i] +
        (comparisonTitle ? '\n' + comparisonTitle : '') + '\n' + mapDateTitles[i]);
      if (overlay === '共通観測範囲') {
        m.addLayer(s1MapCommon.selfMask(), {palette: ['00bcd4']}, 'S1 共通有効範囲（概観）', true, 0.22);
        m.addLayer(s2MapCommon.selfMask(), {palette: ['ffbf00']}, 'S2 共通有効範囲（概観）', true, 0.22);
      } else if (i > 0 && overlay === '変化候補') {
        addChangeLayer(m, c.magnitude.gte(CFG.changeThresholdDb).updateMask(builtForMap).selfMask(),
          {palette: ['e63946']}, c.def.id + ' 変化候補（概観）');
      } else if (i > 0 && overlay === 'ΔVV（減少＝青・増加＝赤）') {
        addChangeLayer(m, c.delta.select('dVV'), {min: -6, max: 6, palette: ['2166ac', 'f7f7f7', 'b2182b']},
          c.def.id + ' ΔVV');
      } else if (i > 0 && overlay === 'ΔNDVI（減少＝茶・増加＝緑）') {
        addChangeLayer(m, c.dNDVI, {min: -0.5, max: 0.5, palette: ['8c510a', 'f5f5f5', '01665e']},
          c.def.id + ' ΔNDVI');
      }
      m.addLayer(roiFeatures.style({color: '333333', fillColor: '00000000', width: 1}), {}, '解析境界');
    });
  }
  draw();
  // Keep the request button outside the results that are replaced on completion.
  var metadataResultsPanel = ui.Panel();
  var metadataButton = ui.Button({label: '撮像・品質情報を取得', onClick: function() {
    metadataButton.setDisabled(true);
    metadataButton.setLabel('取得中…');
    metadata.evaluate(function(value, error) {
      metadataButton.setDisabled(false);
      metadataButton.setLabel('撮像・品質情報を取得');
      metadataResultsPanel.clear();
      if (error) { metadataResultsPanel.add(ui.Label('観測メタデータ取得失敗: ' + error)); return; }
      print('Requested acquisition metadata / Cloud Score+ matches', value);
      metadataResultsPanel.add(ui.Label('撮像・品質情報',
        {fontSize: '11px', fontWeight: 'bold'}));
      value.features.forEach(function(feature) {
        var p = feature.properties;
        var text = p.sensor === 'S1' ? p.epoch + ' S1' + p.platform + ': ' +
          p.acquisition_1_utc + ' + ' + p.acquisition_2_utc + ' / ' +
          Number(p.actual_pair_gap_days).toFixed(4) + '日差 / 基準から' + Number(p.anchor_offset_days).toFixed(2) + '日' :
          p.epoch + ' S2: ' + p.actual_first_utc + ' ～ ' + p.actual_last_utc +
          ' / ' + p.available_unique_days + '登録観測日';
        metadataResultsPanel.add(ui.Label(text,
          {fontSize: '10px', margin: '2px 0'}));
        if (p.sensor === 'S2') metadataResultsPanel.add(ui.Label('Cloud Score+ 対応 ' +
          p.cs_matched_scene_count + '/' + p.cs_source_scene_count + '画像・QA未対応 ' +
          p.cs_unmatched_scene_count + '画像', {fontSize: '10px', margin: '2px 0'}));
      });
    });
  }});
  metadataPanel.add(metadataButton);
  metadataPanel.add(metadataResultsPanel);
  // No numerical region aggregation runs during initialization or map movement.
  // This button captures a fixed viewport and evaluates its table exactly once.
  function renderStatistics(value, scopeLabel) {
    resultsPanel.clear();
    resultsPanel.add(ui.Label('対象：' + scopeLabel, {fontWeight: 'bold', fontSize: '11px'}));
    resultsPanel.add(ui.Label('地図を移動してもこの結果は更新されません。', {fontSize: '10px'}));
    var rows = (value && value.features ? value.features : []).map(function(f) { return f.properties; });
    var selectedRows = rows.filter(function(p) {
      return Number(p.threshold_db) === CFG.changeThresholdDb &&
        (p.comparison === 'T0_T1' || p.comparison === 'T1_T2');
    });
    if (!selectedRows.length) {
      resultsPanel.add(ui.Label('この範囲の集計結果がありません。'));
      return;
    }
    function numberOrNull(value) {
      if (value === null || value === undefined) return null;
      var number = Number(value);
      return isFinite(number) ? number : null;
    }
    function f(value) {
      var number = numberOrNull(value);
      return number === null ? 'NA' : number.toFixed(2);
    }
    var p = selectedRows[0];
    resultsPanel.add(ui.Label('2021市街地 ' + f(p.built_total_km2) + ' km²\n' +
      '共通SAR観測 ' + f(p.built_observed_km2) + ' km² (' + f(p.built_observed_pct) + '%)\n' +
      '植生域の共通光学観測 ' + f(p.vegetation_observed_km2) + ' km² (' +
      f(p.vegetation_observed_pct) + '%)', {whiteSpace: 'pre', fontSize: '11px'}));
    var threshold = CFG.changeThresholdDb;
    resultsPanel.add(ui.Label('VVの変化を ±' + threshold + ' dBで集計（20mグリッド）',
      {fontSize: '10px'}));
    selectedRows.forEach(function(r) {
      var label = r.comparison === 'T0_T1' ? 'T1：T0→T1' : 'T2：T1→T2';
      resultsPanel.add(ui.Label(label + '\n' +
        'VV増加 ≧ +' + threshold + ' dB: ' + f(r.vv_increase_km2) + ' km² (' + f(r.vv_increase_pct_of_observed) + '%)\n' +
        'VV減少 ≦ −' + threshold + ' dB: ' + f(r.vv_decrease_km2) + ' km² (' + f(r.vv_decrease_pct_of_observed) + '%)\n' +
        '差の絶対値' + threshold + ' dB未満: ' + f(r.vv_within_threshold_km2) + ' km² (' +
        f(r.vv_within_threshold_pct_of_observed) + '%)\n' +
        '平均ΔVV: ' + f(r.mean_dVV_db) + ' dB', {whiteSpace: 'pre', fontSize: '11px'}));
    });
    // Plain client-side data only: this chart makes no new EE aggregation.
    var chartData = {
      cols: [{id: 'comparison', label: '比較', type: 'string'},
        {id: 'increase', label: 'VV増加 ≧ +' + threshold + 'dB', type: 'number'},
        {id: 'decrease', label: 'VV減少 ≦ −' + threshold + 'dB', type: 'number'},
        {id: 'within', label: '差の絶対値' + threshold + 'dB未満', type: 'number'}],
      rows: selectedRows.map(function(r) { return {c: [
        {v: r.comparison === 'T0_T1' ? 'T1：T0→T1' : 'T2：T1→T2'},
        {v: numberOrNull(r.vv_increase_km2)}, {v: numberOrNull(r.vv_decrease_km2)},
        {v: numberOrNull(r.vv_within_threshold_km2)}]}; })
    };
    if (selectedRows.some(function(r) { return numberOrNull(r.vv_increase_km2) !== null; })) {
      resultsPanel.add(ui.Chart(chartData).setChartType('ColumnChart').setOptions({
        title: '観測できた市街地のVV増減面積', isStacked: true, legend: {position: 'top'},
        colors: ['#b2182b', '#2166ac', '#c7c7c7'],
        hAxis: {title: '期間比較'}, vAxis: {title: 'km²', minValue: 0}}));
    }
    if (!p.built_observed_km2) resultsPanel.add(ui.Label('この範囲には共通SAR有効観測がありません。'));
    print('Requested viewport statistics (already evaluated client values)', value);
  }
  function showStatisticsError(error) {
    resultsPanel.clear();
    resultsPanel.add(ui.Label('集計できませんでした。ガザを含む範囲で再実行してください。',
      {color: '#8b2500'}));
    resultsPanel.add(ui.Label(String(error), {fontSize: '10px'}));
    status.setValue('集計エラー。再実行できます。');
    print('Viewport statistics error', error);
  }
  var statisticsButton = ui.Button({label: '表示範囲を集計', onClick: function() {
    statisticsButton.setDisabled(true);
    statisticsButton.setLabel('集計中…');
    detailToggle.setValue(true);
    details.style().set('shown', true);
    resultsPanel.clear();
    var scopeLabel = '押下時の表示範囲∩ガザ境界 / ' + new Date().toISOString();
    resultsPanel.add(ui.Label(scopeLabel + ' を計算中…', {fontSize: '11px'}));
    status.setValue('表示範囲を集計中…');
    try {
      // Construct the geometry now; later pans/zooms cannot alter this request.
      var clickedBounds = visibleMaps()[0].getBounds(true);
      if (typeof clickedBounds === 'string') clickedBounds = JSON.parse(clickedBounds);
      print('Requested viewport bounds (GeoJSON, UTC in scope_label)', clickedBounds);
      var requestedRegion = roi.intersection(ee.Geometry(clickedBounds), ee.ErrorMargin(1));
      var requestedStatistics = buildStatistics(requestedRegion, scopeLabel);
      requestedStatistics.evaluate(function(value, error) {
        try {
          if (error) { showStatisticsError(error); return; }
          renderStatistics(value, scopeLabel);
          status.setValue('表示範囲の集計完了');
        } catch (renderError) {
          showStatisticsError(renderError);
        } finally {
          statisticsButton.setDisabled(false);
          statisticsButton.setLabel('表示範囲を集計');
        }
      });
    } catch (requestError) {
      try { showStatisticsError(requestError); }
      finally {
        statisticsButton.setDisabled(false);
        statisticsButton.setLabel('表示範囲を集計');
      }
    }
  }});
  analysisRequests.add(statisticsButton);
  status.setValue('表示を準備しました（集計はボタンで実行）');
  controls.add(ui.Button({label: '全域CSVのタスク作成', onClick: function() {
    var stats = buildStatistics(roi, 'Gaza全域');
    Export.table.toDrive({collection: stats, description: 'Gaza_change_statistics',
      folder: CFG.exportFolder, fileFormat: 'CSV'});
    Export.table.toDrive({collection: metadata, description: 'Gaza_epoch_metadata',
      folder: CFG.exportFolder, fileFormat: 'CSV'});
    Export.table.toDrive({collection: inventory, description: 'Gaza_source_inventory',
      folder: CFG.exportFolder, fileFormat: 'CSV'});
    print('CSV tasks prepared. Start them manually from the Code Editor Tasks tab.');
  }}));
  controls.add(ui.Button({label: '全域GeoTIFFのタスク作成', onClick: function() {
    Export.image.toDrive({image: raster.toFloat().unmask(-9999, false).clip(roi),
      description: 'Gaza_change_metrics_20m', folder: CFG.exportFolder,
      region: roi, crs: CFG.crs, crsTransform: GRID, maxPixels: 1e9,
      fileFormat: 'GeoTIFF', formatOptions: {cloudOptimized: true, noData: -9999}});
    print('GeoTIFF task prepared. Start it manually from Tasks. No-data = -9999.');
  }}));
  detailControls.add(ui.Label('書き出しはCode EditorのTasksでRunして開始します。', {fontSize: '11px'}));
}

preflight.evaluate(function(info, error) {
  // Code Editor can reset mounted maps on rerun. Restore the initial view once,
  // after asynchronous startup; later pan/zoom and display controls do not recenter.
  maps[0].setCenter(34.40, 31.42, 10);
  if (error) { status.setValue('初期確認に失敗: ' + error); print('Preflight error', error); return; }
  if (CFG.s1PairSize !== 2 || CFG.minS1Days !== 2) {
    status.setValue('この版は各時点で実撮像2回・画素ごと2回有効を必須とします。s1PairSize/minS1Daysは2にしてください。'); return;
  }
  if (!info.roi_count) {
    status.setValue('境界が0件です。CFG.roiAssetに正しいガザ境界を指定してください。'); return;
  }
  print('Available S1 acquisition metadata in the search windows', info.s1_records);
  for (var i = 0; i < info.s2_counts.length; i++) {
    if (info.s2_counts[i] < CFG.minS2Days) {
      status.setValue(CFG.epochs[i].id + 'のS2観測日が不足。期間を確認してください。'); return;
    }
  }
  var plan = chooseS1Plan(info.s1_records, CFG.epochs, {
    relativeOrbit: CFG.s1RelativeOrbit, repeatDays: CFG.s1RepeatDays,
    toleranceMinutes: CFG.repeatToleranceMinutes, maxAnchorOffsetDays: CFG.maxAnchorOffsetDays
  });
  print('12-day selection diagnostics (a missing nearest repeat is rejected)', plan.diagnostics);
  if (!plan.candidates.length) {
    status.setValue('三時点で条件を満たす実撮像12日ペア・共通SAR軌道がありません。' +
      'Consoleの選定理由を確認してください。欠測を6日/24日ペアや旧撮像で補いません。'); return;
  }
  var choice = plan.candidates[0];
  print('Selected actual S1 12-day pairs', choice.pairs);
  status.setValue('計算中…（軌道 ' + choice.orbit + '）');
  buildAnalysis(choice.orbit, choice.pairs);
});
