/* Small deterministic checks for the generated script; no GEE connection. */
'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var generated = fs.readFileSync(path.join(__dirname, '../analysis/gaza_sar_rain_sensitivity.js'), 'utf8');
function marked(begin, end) {
  var start = generated.indexOf(begin);
  var finish = generated.indexOf(end, start);
  assert(start >= 0 && finish > start, 'Generated test markers must exist');
  return generated.slice(start + begin.length, finish);
}
var context = {ee: {Reducer: {min: function() { return 'min'; }}}};
vm.createContext(context);
vm.runInContext(marked('// BEGIN PURE S1 DATE SELECTION -- also exercised by the local test file.',
  '// END PURE S1 DATE SELECTION'), context);
vm.runInContext(marked('// BEGIN RAIN COMMON METRICS -- small local tests execute these exact functions.',
  '// END RAIN COMMON METRICS'), context);

function acquisition(day, platform, orbit) {
  return {day: day, time: Date.parse(day + 'T04:00:00Z'), platform: platform || 'D',
    orbit: orbit || 94, sceneIds: ['scene_' + day]};
}
var acquisitions = ['2026-10-16', '2026-10-28', '2026-11-09'].map(function(day) { return acquisition(day); });
var options = {platform: 'D', orbit: 94, repeatDays: 12, toleranceMinutes: 10, maxAnchorOffsetDays: 12};
var pre = context.chooseS1Pair(acquisitions, Date.parse('2026-11-06T00:00:00Z'), 'before', options);
var current = context.chooseS1Pair(acquisitions, Date.parse('2026-11-12T00:00:00Z'), 'before', options);
assert(pre.ok && current.ok);
assert.strictEqual(pre.days.join(','), '2026-10-16,2026-10-28');
assert.strictEqual(current.days.join(','), '2026-10-28,2026-11-09');
assert.strictEqual(pre.acquisition2Utc, current.acquisition1Utc);
assert.strictEqual(context.chooseS1Pair([acquisitions[0], acquisitions[2]],
  Date.parse('2026-11-12T00:00:00Z'), 'before', options).ok, false, 'Missing 12-day partner must stop');
assert.strictEqual(context.chooseS1Pair([acquisitions[1], acquisition('2026-11-09', 'C')],
  Date.parse('2026-11-12T00:00:00Z'), 'before', options).reason, 'MIXED_PLATFORM_OR_ORBIT');
assert.strictEqual(context.chooseS1Pair([acquisitions[1], acquisition('2026-11-09', 'D', 95)],
  Date.parse('2026-11-12T00:00:00Z'), 'before', options).reason, 'MIXED_PLATFORM_OR_ORBIT');
var offset = acquisition('2026-10-16');
offset.time -= 10 * 60000;
assert(context.chooseS1Pair([offset, acquisitions[1]], Date.parse('2026-11-06T00:00:00Z'), 'before', options).ok);
offset.time -= 1;
assert.strictEqual(context.chooseS1Pair([offset, acquisitions[1]],
  Date.parse('2026-11-06T00:00:00Z'), 'before', options).ok, false, 'Tolerance exceeded by 1 ms must stop');

// Minimal pixel arithmetic adapter. It runs the actual generated common-mask
// and metric functions and tests unequal area weights and changing coverage.
function Pixels(values, valid) {
  this.values = values;
  this.valid = valid || values.map(function() { return true; });
}
Pixels.prototype.mask = function() { return new Pixels(this.valid.map(function(x) { return x ? 1 : 0; })); };
Pixels.prototype.reduce = function() { return this; };
Pixels.prototype.rename = function(name) { var out = new Pixels(this.values, this.valid); out.name = name; return out; };
Pixels.prototype.updateMask = function(other) {
  var self = this;
  return new Pixels(this.values, this.valid.map(function(ok, index) {
    return ok && other.valid[index] && Boolean(other.values[index]);
  }));
};
Pixels.prototype.binary = function(other, op) {
  var self = this;
  var image = other instanceof Pixels;
  return new Pixels(this.values.map(function(value, index) {
    return op(value, image ? other.values[index] : other);
  }), this.valid.map(function(ok, index) { return ok && (!image || other.valid[index]); }));
};
Pixels.prototype.and = function(other) { return this.binary(other, function(a, b) { return a && b ? 1 : 0; }); };
Pixels.prototype.multiply = function(other) { return this.binary(other, function(a, b) { return a * b; }); };
Pixels.prototype.subtract = function(other) { return this.binary(other, function(a, b) { return a - b; }); };
Pixels.prototype.lt = function(other) { return this.binary(other, function(a, b) { return a < b ? 1 : 0; }); };
Pixels.prototype.lte = function(other) { return this.binary(other, function(a, b) { return a <= b ? 1 : 0; }); };
Pixels.prototype.gt = function(other) { return this.binary(other, function(a, b) { return a > b ? 1 : 0; }); };
Pixels.prototype.gte = function(other) { return this.binary(other, function(a, b) { return a >= b ? 1 : 0; }); };
Pixels.prototype.not = function() { return new Pixels(this.values.map(function(value) { return value ? 0 : 1; }), this.valid); };
Pixels.prototype.sum = function() {
  var self = this;
  return this.values.reduce(function(sum, value, index) { return sum + (self.valid[index] ? value : 0); }, 0);
};
function delta(vv, vh) { return {select: function(name) { return name === 'VV' ? vv : vh; }}; }
var all = new Pixels([1, 1, 1, 1, 1, 1]);
var preSupport = new Pixels(all.values, [true, true, true, true, false, true]);
var currentSupport = new Pixels(all.values, [true, true, true, true, true, false]);
var common = context.commonSarSupport([all, all, preSupport, currentSupport]);
var originalCurrent = context.commonSarSupport([all, all, currentSupport]);
var builtWeights = new Pixels([1, 2, 3, 4, 5, 6]);
var weights = builtWeights.updateMask(common);
assert.strictEqual(weights.sum(), 10, 'All four epochs share one 10 km2 denominator');
assert.strictEqual(builtWeights.updateMask(originalCurrent).sum(), 15, 'Original current support differs');
var preVV = new Pixels([-4, -1, 0, 4, -9, -9]);
var currentVV = new Pixels([-2, -3, 2, -4, -10, -10]);
var bands = [];
context.appendSignedBands(bands, 'pre', delta(preVV, preVV), weights);
context.appendSignedBands(bands, 'current', delta(currentVV, currentVV), weights);
context.appendTransitionBands(bands, 'blue_lt0', preVV.lt(0), currentVV.lt(0), weights);
context.appendTransitionBands(bands, 'blue_lte_m3', preVV.lte(-3), currentVV.lte(-3), weights);
var sums = {};
bands.forEach(function(image) { sums[image.name] = image.sum(); });
assert.strictEqual(sums.pre_vv_lt0, 3);
assert.strictEqual(sums.current_vv_lt0, 7);
assert.strictEqual(sums.current_vv_lte_m2, 7, 'Include exact -2 dB boundary');
assert.strictEqual(sums.current_vv_lte_m3, 6, 'Include exact -3 dB boundary');
assert.strictEqual(sums.current_vv_lte_m4, 4, 'Include exact -4 dB boundary');
assert.strictEqual(sums.pre_vv_lte_m3 + sums.pre_vv_gte_p3 + sums.pre_vv_within3, weights.sum());
assert.strictEqual(sums.current_vv_lte_m3 + sums.current_vv_gte_p3 + sums.current_vv_within3, weights.sum());
assert.strictEqual(sums.blue_lt0_new, 4);
assert.strictEqual(sums.blue_lt0_persistent, 3);
assert.strictEqual(sums.blue_lt0_left, 0);
assert.strictEqual(sums.blue_lte_m3_new, 6);
assert.strictEqual(sums.blue_lte_m3_persistent, 0);
assert.strictEqual(sums.blue_lte_m3_left, 1);
assert.strictEqual(sums.current_vv_lte_m3 - sums.pre_vv_lte_m3,
  sums.blue_lte_m3_new - sums.blue_lte_m3_left);
assert.strictEqual(sums.pre_dVV_weighted / weights.sum(), 1);
assert.strictEqual(sums.current_dVV_weighted / weights.sum(), -1.8);
assert.strictEqual(currentVV.subtract(preVV).multiply(weights).sum(),
  sums.current_dVV_weighted - sums.pre_dVV_weighted, 'Common-support difference cancels the baseline');
assert.strictEqual(builtWeights.updateMask(context.commonSarSupport([all,
  new Pixels(all.values, [false, false, false, false, false, false])])).sum(), 0);

// All-surface and built-up measures use the same support but distinct area
// weights/denominators. Exercise the actual report builder to catch accidental
// use of the built-up denominator in the all-surface results (and vice versa).
var allWeights = new Pixels([10, 10, 10, 10, 10, 10]).updateMask(common);
var dailyVV = new Pixels([-4, -3, 2, 0, -20, -20]);
var daily = [{id: 'daily_check', from: 'a', to: 'b', delta: delta(dailyVV, dailyVV)}];
var preDelta = delta(preVV, preVV);
var currentDelta = delta(currentVV, currentVV);
var shiftDelta = delta(currentVV.subtract(preVV), currentVV.subtract(preVV));
var scopedBands = [];
context.appendRainScopeBands(scopedBands, '', preDelta, currentDelta, shiftDelta, weights, daily);
context.appendRainScopeBands(scopedBands, 'all_', preDelta, currentDelta, shiftDelta, allWeights, daily);
var scopedSums = {};
scopedBands.forEach(function(image) {
  assert(!(image.name in scopedSums), 'No duplicate band names across scopes');
  scopedSums[image.name] = image.sum();
});
Object.keys(sums).forEach(function(name) { assert.strictEqual(scopedSums[name], sums[name], 'Built-up metrics are unchanged'); });
var builtReport = context.rainScopeReport(scopedSums, '', weights.sum(), daily);
var allReport = context.rainScopeReport(scopedSums, 'all_', allWeights.sum(), daily);
assert.strictEqual(builtReport.pre.vv_lt0_pct, 30);
assert.strictEqual(allReport.pre.vv_lt0_pct, 50);
assert.strictEqual(builtReport.current.vv_lte_m3_pct, 60);
assert.strictEqual(allReport.current.vv_lte_m3_pct, 50);
assert.strictEqual(builtReport.pre.mean_dVV_db, 1);
assert.strictEqual(allReport.pre.mean_dVV_db, -0.25);
assert.strictEqual(allReport.current.mean_dVV_db, -1.75);
assert.strictEqual(allReport.shift.mean_dVV_db, -1.5);
assert.strictEqual(builtReport.blue_lte_m3_transitions.new_pct, 60);
assert.strictEqual(allReport.blue_lte_m3_transitions.new_pct, 50);
assert.strictEqual(builtReport.daily_changes[0].vv_lt_m3_pct, 10);
assert.strictEqual(allReport.daily_changes[0].vv_lt_m3_pct, 25, 'Daily threshold is strict < -3 dB');
assert.strictEqual(allReport.daily_changes[0].mean_dVV_db, -1.25);
var noSupport = context.rainScopeReport({}, 'all_', 0, daily);
assert.strictEqual(noSupport.pre.mean_dVV_db, null);
assert.strictEqual(noSupport.current.vv_lt0_km2, null);
assert.strictEqual(noSupport.blue_lt0_transitions.new_pct, null);
assert.strictEqual(noSupport.daily_changes[0].vv_lt_m3_pct, null);
console.log('PASS: pair selection, tolerance/track rejection, common support, weighted thresholds/transitions, baseline cancellation, separate built/all-surface denominators, and null support.');
