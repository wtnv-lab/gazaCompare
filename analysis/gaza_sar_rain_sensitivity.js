/*
 * GENERATED FILE — paste the entire file into the GEE Code Editor.
 * Regenerate: python3 scripts/build_sar_rain_sensitivity.py
 * Canonical base: app/gaza_sentinel_three_epochs.js
 * Base SHA-256: eefaa5f6c376d12ef341eac63254e0417b3843c7ffd9e2fa20ab0f77186a8602
 * Experiment code: analysis/sar_rain_sensitivity_body.js
 * SAR-only observation-window sensitivity; not attribution of a cause.
 * Pre-cutoff is the conservative 2026-11-06T00:00:00Z scenario.
 * Quantitative support includes T0, T1 and BOTH T2 pairs on the same
 * fixed 20 m grid. All-surface area and 2021 built-up fractional
 * weights are reported separately with their own denominators. S2 is unused.
 * T1 is S1A. Both T2 pairs are S1D; A/D calibration is not corrected.
 * Overlapping pairs are not independent samples. No causal or damage
 * classification, flood extent, or building count is inferred.
 * One startup metadata evaluation; one regional reduction/evaluation
 * per explicit statistics-button click. Map previews stay scale-dependent.
 */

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

// Sensitivity runs keep the canonical dates but pin this track.
CFG.s1Pass = 'DESCENDING';
CFG.s1RelativeOrbit = 94;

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

// Experiment-only code. The generator prepends the canonical SAR functions.
var RAIN = {preCutoff: '2026-11-06T00:00:00Z', orbit: 94, platform: 'D',
  pass: 'DESCENDING', signedThresholds: [2, 3, 4]};
function copyEpoch(ep) {
  var result = {};
  Object.keys(ep).forEach(function(key) { result[key] = ep[key]; });
  return result;
}
var preEpoch = copyEpoch(CFG.epochs[2]);
preEpoch.id = 'T2_pre';
preEpoch.s1Anchor = RAIN.preCutoff;
preEpoch.s1Platforms = [RAIN.platform];
preEpoch.s1Direction = 'before';
var currentEpoch = copyEpoch(CFG.epochs[2]);
currentEpoch.id = 'T2_current';
currentEpoch.s1Platforms = [RAIN.platform];
currentEpoch.s1Direction = 'before';
var rainEpochs = [CFG.epochs[0], CFG.epochs[1], preEpoch, currentEpoch];

// BEGIN RAIN COMMON METRICS -- small local tests execute these exact functions.
function commonSarSupport(images) {
  var common = images[0].mask().reduce(ee.Reducer.min());
  images.slice(1).forEach(function(image) {
    common = common.and(image.mask().reduce(ee.Reducer.min()));
  });
  return common;
}
function appendSignedBands(bands, prefix, delta, weights) {
  var vv = delta.select('VV');
  bands.push(vv.multiply(weights).rename(prefix + '_dVV_weighted'));
  bands.push(delta.select('VH').multiply(weights).rename(prefix + '_dVH_weighted'));
  bands.push(weights.updateMask(vv.lt(0)).rename(prefix + '_vv_lt0'));
  [2, 3, 4].forEach(function(threshold) {
    bands.push(weights.updateMask(vv.lte(-threshold)).rename(prefix + '_vv_lte_m' + threshold));
  });
  bands.push(weights.updateMask(vv.gte(3)).rename(prefix + '_vv_gte_p3'));
  bands.push(weights.updateMask(vv.gt(-3).and(vv.lt(3))).rename(prefix + '_vv_within3'));
}
function appendTransitionBands(bands, prefix, preBlue, currentBlue, weights) {
  bands.push(weights.updateMask(preBlue.not().and(currentBlue)).rename(prefix + '_new'));
  bands.push(weights.updateMask(preBlue.and(currentBlue)).rename(prefix + '_persistent'));
  bands.push(weights.updateMask(preBlue.and(currentBlue.not())).rename(prefix + '_left'));
}
function appendRainScopeBands(bands, prefix, preDelta, currentDelta, shift, weights, dailyChanges) {
  appendSignedBands(bands, prefix + 'pre', preDelta, weights);
  appendSignedBands(bands, prefix + 'current', currentDelta, weights);
  appendSignedBands(bands, prefix + 'shift', shift, weights);
  appendTransitionBands(bands, prefix + 'blue_lt0', preDelta.select('VV').lt(0), currentDelta.select('VV').lt(0), weights);
  appendTransitionBands(bands, prefix + 'blue_lte_m3', preDelta.select('VV').lte(-3), currentDelta.select('VV').lte(-3), weights);
  dailyChanges.forEach(function(change) {
    bands.push(change.delta.select('VV').multiply(weights).rename(prefix + change.id + '_dVV_weighted'));
    bands.push(weights.updateMask(change.delta.select('VV').lt(-3)).rename(prefix + change.id + '_vv_lt_m3'));
  });
}
function rainScopeReport(raw, prefix, denominator, dailyChanges) {
  function sum(name) { return typeof raw[name] === 'number' && isFinite(raw[name]) ? raw[name] : 0; }
  function area(name, denom) { return denom > 0 ? sum(name) : null; }
  function pct(value, denom) { return denom > 0 ? value / denom * 100 : null; }
  function mean(name, denom) { return denom > 0 ? sum(name) / denom : null; }
  function signed(name, denom) {
    var result = {mean_dVV_db: mean(name + '_dVV_weighted', denom), mean_dVH_db: mean(name + '_dVH_weighted', denom),
      vv_lt0_km2: area(name + '_vv_lt0', denom), vv_lt0_pct: pct(sum(name + '_vv_lt0'), denom),
      vv_gte_p3_km2: area(name + '_vv_gte_p3', denom), vv_gte_p3_pct: pct(sum(name + '_vv_gte_p3'), denom),
      vv_within3_km2: area(name + '_vv_within3', denom), vv_within3_pct: pct(sum(name + '_vv_within3'), denom)};
    [2, 3, 4].forEach(function(threshold) {
      result['vv_lte_m' + threshold + '_km2'] = area(name + '_vv_lte_m' + threshold, denom);
      result['vv_lte_m' + threshold + '_pct'] = pct(sum(name + '_vv_lte_m' + threshold), denom);
    });
    return result;
  }
  function transitions(name, denom) {
    var result = {};
    ['new', 'persistent', 'left'].forEach(function(kind) {
      result[kind + '_km2'] = area(name + '_' + kind, denom);
      result[kind + '_pct'] = pct(sum(name + '_' + kind), denom);
    });
    return result;
  }
  return {pre: signed(prefix + 'pre', denominator), current: signed(prefix + 'current', denominator),
    shift: signed(prefix + 'shift', denominator),
    blue_lt0_transitions: transitions(prefix + 'blue_lt0', denominator),
    blue_lte_m3_transitions: transitions(prefix + 'blue_lte_m3', denominator),
    daily_changes: dailyChanges.map(function(change) {
      return {from: change.from, to: change.to, mean_dVV_db: mean(prefix + change.id + '_dVV_weighted', denominator),
        vv_lt_m3_km2: area(prefix + change.id + '_vv_lt_m3', denominator),
        vv_lt_m3_pct: pct(sum(prefix + change.id + '_vv_lt_m3'), denominator)};
    })};
}
// END RAIN COMMON METRICS

function summarizeRainSar(pair) {
  var raw = s1Base.filter(ee.Filter.eq('relativeOrbitNumber_start', RAIN.orbit))
    .filter(ee.Filter.eq('platform_number', pair.platform))
    .filter(ee.Filter.inList('system:index', pair.sceneIds));
  var days = dailyMosaics(raw.map(s1Power), PROJ);
  var count = days.select('VV').count().setDefaultProjection(PROJ);
  var sar = days.mean().setDefaultProjection(PROJ).max(1e-10).log10().multiply(10)
    .rename(['VV', 'VH']).updateMask(count.gte(CFG.minS1Days)).clip(roi);
  var nativeProjection = ee.Image(raw.first()).select('VV').projection();
  var mapDays = dailyMosaics(raw.map(s1PowerForMap), nativeProjection);
  var mapCount = mapDays.select('VV').count().setDefaultProjection(nativeProjection);
  var mapSar = mapDays.mean().setDefaultProjection(nativeProjection)
    .max(1e-10).log10().multiply(10).rename(['VV', 'VH'])
    .updateMask(mapCount.gte(CFG.minS1Days)).clip(roi);
  return {raw: raw, dailyPower: days, s1: sar, s1Map: mapSar};
}

var rainSide = ui.Panel({style: {width: '320px', padding: '10px'}});
rainSide.add(ui.Label('SAR 観測窓の比較', {fontSize: '20px', fontWeight: 'bold'}));
rainSide.add(ui.Label('T2基準：11/06前 ／ 11/12前', {fontSize: '12px'}));
var rainStatus = ui.Label('撮像日を確認中…');
rainSide.add(rainStatus);
var rainDates = ui.Panel();
rainSide.add(rainDates);
var rainActions = ui.Panel();
rainSide.add(rainActions);
var rainResults = ui.Panel();
rainSide.add(rainResults);
var rainMaps = [0, 1, 2].map(function() {
  var map = ui.Map({center: {lon: 34.40, lat: 31.42, zoom: 10}});
  map.setOptions('ROADMAP');
  map.setControlVisibility({all: false, zoomControl: true, scaleControl: true});
  map.style().set({stretch: 'both', backgroundColor: '#eeeeee'});
  return map;
});
var rainLinker = ui.Map.Linker(rainMaps, 'change-bounds');
ui.root.widgets().reset([rainSide, ui.Panel({widgets: rainMaps,
  layout: ui.Panel.Layout.flow('horizontal'), style: {stretch: 'both'}})]);
ui.root.setLayout(ui.Panel.Layout.flow('horizontal'));

function buildRainAnalysis(pairs) {
  var sar = pairs.map(summarizeRainSar);
  var allSupport = commonSarSupport(sar.map(function(epoch) { return epoch.s1; })).clip(roi);
  var originalCurrentSupport = commonSarSupport([sar[0].s1, sar[1].s1, sar[3].s1]).clip(roi);
  var wc = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map');
  var fraction = aggregateToGrid(wc.eq(50).toFloat()).clip(roi);
  var pixelKm2 = ee.Image.pixelArea().divide(1e6);
  var builtWeights = pixelKm2.multiply(fraction);
  var weights = builtWeights.updateMask(allSupport);
  var allWeights = pixelKm2.updateMask(allSupport);
  var preDelta = sar[2].s1.subtract(sar[1].s1).updateMask(allSupport);
  var currentDelta = sar[3].s1.subtract(sar[1].s1).updateMask(allSupport);
  var shift = currentDelta.subtract(preDelta).updateMask(allSupport);

  // Three distinct dates with one identical middle acquisition permit an
  // additional same-satellite daily diagnostic on the SAME common support.
  var sharedIds = pairs[2].sceneIds.filter(function(id) { return pairs[3].sceneIds.indexOf(id) >= 0; });
  var dailyDiagnostic = pairs[2].days[1] === pairs[3].days[0] &&
    pairs[2].acquisition2Utc === pairs[3].acquisition1Utc &&
    pairs[2].days[0] < pairs[2].days[1] && pairs[3].days[0] < pairs[3].days[1] &&
    pairs[2].platform === RAIN.platform && pairs[3].platform === RAIN.platform && sharedIds.length > 0;
  // Date overlap and selected IDs are both printed; all selected slices remain
  // in dailyMosaics. No single scene is substituted for a full acquisition.
  print('Daily diagnostic overlap', {enabled: dailyDiagnostic, shared_scene_ids: sharedIds,
    pre_days: pairs[2].days, current_days: pairs[3].days});
  function dailyDb(summary, day) {
    return ee.Image(summary.dailyPower.filter(ee.Filter.eq('day_utc', day)).first())
      .max(1e-10).log10().multiply(10).rename(['VV', 'VH']).updateMask(allSupport);
  }
  var dailyChanges = [];
  if (dailyDiagnostic) {
    dailyChanges.push({id: 'daily_early_to_shared', from: pairs[2].days[0], to: pairs[2].days[1],
      delta: dailyDb(sar[2], pairs[2].days[1]).subtract(dailyDb(sar[2], pairs[2].days[0]))});
    dailyChanges.push({id: 'daily_shared_to_late', from: pairs[3].days[0], to: pairs[3].days[1],
      delta: dailyDb(sar[3], pairs[3].days[1]).subtract(dailyDb(sar[3], pairs[3].days[0]))});
  }

  var mapSupport = commonSarSupport(sar.map(function(epoch) { return epoch.s1Map; }));
  var mapPre = sar[2].s1Map.subtract(sar[1].s1Map);
  var mapCurrent = sar[3].s1Map.subtract(sar[1].s1Map);
  var mapShift = mapCurrent.subtract(mapPre);
  var titles = ['T1 → T2 11/06前', 'T1 → T2 11/12前', 'T2 現行 − 11/06前'];
  var mapImages = [mapPre, mapCurrent, mapShift];
  var captionDates = [pairs[2].days.join(' / '), pairs[3].days.join(' / '),
    pairs[2].days.join(' / ') + '\n→ ' + pairs[3].days.join(' / ')];
  rainMaps.forEach(function(map, index) {
    map.addLayer(mapImages[index].select('VV').updateMask(mapSupport).clip(roi),
      {min: index === 2 ? -3 : -6, max: index === 2 ? 3 : 6,
        palette: ['2166ac', 'f7f7f7', 'b2182b']}, titles[index], true, 0.85);
    map.add(ui.Label(titles[index] + '\nS1D ' + captionDates[index],
      {position: 'top-left', padding: '5px', fontSize: '11px', whiteSpace: 'pre',
        backgroundColor: 'ffffffcc'}));
  });
  rainDates.add(ui.Label('T1 S1' + pairs[1].platform + ' ' + pairs[1].days.join(' / '), {fontSize: '11px'}));
  rainDates.add(ui.Label('前 S1D ' + pairs[2].days.join(' / ') + '\n現 S1D ' + pairs[3].days.join(' / '),
    {fontSize: '11px', whiteSpace: 'pre'}));
  rainDates.add(ui.Label('軌道94・DESCENDING\nΔVV 青 −6 / 白 0 / 赤 +6 dB\n右の差：−3 ～ +3 dB',
    {fontSize: '11px', whiteSpace: 'pre'}));

  var runInProgress = false;
  var statsButton = ui.Button({label: 'ガザ全域を集計', onClick: function() {
    if (runInProgress) return;
    runInProgress = true;
    statsButton.setDisabled(true);
    rainStatus.setValue('ガザ全域を集計中…');
    rainResults.clear();
    function restore() { runInProgress = false; statsButton.setDisabled(false); }
    function fail(error) {
      restore();
      rainStatus.setValue('集計失敗。再実行できます。');
      rainResults.add(ui.Label(String(error), {fontSize: '11px'}));
      print('SAR sensitivity statistics error', error);
    }
    try {
      var bands = [builtWeights.rename('built_total'), weights.rename('built_common'),
        builtWeights.updateMask(originalCurrentSupport).rename('built_original_current'),
        pixelKm2.rename('all_total'), allWeights.rename('all_common'),
        pixelKm2.updateMask(originalCurrentSupport).rename('all_original_current')];
      appendRainScopeBands(bands, '', preDelta, currentDelta, shift, weights, dailyChanges);
      appendRainScopeBands(bands, 'all_', preDelta, currentDelta, shift, allWeights, dailyChanges);
      var reduction = ee.Image.cat(bands).reduceRegion({reducer: ee.Reducer.sum(), geometry: roi,
        crs: CFG.crs, crsTransform: GRID, tileScale: 8, maxPixels: 1e8, bestEffort: false});
      var requestedUtc = new Date().toISOString();
      reduction.evaluate(function(raw, error) {
        if (error || !raw) { fail(error || 'No statistics returned'); return; }
        try {
          function sum(name) { return typeof raw[name] === 'number' && isFinite(raw[name]) ? raw[name] : 0; }
          var observed = sum('built_common');
          var builtReport = rainScopeReport(raw, '', observed, dailyChanges);
          var allReport = rainScopeReport(raw, 'all_', sum('all_common'), dailyChanges);
          allReport.total_km2 = sum('all_total');
          allReport.common_km2 = sum('all_common');
          allReport.original_current_km2 = sum('all_original_current');
          allReport.retained_pct = allReport.original_current_km2 > 0 ?
            allReport.common_km2 / allReport.original_current_km2 * 100 : null;
          var report = {requested_utc: requestedUtc, region: roiSource, grid_crs: CFG.crs,
            grid_transform: GRID, grid_scale_m: CFG.scale, pre_cutoff_utc: RAIN.preCutoff,
            current_cutoff_utc: currentEpoch.s1Anchor, orbit: RAIN.orbit, pass: RAIN.pass,
            selected_pairs: pairs, built_total_km2: sum('built_total'), built_common_km2: observed,
            built_original_current_km2: sum('built_original_current'),
            common_retained_pct_of_original_current: sum('built_original_current') > 0 ?
              observed / sum('built_original_current') * 100 : null,
            pre: builtReport.pre, current: builtReport.current, shift: builtReport.shift,
            blue_lt0_transitions: builtReport.blue_lt0_transitions,
            blue_lte_m3_transitions: builtReport.blue_lte_m3_transitions,
            daily_diagnostic_enabled: dailyDiagnostic, daily_changes: builtReport.daily_changes,
            all_surface: allReport};
          print('SAR sensitivity raw sums JSON', JSON.stringify(raw));
          print('SAR sensitivity report JSON', JSON.stringify(report));
          function f(value) { return typeof value === 'number' ? value.toFixed(2) : 'NA'; }
          [['全解析域', allReport.common_km2, allReport], ['建成地', observed, builtReport]].forEach(function(scope) {
            rainResults.add(ui.Label(scope[0] + '：共通観測 ' + f(scope[1]) + ' km²',
              {fontSize: '11px', fontWeight: 'bold'}));
            [['11/06前', scope[2].pre], ['現行', scope[2].current]].forEach(function(item) {
              rainResults.add(ui.Label(item[0] + ' 平均ΔVV ' + f(item[1].mean_dVV_db) + ' dB\n' +
                'VV<0 ' + f(item[1].vv_lt0_pct) + '% / ≤−3 ' + f(item[1].vv_lte_m3_pct) + '%',
                {fontSize: '11px', whiteSpace: 'pre'}));
            });
          });
          rainStatus.setValue('集計完了');
          restore();
        } catch (renderError) { fail(renderError); }
      });
    } catch (requestError) { fail(requestError); }
  }});
  rainActions.add(statsButton);
  rainStatus.setValue('準備完了');
}

var rainPreflight = ee.Dictionary({roi_count: roiFeatures.size(), s1_records: rainEpochs.map(s1PreflightRecords)});
rainPreflight.evaluate(function(info, error) {
  rainMaps[0].setCenter(34.40, 31.42, 10);
  if (error || !info) { rainStatus.setValue('初期確認失敗: ' + (error || 'No metadata')); return; }
  if (!info.roi_count) { rainStatus.setValue('ガザ境界がありません。'); return; }
  if (CFG.minS1Days !== 2 || CFG.s1PairSize !== 2 || CFG.s1RepeatDays !== 12) {
    rainStatus.setValue('実撮像2回・12日ペアの設定が必要です。'); return;
  }
  print('SAR sensitivity source metadata', info.s1_records);
  var plan = chooseS1Plan(info.s1_records, rainEpochs, {relativeOrbit: RAIN.orbit,
    repeatDays: CFG.s1RepeatDays, toleranceMinutes: CFG.repeatToleranceMinutes,
    maxAnchorOffsetDays: CFG.maxAnchorOffsetDays});
  print('SAR sensitivity selection diagnostics', plan.diagnostics);
  if (!plan.candidates.length) { rainStatus.setValue('同一軌道の12日ペアが不成立。Consoleを確認してください。'); return; }
  var choice = plan.candidates[0];
  if (choice.orbit !== RAIN.orbit || choice.pairs[2].platform !== RAIN.platform || choice.pairs[3].platform !== RAIN.platform) {
    rainStatus.setValue('固定衛星・軌道の条件に一致しません。'); return;
  }
  print('SAR sensitivity selected actual pairs and scene IDs', choice.pairs);
  print('SAR sensitivity configuration', {base_cfg: CFG, experiment: RAIN,
    epochs: rainEpochs, source: roiSource,
    support: 'T0 + T1 + T2_pre + T2_current; fixed 20m; all surface area + WorldCover 2021 built fraction'});
  try { buildRainAnalysis(choice.pairs); }
  catch (buildError) { rainStatus.setValue('準備失敗: ' + buildError); print('SAR sensitivity build error', buildError); }
});
