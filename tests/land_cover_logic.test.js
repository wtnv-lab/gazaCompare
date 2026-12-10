/*
 * Local regression checks for the actual GEE script's decision expressions.
 * Run: node tests/land_cover_logic.test.js
 * The tiny scalar/band mock below does NOT validate Earth Engine APIs, raster
 * reprojection, cloud processing, execution cost, or scientific accuracy.
 */
'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var source = fs.readFileSync(path.join(__dirname, '../app/gaza_sentinel_land_cover.js'), 'utf8');
var checks = 0;

function extractFunction(name) {
  var start = source.indexOf('function ' + name + '(');
  assert(start >= 0, 'Missing implementation: ' + name);
  var brace = source.indexOf('{', start);
  var depth = 0;
  var quote = '';
  var comment = '';
  for (var i = brace; i < source.length; i++) {
    var ch = source[i];
    var next = source[i + 1];
    if (comment === '//') { if (ch === '\n') comment = ''; continue; }
    if (comment === '/*') { if (ch === '*' && next === '/') { comment = ''; i++; } continue; }
    if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = ''; continue; }
    if (ch === '/' && (next === '/' || next === '*')) { comment = ch + next; i++; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}

function Img(value, names, masks) {
  this.values = Array.isArray(value) ? value : [value];
  this.names = names || this.values.map(function(_, i) { return 'b' + i; });
  this.masks = masks || this.values.map(function() { return true; });
}
function img(value) { return value instanceof Img ? value : new Img(value); }
function binary(left, right, fn) {
  right = img(right);
  var length = Math.max(left.values.length, right.values.length);
  var values = [], masks = [];
  for (var i = 0; i < length; i++) {
    var a = left.values.length === 1 ? 0 : i;
    var b = right.values.length === 1 ? 0 : i;
    values.push(fn(left.values[a], right.values[b]));
    masks.push(left.masks[a] && right.masks[b]);
  }
  return new Img(values, left.values.length === length ? left.names : right.names, masks);
}
var operators = {
  add: function(a, b) { return a + b; }, subtract: function(a, b) { return a - b; },
  multiply: function(a, b) { return a * b; }, divide: function(a, b) { return a / b; },
  max: Math.max, min: Math.min, eq: function(a, b) { return Number(a === b); },
  neq: function(a, b) { return Number(a !== b); },
  gte: function(a, b) { return Number(a >= b); }, gt: function(a, b) { return Number(a > b); },
  lte: function(a, b) { return Number(a <= b); }, lt: function(a, b) { return Number(a < b); },
  and: function(a, b) { return Number(Boolean(a && b)); }, or: function(a, b) { return Number(Boolean(a || b)); }
};
Object.keys(operators).forEach(function(name) {
  Img.prototype[name] = function(other) { return binary(this, other, operators[name]); };
});
Img.prototype.abs = function() { return new Img(this.values.map(Math.abs), this.names, this.masks); };
Img.prototype.exp = function() { return new Img(this.values.map(Math.exp), this.names, this.masks); };
Img.prototype.clamp = function(minimum, maximum) {
  return new Img(this.values.map(function(v) { return Math.max(minimum, Math.min(maximum, v)); }), this.names, this.masks);
};
Img.prototype.sqrt = function() { return new Img(this.values.map(Math.sqrt), this.names, this.masks); };
Img.prototype.round = function() { return new Img(this.values.map(Math.round), this.names, this.masks); };
Img.prototype.not = function() { return this.eq(0); };
Img.prototype.mask = function() { return new Img(this.masks.map(Number), this.names); };
Img.prototype.updateMask = function(other) {
  var output = binary(this, other, function(a) { return a; });
  other = img(other);
  output.masks = output.masks.map(function(m, i) {
    return m && Boolean(other.values[other.values.length === 1 ? 0 : i]);
  });
  return output;
};
Img.prototype.unmask = function(value) {
  return new Img(this.values.map(function(v, i) { return this.masks[i] ? v : value; }, this), this.names);
};
Img.prototype.where = function(condition, value) {
  condition = img(condition);
  return new Img(this.values.map(function(v, i) {
    var j = condition.values.length === 1 ? 0 : i;
    return condition.masks[j] && condition.values[j] ? value : v;
  }), this.names, this.masks);
};
Img.prototype.select = function(name) {
  if (Array.isArray(name)) {
    var selected = name.map(function(band) { return this.names.indexOf(band); }, this);
    selected.forEach(function(index) { assert(index >= 0, 'Unknown mocked band'); });
    return new Img(selected.map(function(i) { return this.values[i]; }, this), name,
      selected.map(function(i) { return this.masks[i]; }, this));
  }
  var index = this.names.indexOf(name);
  assert(index >= 0, 'Unknown mocked band: ' + name);
  return new Img(this.values[index], [name], [this.masks[index]]);
};
Img.prototype.rename = function(names) {
  return new Img(this.values, Array.isArray(names) ? names : [names], this.masks);
};
Img.prototype.reduce = function(reducer) {
  var values = this.values.filter(function(_, i) { return this.masks[i]; }, this);
  var result = reducer === 'max' ? Math.max.apply(null, values) :
    reducer === 'min' ? Math.min.apply(null, values) : values.reduce(function(a, b) { return a + b; }, 0);
  return new Img(result, ['reduced'], [values.length > 0]);
};
Img.prototype.toByte = function() {
  return new Img(this.values.map(function(v) { return Math.max(0, Math.min(255, Math.floor(v))); }), this.names, this.masks);
};
['toFloat', 'toDouble', 'set', 'setDefaultProjection', 'clip'].forEach(function(name) {
  Img.prototype[name] = function() { return this; };
});
function Collection(images) { this.images = images; }
Collection.prototype.map = function(fn) { return new Collection(this.images.map(fn)); };
Collection.prototype.select = function(name) { return new Collection(this.images.map(function(im) { return im.select(name); })); };
Collection.prototype.qualityMosaic = function(name) {
  var available = this.images.filter(function(im) { return im.select(name).masks[0]; });
  if (!available.length) {
    var first = this.images[0];
    return new Img(first.values.map(function() { return 0; }), first.names, first.masks.map(function() { return false; }));
  }
  return available.reduce(function(best, im) { return value(im.select(name)) > value(best.select(name)) ? im : best; });
};
Collection.prototype.count = function() {
  return new Img(this.images.filter(function(im) { return im.masks[0]; }).length);
};
Collection.prototype.median = function() {
  var values = this.images.filter(function(im) { return im.masks[0]; }).map(function(im) { return im.values[0]; })
    .sort(function(a, b) { return a - b; });
  var middle = Math.floor(values.length / 2);
  var value = values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
  return new Img(value || 0, ['ndvi'], [values.length > 0]);
};
Collection.prototype.sum = function() {
  var first = this.images[0];
  return new Img(first.values.map(function(_, i) {
    return this.images.reduce(function(total, im) { return total + (im.masks[i] ? im.values[i] : 0); }, 0);
  }, this), first.names, first.masks.map(function(_, i) {
    return this.images.some(function(im) { return im.masks[i]; });
  }, this));
};
var context = {
  ee: {Image: {constant: img, pixelArea: function() { return img(400); }, cat: function(images) {
    return new Img([].concat.apply([], images.map(function(im) { return im.values; })),
      [].concat.apply([], images.map(function(im) { return im.names; })),
      [].concat.apply([], images.map(function(im) { return im.masks; })));
  }}, Reducer: {max: function() { return 'max'; }, min: function() { return 'min'; }, sum: function() { return 'sum'; }},
    ImageCollection: {fromImages: function(images) { return new Collection(images); }}},
  projection: {}, gaza: {},
  opticalNative: function() { return {}; }
};
['settings', 'sarConfig', 'epochs', 'sites', 'sarCandidateColor', 'transitionClasses', 'pairCoverSarGroups', 'classes'].forEach(function(name) {
  var match = source.match(new RegExp('var ' + name + ' = ([\\s\\S]*?);\\n'));
  assert(match, 'Missing configuration: ' + name);
  vm.runInNewContext(match[0], context);
});
['surfaceClass', 'legacySurfaceClass', 'builtBareSupport', 'seasonalDecline', 'seasonalEpoch', 'sarStandardError', 'sarQualified', 'sarCompare',
  'candidateTransitions', 'validatePairs', 'makeStatistics', 'renderStatistics', 'formatHa', 'surfaceDisplayValues',
  'seasonPeriod', 'clearDayPriority', 'selectClearDays', 'surfaceDisplayClass', 'pairCoverComparison',
  'getPairCover', 'allValid', 'siteGeometry', 'sarUrbanRgb', 'sarUrbanDifference',
  'bareGainComparison', 'getBareGain'].forEach(function(name) {
  vm.runInNewContext(extractFunction(name), context);
});
function test(name, fn) { fn(); checks++; console.log('PASS ' + name); }
function value(im) { return im.values[0]; }
function close(actual, expected) { assert(Math.abs(actual - expected) < 1e-9, actual + ' != ' + expected); }
function probabilities(built, bare, water) {
  return new Img([built, bare, water, 1 - built - bare - water], ['built', 'bare', 'water', 'trees']);
}

test('default whole-area selection bypasses buffering and individual sites use updated clipped radii', function() {
  var calls = [], clippedCircle = {};
  context.ee.Geometry = {Point: function(coords) {
    calls.push(Array.from(coords));
    return {buffer: function(radius, error) {
      calls.push([radius, error]);
      return {intersection: function(boundary, intersectionError) {
        assert.strictEqual(boundary, context.gaza);
        assert.strictEqual(intersectionError, 1);
        return clippedCircle;
      }};
    }};
  }};
  assert.strictEqual(context.sites[0].wholeArea, true);
  assert.strictEqual(context.siteGeometry(context.sites[0]), context.gaza);
  assert.strictEqual(calls.length, 0, 'Whole-area mode must not create a buffer');
  var expectedRadii = {
    'ガザ市': 3500,
    'デイル・アル・バラ': 3500,
    'シュジャイヤ（地図リンク）': 1000,
    'テル・アルハワ': 1000,
    'ジャバリア中心部': 1000,
    'シュジャイヤ（指定座標）': 1000,
    'ハンユニス中心部': 1000,
    'ラファ中心部': 1000
  };
  assert.strictEqual(context.sites.length, Object.keys(expectedRadii).length + 1);
  assert.deepStrictEqual(Array.from(context.sites.slice(1), function(site) { return site.name; }).sort(), Object.keys(expectedRadii).sort());
  context.sites.slice(1).forEach(function(site) {
    calls.length = 0;
    assert.strictEqual(site.radius, expectedRadii[site.name], site.name + ' radius');
    assert.strictEqual(context.siteGeometry(site), clippedCircle);
    assert.deepStrictEqual(calls, [[site.lon, site.lat], [expectedRadii[site.name], 1]], site.name + ' geometry arguments');
  });
});
test('SAR Urban uses linear sigma0 values after dB conversion with fixed RGB channel roles', function() {
  var input = new Img([-10, -20], ['VV', 'VH']);
  var result = context.sarUrbanRgb(input);
  assert.deepStrictEqual(Array.from(result.names), ['red', 'green', 'blue']);
  assert.strictEqual(value(result.select('red')), 0);
  close(value(result.select('green')), 0.1);
  close(value(result.select('blue')), 0.08);
  result = context.sarUrbanRgb(new Img([0, -10], ['VV', 'VH']));
  assert.strictEqual(value(result.select('red')), 1);
  close(value(result.select('green')), 1);
  close(value(result.select('blue')), 0.8);
  assert.deepStrictEqual(input.values, [-10, -20], 'Display conversion must not alter source observations');
});
test('SAR Urban red switches around its fixed threshold and all channels are bounded', function() {
  var threshold = 0.5 / 5.5;
  function db(linear) { return 10 * Math.log(linear) / Math.LN10; }
  var below = context.sarUrbanRgb(new Img([-10, db(threshold * (1 - 1e-6))], ['VV', 'VH']));
  var above = context.sarUrbanRgb(new Img([-10, db(threshold * (1 + 1e-6))], ['VV', 'VH']));
  assert.strictEqual(value(below.select('red')), 0);
  assert.strictEqual(value(above.select('red')), 1);
  var saturated = context.sarUrbanRgb(new Img([3, 0], ['VV', 'VH']));
  saturated.values.forEach(function(v) { assert.strictEqual(v, 1); });
  var weak = context.sarUrbanRgb(new Img([-1000, -1000], ['VV', 'VH']));
  weak.values.forEach(function(v) { assert(v >= 0 && v <= 1); close(v, 0); });
});
test('SAR Urban retains missing observations rather than painting them as observed zeros', function() {
  var missing = context.sarUrbanRgb(new Img([-10, -20], ['VV', 'VH'], [false, false]));
  assert.deepStrictEqual(missing.masks, [false, false, false]);
  var partial = context.sarUrbanRgb(new Img([-10, -20], ['VV', 'VH'], [false, true]));
  assert.deepStrictEqual(partial.masks, [true, false, true], 'Channel masks follow their source polarization');
});
test('SAR Urban differences reject a tiny binary-red threshold crossing and clipped equal colors', function() {
  var thresholdDb = 10 * Math.log(0.5 / 5.5) / Math.LN10;
  var crossing = context.sarUrbanDifference(
    new Img([-10, thresholdDb - 0.01], ['VV', 'VH']),
    new Img([-10, thresholdDb + 0.01], ['VV', 'VH']), img(1));
  assert.strictEqual(value(crossing.rgb.select('red')), 1);
  assert.strictEqual(value(crossing.visible), 0, 'RGB threshold alone is not a 3 dB physical change');
  var clipped = context.sarUrbanDifference(new Img([3, 0], ['VV', 'VH']), new Img([6, 3], ['VV', 'VH']), img(1));
  clipped.rgb.values.forEach(function(v) { assert.strictEqual(v, 0); });
  assert.strictEqual(value(clipped.visible), 0, 'Identical clipped RGB must not create a display-difference mark');
});
test('SAR Urban differences include a 3 dB change in either polarization and either direction', function() {
  var before = new Img([-10, -20], ['VV', 'VH']);
  [[-7, -20], [-13, -20], [-10, -17], [-10, -23]].forEach(function(values) {
    var result = context.sarUrbanDifference(before, new Img(values, ['VV', 'VH']), img(1));
    assert.strictEqual(value(result.visible), 1);
    assert(result.rgb.values.some(function(v) { return v > 0; }));
  });
});
test('SAR Urban difference preserves observed zero and missing common coverage as distinct states', function() {
  var before = new Img([-10, -20], ['VV', 'VH']);
  var zero = context.sarUrbanDifference(before, before, img(1));
  assert.strictEqual(value(zero.visible), 0);
  assert.strictEqual(zero.visible.masks[0], true);
  zero.rgb.values.forEach(function(v) { assert.strictEqual(v, 0); });
  var missing = context.sarUrbanDifference(before, new Img([-7, -20], ['VV', 'VH']), img(0));
  assert.strictEqual(missing.visible.masks[0], false);
  assert.deepStrictEqual(missing.rgb.masks, [false, false, false]);
});
test('both SAR Urban displays reuse the exact joint-cover statistics and chart values', function() {
  var getPairCover = context.getPairCover;
  context.getSurface = function() { return {landWeight: img(0.75)}; };
  context.getUrbanWeight = function() { throw new Error('SAR Urban must retain the joint land denominator'); };
  context.getPairCover = function() {
    return {common: img(0.5), comparisons: [null,
      context.pairCoverComparison(img(1), img(2), img(3), img(1)),
      context.pairCoverComparison(img(2), img(0), img(-3), img(1))]};
  };
  try {
    var joint = context.makeStatistics('pairCover');
    var values = {}, charts = [];
    joint.names.forEach(function(name, i) { values[name] = joint.values[i]; });
    context.note = function() {};
    context.chart = function(parent, title, labels, series, rows) { charts.push(rows); };
    context.renderStatistics({}, values, {name: 'test', radius: 750}, 'pairCover');
    var expected = JSON.stringify(charts);
    ['sarUrban', 'sarUrbanDiff'].forEach(function(mode) {
      var urban = context.makeStatistics(mode);
      assert.deepStrictEqual(urban.names, joint.names);
      assert.deepStrictEqual(urban.values, joint.values);
      assert.deepStrictEqual(urban.masks, joint.masks);
      close(value(urban.select('common_ha')), 0.015);
      charts = [];
      context.renderStatistics({}, values, {name: 'test', radius: 750}, mode);
      assert.strictEqual(JSON.stringify(charts), expected);
    });
  } finally { context.getPairCover = getPairCover; }
});

function classSupports(built, bare) { return new Img([built, bare], ['built', 'bare']); }
test('strict surface classes require repeated high-confidence built or bare evidence', function() {
  var support = classSupports(2, 2), days = img(3);
  assert.strictEqual(value(context.surfaceClass(img(0.30), probabilities(0.7, 0.1, 0.1), support, days)), 1);
  assert.strictEqual(value(context.surfaceClass(img(0.20), probabilities(0.60, 0.3, 0.05), support, days)), 2);
  assert.strictEqual(value(context.surfaceClass(img(0.20), probabilities(0.1, 0.60, 0.1), support, days)), 3);
  assert.strictEqual(value(context.surfaceClass(img(0.20), probabilities(0.1, 0.1, 0.7), support, days)), 4);
  assert.strictEqual(value(context.surfaceClass(img(0.20), probabilities(0.5, 0.5, 0), support, days)), 0);
  assert.strictEqual(value(context.surfaceClass(img(0.20), probabilities(0.5999, 0.3, 0.05), support, days)), 0);
  assert(!/radar|sar|candidate/i.test(extractFunction('surfaceClass')), 'Surface classification depends on SAR');
});
test('confidence averages cannot replace minimum supporting days or the two-thirds vote', function() {
  var p = probabilities(0.7, 0.1, 0.1);
  assert.strictEqual(value(context.surfaceClass(img(0.2), p, classSupports(1, 0), img(1))), 0,
    'One confident observation remains unconfirmed even with 100 percent support');
  assert.strictEqual(value(context.surfaceClass(img(0.2), p, classSupports(2, 0), img(3))), 2);
  assert.strictEqual(value(context.surfaceClass(img(0.2), p, classSupports(2, 0), img(4))), 0,
    'Two supporting days among four valid days are not a two-thirds majority');
  assert.strictEqual(value(context.surfaceClass(img(0.2), p, classSupports(3, 0), img(4))), 2);
  assert.strictEqual(value(context.surfaceClass(img(0.2), probabilities(0.1, 0.7, 0.1), classSupports(0, 2), img(4))), 0);
  var masked = context.surfaceClass(new Img(0.2, ['ndvi'], [false]), p, classSupports(2, 0), img(3));
  assert.strictEqual(masked.masks[0], false, 'Missing optical data is not an observed class-0 state');
});
test('daily optical support requires contemporaneous NDVI and retains negative votes', function() {
  var supported = context.builtBareSupport(img(0.2999), probabilities(0.6, 0.3, 0.05));
  assert.deepStrictEqual(supported.values, [1, 0]);
  assert.deepStrictEqual(supported.masks, [true, true]);
  var green = context.builtBareSupport(img(0.30), probabilities(0.8, 0.1, 0.05));
  assert.deepStrictEqual(green.values, [0, 0]);
  assert.deepStrictEqual(green.masks, [true, true], 'A valid contrary day stays in the vote denominator');
  var gap = context.builtBareSupport(new Img(0.2, ['ndvi'], [false]), probabilities(0.8, 0.1, 0.05));
  assert.deepStrictEqual(gap.masks, [false, false], 'An observation gap must not become a negative vote');
  var days = [
    {ndvi: 0.40, built: 0.95}, {ndvi: 0.31, built: 0.95},
    {ndvi: 0.10, built: 0.80}, {ndvi: 0.10, built: 0.10}
  ];
  var votes = new Collection(days.map(function(day) {
    return context.builtBareSupport(img(day.ndvi), probabilities(day.built, 0.01, 0.01));
  })).sum();
  assert.strictEqual(value(votes.select('built')), 1);
  assert.strictEqual(value(context.surfaceClass(img(0.205), probabilities(0.70, 0.01, 0.01), votes, img(4))), 0,
    'DW evidence on different high-NDVI days cannot validate a low-NDVI period median');
});
test('identical mean confidence cannot conceal a single-day artificial-surface spike', function() {
  function classify(values) {
    var supports = new Collection(values.map(function(built) {
      return context.builtBareSupport(img(0.2), probabilities(built, 0, 0));
    })).sum();
    var mean = values.reduce(function(sum, p) { return sum + p; }, 0) / values.length;
    return context.surfaceClass(img(0.2), probabilities(mean, 0, 0), supports, img(values.length));
  }
  assert.strictEqual(value(classify([0.7, 0.7, 0.4])), 2);
  assert.strictEqual(value(classify([1, 0.4, 0.4])), 0);
});
test('legacy class rule retains the original SAR-baseline built decision', function() {
  assert.strictEqual(value(context.legacySurfaceClass(img(0.2), probabilities(0.5, 0.3, 0.1))), 2);
  assert.strictEqual(value(context.legacySurfaceClass(img(0.2), probabilities(0.5, 0.5, 0))), 0);
  assert.strictEqual(value(context.legacySurfaceClass(img(0.30), probabilities(0.7, 0.1, 0.1))), 1);
  assert.strictEqual(value(context.surfaceClass(img(0.2), probabilities(0.5, 0.3, 0.1), classSupports(0, 0), img(3))), 0,
    'The stricter current classification must not redefine the frozen legacy baseline');
});
test('the SAR baseline continues to use the legacy optical inputs and union before aggregation', function() {
  var baselineSource = {}, calls = [];
  var baselineContext = {
    ndviPeriod: function(window, fixed) {
      calls.push(['ndvi', window, fixed]);
      return {ndvi: img(0.2), valid: img(1)};
    },
    legacyProbabilityPeriod: function(source, fixed) {
      calls.push(['legacy', source, fixed]);
      return {probabilities: probabilities(0.5, 0.3, 0.1), valid: img(1)};
    },
    legacySurfaceClass: context.legacySurfaceClass,
    probabilityPeriod: function() { throw new Error('The frozen SAR baseline must not use the stricter daily evidence'); },
    gaza: {}
  };
  baselineSource.window = {};
  vm.runInNewContext(extractFunction('legacyBuiltBaseline'), baselineContext);
  assert.strictEqual(value(baselineContext.legacyBuiltBaseline(baselineSource)), 1);
  assert.deepStrictEqual(calls, [['ndvi', baselineSource.window, false], ['legacy', baselineSource, false]]);
  var weights = [], world = img(10);
  world.projection = function() { return {}; };
  var weightContext = {
    caches: {preview: {}, analysis: {}}, sources: [baselineSource], worldCover: world, gaza: {},
    legacyBuiltBaseline: function(source) {
      assert.strictEqual(source, baselineSource);
      return img(1);
    },
    getSurface: function() { throw new Error('Current cover uncertainty must not shrink the historical SAR denominator'); },
    gridMean: function(im) { weights.push(value(im)); return img(0.75); }
  };
  vm.runInNewContext(extractFunction('getUrbanWeight'), weightContext);
  close(value(weightContext.getUrbanWeight(true)), 0.75);
  assert.deepStrictEqual(weights, [1], 'Union must occur on the native binary baseline before fractional averaging');
});
test('four display groups combine bare and uncertain surfaces without changing internal classes', function() {
  var values = {t0_c0: 5, t0_c1: 10, t0_c2: 20, t0_c3: 30, t0_c4: 35};
  var result = context.surfaceDisplayValues(values, 0);
  assert.strictEqual(result.length, 4);
  [10, 20, 35, 35].forEach(function(expected, i) { assert.strictEqual(result[i], expected); });
  close(result.reduce(function(total, v) { return total + v; }, 0), 100);
  assert.strictEqual(values.t0_c0, 5, 'Display must not alter internal statistics');
  assert.strictEqual(values.t0_c3, 30);
  [undefined, null, NaN, Infinity].forEach(function(missing) {
    values.t0_c0 = missing;
    assert.strictEqual(context.surfaceDisplayValues(values, 0)[2], null,
      'A missing component cannot be presented as a complete combined area');
    values.t0_c0 = 5; values.t0_c3 = missing;
    assert.strictEqual(context.surfaceDisplayValues(values, 0)[2], null);
    values.t0_c3 = 30;
  });
  values.t0_c0 = 0; values.t0_c3 = 0;
  assert.strictEqual(context.surfaceDisplayValues(values, 0)[2], 0, 'Observed zero remains zero');
  [0, 1, 2, 3, 4].forEach(function(code) {
    var original = img(code);
    assert.strictEqual(value(context.surfaceDisplayClass(original)), code === 0 ? 3 : code);
    assert.strictEqual(value(original), code, 'Display remapping must leave the source class unchanged');
  });
  assert.strictEqual(context.surfaceDisplayClass(new Img(0, ['cover'], [false])).masks[0], false,
    'An observation gap must not become an observed brown pixel');
});
test('bare transitions require two known classes and distinguish uncertainty from missing coverage', function() {
  [0, 1, 2, 3, 4].forEach(function(before) {
    [0, 1, 2, 3, 4].forEach(function(after) {
      var known = before > 0 && after > 0;
      var wasBare = before === 3, isBare = after === 3;
      var gain = !wasBare && isBare;
      var result = context.bareGainComparison(img(before), img(after), img(1));
      assert.strictEqual(value(result.compared), Number(known));
      assert.strictEqual(value(result.uncertain), Number(!known));
      assert.strictEqual(result.uncertain.masks[0], true, 'Class-0 uncertainty is observed data');
      ['gain', 'loss', 'retained', 'before', 'after', 'origin'].forEach(function(key) {
        assert.strictEqual(result[key].masks[0], known, key + ' must exclude unresolved transitions');
      });
      if (known) {
        assert.strictEqual(value(result.gain), Number(gain));
        assert.strictEqual(value(result.loss), Number(wasBare && !isBare));
        assert.strictEqual(value(result.retained), Number(wasBare && isBare));
        assert.strictEqual(value(result.before), Number(wasBare));
        assert.strictEqual(value(result.after), Number(isBare));
        assert.strictEqual(value(result.origin), gain ? before : 0);
      }
    });
  });
  [img(0), new Img(1, ['common'], [false])].forEach(function(common) {
    var missing = context.bareGainComparison(img(1), img(3), common);
    ['gain', 'loss', 'retained', 'before', 'after', 'origin'].forEach(function(key) {
      assert.strictEqual(missing[key].masks[0], false, key + ' must distinguish missing coverage');
    });
    ['compared', 'uncertain'].forEach(function(key) {
      assert.strictEqual(missing[key].masks[0], common.masks[0]);
      if (common.masks[0]) assert.strictEqual(value(missing[key]), 0, 'No coverage must contribute to neither area');
    });
  });
});
test('bare analysis remains optical-only while unknown transitions are not declared changes', function() {
  var common = 1;
  context.getSurface = function() {
    return {coverCommon: img(common), optical: [{cover: img(1)}, {cover: img(0)}, {cover: img(3)}]};
  };
  function forbidSar() { throw new Error('Bare-group change must not depend on SAR or urban coverage'); }
  context.getPair = forbidSar; context.getRadar = forbidSar; context.getUrbanWeight = forbidSar;
  context.caches = {preview: {}, analysis: {}};
  var result = context.getBareGain(true);
  assert.strictEqual(value(result.common), 1);
  [1, 2].forEach(function(i) {
    assert.strictEqual(value(result.comparisons[i].uncertain), 1);
    assert.strictEqual(result.comparisons[i].gain.masks[0], false);
    assert.strictEqual(result.comparisons[i].retained.masks[0], false);
  });
  common = 0; context.caches = {preview: {}, analysis: {}};
  result = context.getBareGain(true);
  assert.strictEqual(value(result.common), 0);
  assert.strictEqual(result.comparisons[1].gain.masks[0], false);
});
test('bare-group weighted areas conserve gain origins and gross versus net change', function() {
  var previous, current, coverage;
  context.getSurface = function() {
    return {landWeight: img(0.49), coverCommon: img(coverage),
      optical: [{cover: img(previous)}, {cover: img(current)}, {cover: img(previous)}]};
  };
  function forbidSar() { throw new Error('Bare-group statistics must use optical land area only'); }
  context.getPair = forbidSar; context.getRadar = forbidSar; context.getUrbanWeight = forbidSar;
  [0, 0.5, 1].forEach(function(common) {
    coverage = common;
    [0, 1, 2, 3, 4].forEach(function(before) {
      previous = before;
      [0, 1, 2, 3, 4].forEach(function(after) {
        current = after; context.caches = {preview: {}, analysis: {}};
        var bands = context.makeStatistics('bareGain');
        assert.strictEqual(bands.names.length, 22);
        var domain = value(bands.select('common_ha'));
        close(domain, 0.0196 * common);
        assert(domain <= value(bands.select('land_ha')) + 1e-12);
        [1, 2].forEach(function(i) {
          var prefix = 'bare_p' + i + '_';
          var compared = value(bands.select(prefix + 'compared'));
          var uncertain = value(bands.select(prefix + 'uncertain'));
          close(compared + uncertain, domain);
          close(compared, before > 0 && after > 0 ? domain : 0);
          var gain = value(bands.select(prefix + 'gain'));
          var loss = value(bands.select(prefix + 'loss'));
          var retained = value(bands.select(prefix + 'retained'));
          var beforeArea = value(bands.select(prefix + 'before'));
          var afterArea = value(bands.select(prefix + 'after'));
          var origins = [1, 2, 4].reduce(function(total, code) {
            return total + value(bands.select(prefix + 'from' + code));
          }, 0);
          close(gain, origins);
          close(afterArea - beforeArea, gain - loss);
          close(beforeArea, retained + loss);
          close(afterArea, retained + gain);
          [gain, loss, retained, beforeArea, afterArea].forEach(function(area) {
            assert(area >= 0 && area <= compared + 1e-12);
          });
        });
      });
    });
  });
});
test('bare-group rendering distinguishes no common data from observed zero gain', function() {
  var notes = [], charts = [];
  context.note = function(parent, message) { notes.push(message); };
  context.chart = function(parent, title, labels, series, rows) { charts.push(rows); };
  context.addLegend = function() {};
  var site = {name: 'bare test', radius: 750};
  context.renderStatistics({}, {common_ha: 0}, site, 'bareGain');
  assert(notes.some(function(message) { return /共通観測がありません/.test(message); }));
  assert.strictEqual(charts.length, 0);
  var values = {common_ha: 0.0196};
  [1, 2].forEach(function(i) {
    var prefix = 'bare_p' + i + '_';
    ['gain', 'loss', 'from1', 'from2', 'from4'].forEach(function(key) { values[prefix + key] = 0; });
    ['before', 'after', 'retained', 'compared'].forEach(function(key) { values[prefix + key] = 0.0196; });
    values[prefix + 'uncertain'] = 0;
  });
  notes = [];
  context.renderStatistics({}, values, site, 'bareGain');
  assert(!notes.some(function(message) { return /共通観測がありません/.test(message); }));
  assert.strictEqual(charts.length, 1);
  assert.strictEqual(charts[0].length, 2);
  charts[0].forEach(function(row) {
    assert.strictEqual(row.length, 3);
    row.forEach(function(v) { assert.strictEqual(v, 0); });
  });
  values.bare_p1_compared = 0; values.bare_p1_uncertain = 0.0196;
  notes = []; charts = [];
  context.renderStatistics({}, values, site, 'bareGain');
  assert(notes.some(function(message) { return /判別保留.*比較できません/.test(message); }));
  assert.strictEqual(charts.length, 1);
  charts[0][0].forEach(function(v) { assert.strictEqual(v, null, 'Unresolved transitions must not draw zero-gain bars'); });
  charts[0][1].forEach(function(v) { assert.strictEqual(v, 0, 'A known pair with zero gain remains data'); });
});
test('joint cover change rejects unknown transitions and uses inclusive signed VV boundaries', function() {
  [[0, 3], [3, 0], [0, 0], [2, 0], [0, 2]].forEach(function(pair) {
    var result = context.pairCoverComparison(img(pair[0]), img(pair[1]), img(3), img(1));
    assert.strictEqual(value(result.compared), 0);
    assert.strictEqual(value(result.uncertain), 1);
    ['changed', 'destination'].forEach(function(key) {
      assert.strictEqual(result[key].masks[0], false, 'Uncertainty is neither change nor persistence');
    });
    assert.strictEqual(result.vvGroup.masks[0], true, 'The independent SAR overlay remains observable');
    assert.strictEqual(value(result.vvGroup), 1);
  });
  [1, 2, 3, 4].forEach(function(code) {
    var result = context.pairCoverComparison(img(code), img(code), img(3), img(1));
    assert.strictEqual(value(result.changed), 0);
    assert.strictEqual(value(result.destination), 0);
    assert.strictEqual(result.destination.masks[0], true, 'Destination zero is an observed unchanged known class');
  });
  [[2, 1, 1], [1, 2, 2], [2, 3, 3], [3, 4, 4]].forEach(function(row) {
    var result = context.pairCoverComparison(img(row[0]), img(row[1]), img(0), img(1));
    assert.strictEqual(value(result.changed), 1);
    assert.strictEqual(value(result.destination), row[2]);
  });
  [[-3.001, 2], [-3, 2], [-2.999, 0], [0, 0], [2.999, 0], [3, 1], [3.001, 1]].forEach(function(row) {
    var result = context.pairCoverComparison(img(1), img(2), img(row[0]), img(1));
    assert.strictEqual(value(result.vvGroup), row[1]);
    assert.strictEqual(value(result.destination), 2, 'VV cannot overwrite the destination cover class');
  });
  var missing = context.pairCoverComparison(img(1), img(2), img(3), img(0));
  ['changed', 'destination', 'vvGroup'].forEach(function(key) {
    assert.strictEqual(missing[key].masks[0], false);
  });
  ['compared', 'uncertain'].forEach(function(key) { assert.strictEqual(value(missing[key]), 0); });
});
test('joint comparison uses the optical and SAR common land domain, independent of urban masks', function() {
  var opticalCommon = 1, radarCommon = 1, land = 1;
  context.getSurface = function() {
    return {coverCommon: img(opticalCommon), land: img(land),
      optical: [{cover: img(1)}, {cover: img(2)}, {cover: img(3)}]};
  };
  context.getPair = function() {
    return {common: img(radarCommon), deltas: [null, new Img([3, -9], ['VV', 'VH']), new Img([-3, 9], ['VV', 'VH'])]};
  };
  context.getUrbanWeight = function() { throw new Error('The joint cover mode must include non-urban land'); };
  function joint() { context.caches = {preview: {}, analysis: {}}; return context.getPairCover(true); }
  var result = joint();
  assert.strictEqual(value(result.common), 1);
  assert.strictEqual(value(result.comparisons[1].vvGroup), 1, 'Only VV sets the VV group');
  assert.strictEqual(value(result.comparisons[2].vvGroup), 2);
  opticalCommon = 0; result = joint();
  assert.strictEqual(value(result.common), 0);
  assert.strictEqual(result.comparisons[1].changed.masks[0], false);
  opticalCommon = 1; radarCommon = 0; result = joint();
  assert.strictEqual(value(result.common), 0);
  assert.strictEqual(result.comparisons[2].destination.masks[0], false);
  radarCommon = 1; land = 0; result = joint();
  assert.strictEqual(value(result.common), 0);
});
test('joint cells partition comparable area and uncertainty completes the common domain', function() {
  var getPairCover = context.getPairCover;
  var comparisons, coverage;
  context.getSurface = function() { return {landWeight: img(0.6)}; };
  context.getUrbanWeight = function() { throw new Error('The joint statistics must not use urban weighting'); };
  context.getPairCover = function() { return {common: img(coverage), comparisons: comparisons}; };
  try {
    [0, 0.5, 1].forEach(function(common) {
      coverage = common;
      [[2, 1], [1, 2], [1, 3], [1, 4], [2, 2], [1, 0], [0, 3], [0, 0]].forEach(function(pair) {
        [-3, 0, 3].forEach(function(vv) {
          comparisons = [null,
            context.pairCoverComparison(img(pair[0]), img(pair[1]), img(vv), img(common)),
            context.pairCoverComparison(img(pair[1]), img(pair[0]), img(-vv), img(common))];
          var bands = context.makeStatistics('pairCover');
          var domain = value(bands.select('common_ha'));
          close(domain, 0.024 * common);
          assert(domain <= value(bands.select('land_ha')) + 1e-12);
          [1, 2].forEach(function(i) {
            var prefix = 'joint_p' + i + '_';
            var compared = value(bands.select(prefix + 'compared'));
            var uncertain = value(bands.select(prefix + 'uncertain'));
            close(compared + uncertain, domain);
            close(compared, pair[0] > 0 && pair[1] > 0 ? domain : 0);
            var total = 0, changed = 0, unchanged = 0;
            [1, 2, 3, 4, 0].forEach(function(destination) {
              [1, 2, 0].forEach(function(group) {
                var area = value(bands.select(prefix + 'c' + destination + '_v' + group));
                total += area;
                if (destination === 0) unchanged += area; else changed += area;
              });
            });
            close(total, compared);
            close(changed, value(bands.select(prefix + 'changed')));
            close(unchanged, value(bands.select(prefix + 'unchanged')));
            close(changed + unchanged, compared);
          });
        });
      });
    });
  } finally { context.getPairCover = getPairCover; }
});
test('joint rendering treats zero coverage as missing and observed no change as data', function() {
  var notes = [], charts = [];
  context.note = function(parent, message) { notes.push(message); };
  context.chart = function(parent, title, labels, series, rows) { charts.push(rows); };
  var site = {name: 'joint test', radius: 750};
  context.renderStatistics({}, {common_ha: 0}, site, 'pairCover');
  assert(notes.some(function(message) { return /共通観測がありません/.test(message); }));
  assert.strictEqual(charts.length, 0);
  var values = {common_ha: 0.024};
  [1, 2].forEach(function(i) {
    var prefix = 'joint_p' + i + '_';
    values[prefix + 'changed'] = 0; values[prefix + 'unchanged'] = 0.024;
    values[prefix + 'compared'] = 0.024; values[prefix + 'uncertain'] = 0;
    [1, 2, 3, 4, 0].forEach(function(destination) {
      [1, 2, 0].forEach(function(group) {
        values[prefix + 'c' + destination + '_v' + group] = destination === 0 && group === 0 ? 0.024 : 0;
      });
    });
  });
  notes = [];
  context.renderStatistics({}, values, site, 'pairCover');
  assert(!notes.some(function(message) { return /共通観測がありません/.test(message); }));
  assert.strictEqual(charts.length, 2);
  charts.forEach(function(rows) {
    assert.strictEqual(rows[0][0], 0);
    assert.strictEqual(rows[4][2], 0.024);
  });
  values.joint_p1_compared = 0; values.joint_p1_uncertain = 0.024;
  notes = []; charts = [];
  context.renderStatistics({}, values, site, 'pairCover');
  assert(notes.some(function(message) { return /判別保留.*比較できません/.test(message); }));
  if (charts.length === 2) {
    charts[0].forEach(function(row) { row.forEach(function(v) {
      assert.strictEqual(v, null, 'Unresolved joint cells must not draw zero-change bars');
    }); });
    assert.strictEqual(charts[1][4][2], 0.024);
  } else {
    assert.strictEqual(charts.length, 1, 'Only the unresolved pair may be omitted');
    assert.strictEqual(charts[0][4][2], 0.024);
  }
});
test('seasonal decline is strictly more than 0.20 within historical vegetation', function() {
  assert.strictEqual(value(context.seasonalDecline(img(-0.201), img(0.3))), 1);
  assert.strictEqual(value(context.seasonalDecline(img(-0.20), img(0.3))), 0);
  assert.strictEqual(value(context.seasonalDecline(img(-0.4), img(0.29))), 0);
});
test('48-day seasonal periods retain the event boundaries and contain the original windows', function() {
  var expected = [
    ['2023-08-20T00:00:00.000Z', '2023-10-07T00:00:00.000Z'],
    ['2025-10-10T09:00:00.000Z', '2025-11-27T09:00:00.000Z'],
    ['2026-09-25T00:00:00.000Z', '2026-11-12T00:00:00.000Z']
  ];
  context.epochs.forEach(function(epoch, i) {
    var period = context.seasonPeriod(epoch, i);
    assert.strictEqual(period.start, expected[i][0]);
    assert.strictEqual(period.end, expected[i][1]);
    assert.strictEqual(Date.parse(period.end) - Date.parse(period.start), 48 * 86400000);
    assert(Date.parse(period.start) <= Date.parse(epoch.start));
    assert(Date.parse(period.end) >= Date.parse(epoch.end));
    if (i === 1) assert.strictEqual(Date.parse(period.start), Date.parse(epoch.anchor));
    else assert.strictEqual(Date.parse(period.end), Date.parse(epoch.anchor));
  });
});
function clearDay(day, score, ndvi, isValid) {
  var priority = value(context.clearDayPriority(img(score), img(day)));
  return new Img([ndvi, score, day, priority], ['ndvi', 'clear_score', 'utc_day', 'priority'],
    [isValid, isValid, isValid, isValid]);
}
test('clear-day ranking prioritizes quality then earlier UTC day, independent of NDVI', function() {
  var first = context.selectClearDays(new Collection([
    clearDay(20000, 0.9, 0.8, true), clearDay(20047, 0.9001, 0.2, true), clearDay(20001, 0.9, 0.4, true)
  ]), {});
  assert.strictEqual(value(first.firstDay), 20047, 'One quality quantum must exceed the entire date range');
  assert.strictEqual(value(first.secondDay), 20000, 'Equal rounded quality prefers the earlier date');
  close(value(first.ndvi), 0.5);
  var changedNdvi = context.selectClearDays(new Collection([
    clearDay(20000, 0.9, -0.8, true), clearDay(20047, 0.9001, 0.99, true), clearDay(20001, 0.9, -0.4, true)
  ]), {});
  assert.strictEqual(value(changedNdvi.firstDay), value(first.firstDay));
  assert.strictEqual(value(changedNdvi.secondDay), value(first.secondDay));
});
test('selected observations use different UTC days and cannot fill one-day or all-masked gaps', function() {
  var duplicate = context.selectClearDays(new Collection([
    clearDay(20000, 0.99, 0.8, true), clearDay(20000, 0.98, 0.6, true), clearDay(20001, 0.9, 0.4, true)
  ]), {});
  assert.strictEqual(value(duplicate.firstDay), 20000);
  assert.strictEqual(value(duplicate.secondDay), 20001);
  close(value(duplicate.ndvi), 0.6);
  var oneDay = context.selectClearDays(new Collection([
    clearDay(20000, 0.99, 0.8, true), clearDay(20000, 0.98, 0.6, true), clearDay(20001, 1, 0.4, false)
  ]), {});
  assert.strictEqual(value(oneDay.selectedDays), 1);
  assert.strictEqual(value(oneDay.valid), 0);
  assert.strictEqual(oneDay.ndvi.masks[0], false);
  assert.strictEqual(oneDay.firstDay.masks[0], false);
  var none = context.selectClearDays(new Collection([clearDay(0, 0, 0, false)]), {});
  assert.strictEqual(value(none.selectedDays), 0);
  assert.strictEqual(value(none.valid), 0);
  assert.strictEqual(none.ndvi.masks[0], false);
});
test('adding qualified dates cannot reduce the two-day valid footprint', function() {
  var before = [clearDay(20001, 0.8, 0.4, true), clearDay(20010, 0.9, 0.5, true)];
  var original = context.selectClearDays(new Collection(before), {});
  var extended = context.selectClearDays(new Collection(before.concat([
    clearDay(19990, 1, 0.7, false), clearDay(20020, 0.95, 0.6, true)
  ])), {});
  assert.strictEqual(value(original.valid), 1);
  assert.strictEqual(value(extended.valid), 1);
  assert(value(extended.days) >= value(original.days));
});
test('seasonal calendar retains UTC time and exclusive endpoints; missing years are excluded', function() {
  var calls = [];
  context.s2 = {filterDate: function(start, end) { calls.push([start, end]); return {start: start, end: end}; }};
  context.clearDayNdviPeriod = function(window) {
    return {ndvi: new Img(0.6, ['ndvi'], [window.start.slice(0, 4) !== '2017'])};
  };
  var epoch = context.seasonPeriod(context.epochs[1], 1);
  var result = context.seasonalEpoch(epoch, {ndvi: img(0.2), ndviValid: img(1)}, true);
  assert.strictEqual(calls.length, 7);
  calls.slice(1).forEach(function(pair, i) {
    assert.strictEqual(pair[0], String(2017 + i) + '-10-10T09:00:00.000Z');
    assert.strictEqual(pair[1], String(2017 + i) + '-11-27T09:00:00.000Z');
    assert(Date.parse(pair[1]) < Date.parse('2023-10-07'));
    assert.strictEqual(Date.parse(pair[1]) - Date.parse(pair[0]), 48 * 86400000);
  });
  assert.strictEqual(value(result.years), 5);
  close(value(result.baseline), 0.6);
  close(value(result.delta), -0.4);
  assert.strictEqual(value(result.valid), 1);
  context.clearDayNdviPeriod = function(window) {
    return {ndvi: new Img(0.6, ['ndvi'], [Number(window.start.slice(0, 4)) >= 2020])};
  };
  result = context.seasonalEpoch(epoch, {ndvi: img(0.2), ndviValid: img(1)}, true);
  assert.strictEqual(value(result.years), 3);
  assert.strictEqual(value(result.valid), 0);
  assert.strictEqual(result.delta.masks[0], false, 'Insufficient years must be NoData, not zero decline');
});
test('SAR standard error uses both sample sizes and retains a 0.5 dB floor', function() {
  var se = context.sarStandardError({variance: img(4), count: img(20)}, {variance: img(9), count: img(5)});
  close(value(se), Math.sqrt(2));
  close(value(context.sarStandardError({variance: img(0), count: img(20)}, {variance: img(0), count: img(5)})), 0.5);
});
test('SAR effect, score and repeated support must qualify in the same polarization', function() {
  var names = ['VV', 'VH'];
  var result = context.sarQualified(new Img([4, 2], names), new Img([2, 4], names), new Img([0.8, 0.8], names));
  assert.deepStrictEqual(result.values, [0, 0]);
  result = context.sarQualified(new Img([3, -3], names), new Img([3, -3], names), new Img([0.6, 0.5999], names));
  assert.deepStrictEqual(result.values, [1, 0]);
});
function summary(mean, dailyValues, valid) {
  var names = ['VV', 'VH'];
  var variance = mean.map(function(m, i) {
    return dailyValues.reduce(function(total, row) { return total + Math.pow(row[i] - m, 2); }, 0) /
      Math.max(1, dailyValues.length - 1);
  });
  return {mean: new Img(mean, names), variance: new Img(variance, names), count: img(dailyValues.length),
    valid: img(valid), daily: new Collection(dailyValues.map(function(v) { return new Img(v, names); })), projection: {}};
}
test('SAR compares signed changes with repeated observations and preserves missingness', function() {
  var before = summary([-10, -18], [[-10, -18]], 1);
  var after = summary([-6.44, -18], [[-6, -18], [-6, -18], [-6, -18], [-7.1, -18], [-7.1, -18]], 1);
  var result = context.sarCompare(before, after);
  assert.strictEqual(value(result.candidate), 1);
  close(result.support.values[0], 0.6);
  after.valid = img(0);
  result = context.sarCompare(before, after);
  assert.strictEqual(result.candidate.masks[0], false, 'NoData cannot be a valid non-candidate');
  result = context.sarCompare(before, summary([-10, -18], [[-10, -18]], 1));
  assert.strictEqual(value(result.candidate), 0);
  assert.strictEqual(result.candidate.masks[0], true, 'Observed zero change remains valid');
});
test('candidate transitions form an exclusive partition and exclude common-mask gaps', function() {
  [[0, 0, 0], [1, 1, 1], [0, 1, 2], [1, 0, 3]].forEach(function(row) {
    assert.strictEqual(value(context.candidateTransitions(img(row[0]), img(row[1]), img(1))), row[2]);
  });
  assert.strictEqual(context.candidateTransitions(img(1), img(0), img(0)).masks[0], false);
});
test('statistics retain fractional urban area and partition the same common denominator', function() {
  context.getSurface = function() { return {landWeight: img(0.75)}; };
  var urbanFraction = 0.49;
  context.getUrbanWeight = function() { return img(urbanFraction); };
  var common = 1;
  context.getRadar = function() {
    return {common: img(common), changes: [null, {candidate: img(1), score: img(7)}, {candidate: img(0), score: img(1)}],
      transition: img(3), direct: {candidate: img(0), effectVV: img(2)}};
  };
  var bands = context.makeStatistics('sar');
  close(value(bands.select('land_ha')), 0.03);
  close(value(bands.select('urban_ha')), 0.0196);
  close(value(bands.select('common_ha')), 0.0196);
  close(value(bands.select('t1_candidate')), 0.0196);
  close(value(bands.select('t2_candidate')), 0);
  var partition = [0, 1, 2, 3].reduce(function(total, code) { return total + value(bands.select('tr' + code)); }, 0);
  close(partition, value(bands.select('common_ha')));
  common = 0;
  bands = context.makeStatistics('sar');
  assert.strictEqual(value(bands.select('t1_candidate')), 0, 'Missing coverage makes zero contribution to sums');
  assert.strictEqual(value(bands.select('common_ha')), 0, 'The separate denominator identifies no common observation');
  assert.strictEqual(bands.select('t1_candidate').masks[0], true);
  [0, 0.25, 0.5, 1].forEach(function(coverage) {
    common = coverage;
    [0, 0.01, 0.49, 0.75].forEach(function(fraction) {
      urbanFraction = fraction;
      bands = context.makeStatistics('sar');
      assert(value(bands.select('t1_candidate')) <= value(bands.select('common_ha')) + 1e-12);
      assert(value(bands.select('common_ha')) <= value(bands.select('urban_ha')) + 1e-12);
      assert(value(bands.select('urban_ha')) <= value(bands.select('land_ha')) + 1e-12);
    });
  });
});
test('surface class sums cannot exceed the weighted land domain at partial coverage', function() {
  [0, 0.25, 0.5, 1].forEach(function(coverage) {
    context.getSurface = function() {
      return {landWeight: img(0.49), coverCommon: img(coverage),
        optical: [{cover: img(1)}, {cover: img(3)}, {cover: img(2)}]};
    };
    var bands = context.makeStatistics('cover');
    var land = value(bands.select('land_ha'));
    var common = value(bands.select('common_ha'));
    assert(common <= land + 1e-12);
    context.epochs.forEach(function(_, i) {
      var total = [0, 1, 2, 3, 4].reduce(function(sum, code) { return sum + value(bands.select('t' + i + '_c' + code)); }, 0);
      close(total, common);
    });
  });
});
test('rendering distinguishes zero common coverage from an observed zero candidate area', function() {
  var notes = [], charts = [];
  context.note = function(parent, message) { notes.push(message); };
  context.chart = function(parent, title, labels, series, rows) { charts.push(rows); };
  var site = {name: 'test', radius: 1000};
  var values = {common_ha: 0, t1_candidate: 0, t2_candidate: 0};
  context.renderStatistics({}, values, site, 'sar');
  assert(notes.some(function(message) { return /共通観測がありません/.test(message); }));
  assert.strictEqual(charts.length, 0, 'No-data sums must not produce a zero-change chart');
  notes = []; charts = [];
  values = {common_ha: 0.02, urban_ha: 0.03, t1_candidate: 0, t2_candidate: 0,
    tr0: 0.02, tr1: 0, tr2: 0, tr3: 0, direct_candidate: 0, direct_vv_ha: 0};
  context.renderStatistics({}, values, site, 'sar');
  assert(!notes.some(function(message) { return /共通観測がありません/.test(message); }));
  assert.strictEqual(charts.length, 2);
  assert.strictEqual(charts[0][0][0], 0);
  assert.strictEqual(charts[0][1][0], 0);
});
test('12-day pair metadata rejects missing scenes, wrong platforms and invalid intervals', function() {
  function records() {
    return {epochs: context.epochs.map(function(epoch) {
      return {radar: epoch.sar.map(function(day) {
        return [{'system:time_start': Date.parse(day + 'T04:00:00Z'), platform_number: epoch.platform,
          relativeOrbitNumber_start: 94, orbitProperties_pass: 'DESCENDING'}];
      })};
    })};
  }
  var info = records();
  assert.strictEqual(context.validatePairs(info).length, 0);
  info.epochs[0].radar[1][0]['system:time_start'] += 10 * 60000;
  assert.strictEqual(context.validatePairs(info).length, 0, 'The 10-minute boundary is inclusive');
  info.epochs[0].radar[1][0]['system:time_start'] += 1;
  assert(context.validatePairs(info).length > 0);
  info = records(); info.epochs[1].radar[0] = [];
  assert(context.validatePairs(info).length > 0);
  info = records(); info.epochs[2].radar[0][0].platform_number = 'A';
  assert(context.validatePairs(info).length > 0);
  info = records(); delete info.epochs[0].radar[1][0]['system:time_start'];
  assert(context.validatePairs(info).length > 0, 'Missing timestamps cannot pass interval checks');
});
test('whole-area aggregation admits the reported pixel count on the fixed grid without duplicate requests', function() {
  var region = {}, selected = {name: 'ガザ地区全域', wholeArea: true};
  var options, callback, requestedKey, reductions = 0, evaluations = 0, clears = 0;
  var controls = [], rendered = [], errors = [];
  function control() {
    var states = [];
    controls.push(states);
    return {setDisabled: function(disabled) { states.push(disabled); }};
  }
  var modeControl = control();
  modeControl.getValue = function() { return '地表被覆'; };
  var aggregateContext = {
    busy: false, activeSite: selected, gaza: region,
    lastStatistics: null, uiBindings: {results: []}, uiBindingScope: 'static',
    modeKeys: ['cover'], modeItems: ['地表被覆'],
    translate: function(text) { return text; },
    setLocalizedValue: function(widget, text) { widget.setValue(text); },
    statsButton: control(), siteSelect: control(), mode: modeControl, exact: control(),
    result: {clear: function() { clears++; }}, status: {setValue: function() {}},
    modeKey: function() { return 'cover'; },
    ee: {Reducer: {sum: function() { return 'sum'; }}},
    makeStatistics: function(key) {
      requestedKey = key;
      return {reduceRegion: function(args) {
        reductions++; options = args;
        return {evaluate: function(done) { evaluations++; callback = done; }};
      }};
    },
    renderStatistics: function(parent, values, site, key) { rendered.push({values: values, site: site, key: key}); },
    note: function(parent, message) { errors.push(message); }, print: function() {}
  };
  var gridConfig = source.match(/var grid = .*;\n/);
  assert(gridConfig, 'Missing fixed-grid configuration');
  vm.runInNewContext(gridConfig[0] + extractFunction('siteGeometry') + extractFunction('clearStatistics') +
    extractFunction('renderCachedStatistics') + extractFunction('aggregate'), aggregateContext);
  aggregateContext.aggregate();
  assert.strictEqual(requestedKey, 'cover');
  assert.strictEqual(options.geometry, region, 'Use the selected Gaza geometry, not a larger extent');
  assert.strictEqual(options.crs, 'EPSG:32636');
  assert.deepStrictEqual(Array.from(options.crsTransform), [20, 0, 0, 0, -20, 0]);
  assert.strictEqual(options.scale, undefined, 'Do not override the fixed transform with scale');
  assert.strictEqual(options.bestEffort, false, 'Do not coarsen the grid to satisfy the pixel budget');
  assert(options.maxPixels >= 15397971, 'The reported whole-area workload must fit the pixel budget');
  assert.strictEqual(options.tileScale, 4);
  assert.strictEqual(options.reducer, 'sum');
  aggregateContext.activeSite = {name: 'changed while pending', wholeArea: true};
  aggregateContext.aggregate();
  assert.deepStrictEqual([reductions, evaluations, clears], [1, 1, 1], 'A pending request blocks duplicate aggregation');
  controls.forEach(function(states) { assert.deepStrictEqual(states, [true]); });
  var values = {land_ha: 36230.52, common_ha: 36230.52};
  callback(values, null);
  assert.strictEqual(rendered.length, 1);
  assert.strictEqual(rendered[0].site, selected, 'Rendering uses the site captured when the button was pressed');
  assert.strictEqual(rendered[0].values, values, 'Pass the already fetched values to rendering');
  assert.strictEqual(rendered[0].key, 'cover');
  assert.deepStrictEqual([reductions, evaluations], [1, 1]);
  assert.strictEqual(aggregateContext.busy, false);
  controls.forEach(function(states) { assert.deepStrictEqual(states, [true, false]); });
  assert.deepStrictEqual(errors, []);
});
console.log('\n' + checks + ' local logic checks passed. Earth Engine execution and classification accuracy are NOT tested.');
