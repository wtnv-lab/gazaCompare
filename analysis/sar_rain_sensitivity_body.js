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
