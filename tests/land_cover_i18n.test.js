/*
 * Exercise the actual application with small UI / deferred EE-request doubles.
 * This checks client-side language changes, not GEE API compatibility, image
 * processing, browser layout, remote computation, or classification accuracy.
 * Run: node tests/land_cover_i18n.test.js
 */
'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var source = fs.readFileSync(path.join(__dirname, '../app/gaza_sentinel_land_cover.js'), 'utf8');
var checks = 0;
function test(name, fn) { fn(); checks++; console.log('PASS ' + name); }
function plain(value) { return JSON.parse(JSON.stringify(value)); }

function runtime(language) {
  var widgets = [], maps = [], requests = [], counters = {ee: 0, resets: 0, centers: 0};
  var url = {lang: language || 'ja'};
  function list(initial, onReset) {
    var contents = Array.from(initial || []);
    return {
      reset: function(items) { contents = Array.from(items || []); if (onReset) onReset(); },
      get: function(index) { return contents[index]; },
      set: function(index, item) { contents[index] = item; },
      add: function(item) { contents.push(item); },
      length: function() { return contents.length; },
      forEach: function(fn) { contents.forEach(fn); },
      remove: function(item) { contents = contents.filter(function(x) { return x !== item; }); },
      all: function() { return contents.slice(); }
    };
  }
  function style(initial) {
    var values = Object.assign({}, initial || {});
    return {
      set: function(key, value) {
        if (typeof key === 'object') Object.assign(values, key); else values[key] = value;
      },
      get: function(key) { return values[key]; },
      all: function() { return Object.assign({}, values); }
    };
  }
  function Widget(type, options) {
    options = options || {};
    this.type = type;
    this.value = options.value;
    this.label = options.label;
    this.disabled = Boolean(options.disabled);
    this._onChange = options.onChange;
    this._onClick = options.onClick;
    this._style = style(options.style);
    this._widgets = list(options.widgets);
    var self = this;
    // Live GEE Selects can clear their displayed selection on items().reset()
    // while retaining the internal value. Setting that same value is a no-op.
    // Model both so preserving getValue() alone cannot pass this regression.
    this._items = list(options.items, function() {
      if (self.type === 'Select') self.displayedSelection = null;
    });
    this.displayedSelection = type === 'Select' ? selectionText(this) : null;
    widgets.push(this);
  }
  function selectionText(widget) {
    var selected = widget._items.all().filter(function(item) {
      return (typeof item === 'object' ? item.value : item) === widget.value;
    })[0];
    return selected === undefined ? null : typeof selected === 'object' ? selected.label : selected;
  }
  Widget.prototype.style = function() { return this._style; };
  Widget.prototype.widgets = function() { return this._widgets; };
  Widget.prototype.items = function() { return this._items; };
  Widget.prototype.add = function(widget) { this._widgets.add(widget); return this; };
  Widget.prototype.clear = function() { this._widgets.reset([]); return this; };
  Widget.prototype.setValue = function(value, trigger) {
    if (this.type === 'Select' && this.value === value) return this;
    this.value = value;
    if (this.type === 'Select') this.displayedSelection = selectionText(this);
    if (trigger !== false && this._onChange) this._onChange(value, this);
    return this;
  };
  Widget.prototype.getValue = function() { return this.value; };
  Widget.prototype.setLabel = function(value) { this.label = value; return this; };
  Widget.prototype.getLabel = function() { return this.label; };
  Widget.prototype.setDisabled = function(value) { this.disabled = value; return this; };
  Widget.prototype.setLayout = function() { return this; };
  Widget.prototype.setUrl = function(value) { this.url = value; return this; };
  Widget.prototype.onChange = function(callback) { this._onChange = callback; return this; };
  Widget.prototype.onClick = function(callback) { this._onClick = callback; return this; };
  Widget.prototype.click = function() { assert(!this.disabled, 'Cannot click a disabled control'); this._onClick(); };
  function control(type) { return function(options) { return new Widget(type, options); }; }
  function Label(value, styles, target) {
    var widget = new Widget('Label', typeof value === 'object' ? value : {value: value, style: styles});
    widget.url = target; return widget;
  }
  function Panel(options, layout, styles) {
    return new Widget('Panel', Array.isArray(options) ? {widgets: options, style: styles} : options);
  }
  Panel.Layout = {flow: function(direction) { return direction; }};
  function Layer(image, viz, name, shown, opacity) {
    return {
      image: image, viz: viz, name: name, shown: shown, opacity: opacity,
      setName: function(value) { this.name = value; },
      getName: function() { return this.name; },
      setShown: function(value) { this.shown = value; },
      getShown: function() { return this.shown; },
      setOpacity: function(value) { this.opacity = value; },
      getOpacity: function() { return this.opacity; }
    };
  }
  function MapWidget() {
    var widget = new Widget('Map');
    widget._layers = list([], function() { counters.resets++; });
    widget.layers = function() { return this._layers; };
    widget.setOptions = function(value) { this.mapType = value; };
    widget.setControlVisibility = function(value) { this.controls = value; };
    widget.setCenter = function(lon, lat, zoom) { counters.centers++; this.center = [lon, lat, zoom]; };
    widget.getCenter = function() { return this.center; };
    widget.getZoom = function() { return this.center[2]; };
    maps.push(widget); return widget;
  }
  MapWidget.Layer = Layer;
  MapWidget.Linker = function() {};
  function Chart(table) {
    var widget = new Widget('Chart'); widget.table = table;
    widget.setChartType = function(type) { this.chartType = type; return this; };
    widget.setOptions = function(options) { this.options = options; return this; };
    return widget;
  }
  // EE graph construction is opaque here. Record calls and defer evaluate so
  // a test can change language while an area request is in flight.
  function eeObject(chain, reduction) {
    return new Proxy(function() {}, {
      get: function(target, key) {
        if (key === Symbol.toPrimitive) return function() { return '[EE object]'; };
        if (key === 'toString') return function() { return '[EE object]'; };
        return eeObject(chain + '.' + String(key), reduction);
      },
      apply: function(target, receiver, args) {
        counters.ee++;
        if (/\.evaluate$/.test(chain)) {
          requests.push({callback: args[0], reduction: reduction}); return;
        }
        if (/\.getInfo$/.test(chain)) throw new Error('Unexpected synchronous EE evaluation');
        return eeObject(chain + '()', /\.reduceRegion$/.test(chain) ? args[0] : reduction);
      }
    });
  }
  var ui = {
    Panel: Panel, Label: Label, Select: control('Select'), Checkbox: control('Checkbox'),
    Slider: control('Slider'), Button: control('Button'), Map: MapWidget, Chart: Chart,
    root: new Widget('Root'), url: {
      get: function(key, fallback) { return url[key] === undefined ? fallback : url[key]; },
      set: function(key, value) { url[key] = value; }
    }
  };
  var context = {ui: ui, ee: eeObject('ee'), print: function() {}, console: console};
  vm.createContext(context);
  vm.runInContext(source, context);
  assert.strictEqual(requests.length, 1, 'Startup should issue only preflight');
  var preflight = requests.shift();
  preflight.callback({roi_m2: 360000000, epochs: context.epochs.map(function(epoch) {
    return {radar: epoch.sar.map(function(day) {
      return [{'system:time_start': Date.parse(day + 'T04:00:00Z'), platform_number: epoch.platform,
        relativeOrbitNumber_start: 94, orbitProperties_pass: 'DESCENDING'}];
    })};
  })}, null);
  function find(type, predicate) {
    var matches = widgets.filter(function(w) { return w.type === type && predicate(w); });
    assert.strictEqual(matches.length, 1, 'Expected one ' + type + ' control, found ' + matches.length);
    return matches[0];
  }
  function values(widget) { return widget.items().all().map(function(item) { return typeof item === 'object' ? item.value : item; }); }
  function selectWith(value) { return find('Select', function(w) { return values(w).indexOf(value) >= 0; }); }
  function walk(widget, callback) {
    callback(widget);
    widget.widgets().all().forEach(function(child) { walk(child, callback); });
  }
  function charts() {
    var result = []; walk(ui.root, function(w) { if (w.type === 'Chart') result.push(w); }); return result;
  }
  function texts() {
    var result = [];
    walk(ui.root, function(w) {
      if (w.type === 'Label' && typeof w.value === 'string') result.push(w.value);
      if (typeof w.label === 'string') result.push(w.label);
      if (w.type === 'Select') w.items().all().forEach(function(item) { result.push(typeof item === 'object' ? item.label : item); });
      if (w.type === 'Chart') {
        w.table.cols.forEach(function(c) { result.push(c.label); });
        w.table.rows.forEach(function(row) { row.c.forEach(function(c) { if (typeof c.v === 'string') result.push(c.v); if (c.f) result.push(c.f); }); });
        result.push(w.options.vAxis.title);
      }
    });
    maps.forEach(function(map) { map.layers().all().forEach(function(layer) { result.push(layer.name); }); });
    return result.filter(function(text) { return typeof text === 'string'; });
  }
  return {context: context, widgets: widgets, maps: maps, requests: requests, counters: counters,
    ui: ui, url: url, find: find, values: values, selectWith: selectWith, charts: charts, texts: texts};
}

function numericTables(r) {
  return r.charts().map(function(chart) {
    return chart.table.rows.map(function(row) { return row.c.slice(1).map(function(c) { return c.v; }); });
  });
}
function resultValues() {
  var values = {common_ha: 100, land_ha: 101, urban_ha: 100,
    t1_candidate: 20, t2_candidate: 30, direct_candidate: 5, direct_vv_ha: -50,
    tr0: 60, tr1: 10, tr2: 20, tr3: 10, p1_vv_ha: 20, p2_vv_ha: -50};
  [0, 1, 2].forEach(function(i) {
    [0, 1, 2, 3, 4].forEach(function(code) { values['t' + i + '_c' + code] = 10 + code + i; });
    values['t' + i + '_eligible'] = 20;
    values['t' + i + '_decline'] = i * 5;
    values['t' + i + '_delta_ha'] = -10 * i;
    values['t' + i + '_current_valid_ha'] = 100;
    values['t' + i + '_reference_valid_ha'] = 101;
  });
  [1, 2].forEach(function(i) {
    [2, 3, 4].forEach(function(db) { values['p' + i + '_db' + db] = 12 - db; });
    var bare = 'bare_p' + i + '_', joint = 'joint_p' + i + '_';
    Object.assign(values, {
      [bare + 'compared']: 80, [bare + 'uncertain']: 20, [bare + 'gain']: 6,
      [bare + 'loss']: 4, [bare + 'before']: 25, [bare + 'after']: 27,
      [bare + 'retained']: 21, [bare + 'from1']: 2, [bare + 'from2']: 3, [bare + 'from4']: 1,
      [joint + 'compared']: 80, [joint + 'uncertain']: 20,
      [joint + 'changed']: 30, [joint + 'unchanged']: 50
    });
    [0, 1, 2, 3, 4].forEach(function(code) {
      [0, 1, 2].forEach(function(group) { values[joint + 'c' + code + '_v' + group] = code + group; });
    });
  });
  return values;
}
function englishOnly(r) {
  var untranslated = r.texts().filter(function(text) {
    return text !== '日本語' && text !== 'Language / 言語' && /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
  });
  assert.deepStrictEqual(untranslated, [], 'English UI retains Japanese text');
}
function visibleSelections(r) {
  r.widgets.filter(function(w) { return w.type === 'Select'; }).forEach(function(widget) {
    var selected = widget.items().all().filter(function(item) {
      return (typeof item === 'object' ? item.value : item) === widget.getValue();
    })[0];
    assert(selected !== undefined, 'A selected value must remain in the menu');
    var expected = typeof selected === 'object' ? selected.label : selected;
    assert.strictEqual(widget.displayedSelection, expected,
      'The menu must visibly show its selected label, not "Select a value..."');
  });
}

test('English direct link starts with translated controls, captions and methods without area aggregation', function() {
  var r = runtime('en');
  assert.strictEqual(r.selectWith('en').getValue(), 'en');
  assert.strictEqual(r.selectWith('cover').getValue(), 'cover');
  assert.strictEqual(r.requests.length, 0);
  englishOnly(r);
  visibleSelections(r);
});

test('language changes preserve all selections, map layers, navigation and display settings without EE work', function() {
  var r = runtime('ja');
  var language = r.selectWith('en');
  r.selectWith('pairCover').setValue('pairCover');
  r.selectWith('site0').setValue('site1');
  r.selectWith('optical').setValue('optical');
  r.find('Slider', function() { return true; }).setValue(63);
  r.find('Checkbox', function(w) { return w.label === '20 m解析表示'; }).setValue(true);
  r.find('Checkbox', function(w) { return w.label === '戦前'; }).setValue(false);
  r.find('Checkbox', function(w) { return w.label === '地図内の説明'; }).setValue(false);
  r.find('Checkbox', function(w) { return w.label.indexOf('IDF') === 0; }).setValue(true);
  r.find('Checkbox', function(w) { return w.label === '被覆変化の面色を表示'; }).setValue(false);
  r.find('Checkbox', function(w) { return w.label === '方法・注意点・出典'; }).setValue(true);
  r.maps.forEach(function(map, i) { map.setCenter(34.4 + i * 0.01, 31.5, 13); });
  var controls = r.widgets.filter(function(w) { return ['Select', 'Checkbox', 'Slider'].indexOf(w.type) >= 0 && w !== language; });
  var beforeValues = controls.map(function(w) { return w.getValue(); });
  var beforeMaps = r.maps.map(function(map) {
    return {map: map, center: map.center.slice(), shown: map.style().get('shown'), layers: map.layers().all(),
      state: map.layers().all().map(function(layer) { return [layer.shown, layer.opacity, layer.image]; })};
  });
  var counts = plain(r.counters);
  language.setValue('en');
  englishOnly(r);
  visibleSelections(r);
  assert.deepStrictEqual(r.counters, counts, 'Changing language must not call EE, redraw layers, or recenter');
  assert.deepStrictEqual(controls.map(function(w) { return w.getValue(); }), beforeValues);
  assert.strictEqual(r.url.lang, 'en');
  language.setValue('ja');
  visibleSelections(r);
  assert.deepStrictEqual(r.counters, counts);
  assert.deepStrictEqual(controls.map(function(w) { return w.getValue(); }), beforeValues);
  beforeMaps.forEach(function(before, i) {
    assert.strictEqual(r.maps[i], before.map);
    assert.deepStrictEqual(r.maps[i].center, before.center);
    assert.strictEqual(r.maps[i].style().get('shown'), before.shown);
    assert.deepStrictEqual(r.maps[i].layers().all(), before.layers);
    assert.deepStrictEqual(r.maps[i].layers().all().map(function(layer) { return [layer.shown, layer.opacity, layer.image]; }), before.state);
  });
  assert(r.texts().indexOf('ガザ地区の被害状況分析') >= 0);
  assert.strictEqual(r.requests.length, 0);
});

test('a language switch during and after aggregation reuses the same numeric result and request', function() {
  var r = runtime('ja');
  var language = r.selectWith('en');
  var button = r.find('Button', function(w) { return w.label === 'この地点・指標を集計'; });
  button.click();
  assert.strictEqual(r.requests.length, 1);
  var pending = r.requests[0];
  var counts = plain(r.counters);
  var disabled = r.widgets.filter(function(w) { return w.disabled; });
  language.setValue('en');
  visibleSelections(r);
  assert.deepStrictEqual(r.counters, counts, 'Pending aggregation must not be duplicated');
  assert.deepStrictEqual(r.widgets.filter(function(w) { return w.disabled; }), disabled, 'Pending controls remain disabled');
  assert.strictEqual(button.disabled, true);
  assert.strictEqual(language.disabled, false);
  assert(r.texts().some(function(text) { return /Aggregat|Calculat/i.test(text); }), 'Pending status should be translated');
  pending.callback(resultValues(), null);
  assert.strictEqual(button.disabled, false);
  assert.strictEqual(r.charts().length, 1);
  englishOnly(r);
  var numbers = plain(numericTables(r));
  var colors = plain(r.charts()[0].options.colors);
  counts = plain(r.counters);
  language.setValue('ja');
  assert.deepStrictEqual(plain(numericTables(r)), numbers);
  assert.deepStrictEqual(plain(r.charts()[0].options.colors), colors);
  language.setValue('en');
  assert.deepStrictEqual(plain(numericTables(r)), numbers);
  assert.deepStrictEqual(r.counters, counts, 'Cached chart relabeling must not request server data');
  assert.strictEqual(r.requests.length, 1);
  englishOnly(r);
});

test('switching site or mode clears the last result rather than resurrecting it on a language change', function() {
  ['site', 'mode'].forEach(function(change) {
    var r = runtime('ja');
    var button = r.find('Button', function(w) { return w.label === 'この地点・指標を集計'; });
    button.click();
    r.requests[0].callback(resultValues(), null);
    assert.strictEqual(r.charts().length, 1);
    if (change === 'site') r.selectWith('site0').setValue('site1');
    else r.selectWith('cover').setValue('pairCover');
    assert.strictEqual(r.charts().length, 0);
    r.selectWith('en').setValue('en');
    assert.strictEqual(r.charts().length, 0, 'Old-site/old-mode results must stay cleared');
    assert.strictEqual(r.requests.length, 1, 'A new selection must require a new button click');
  });
});

test('missing observations remain no-data in both languages rather than becoming zero-area charts', function() {
  var r = runtime('ja');
  var button = r.find('Button', function(w) { return w.label === 'この地点・指標を集計'; });
  button.click();
  r.requests[0].callback({common_ha: 0, land_ha: 100}, null);
  assert.strictEqual(r.charts().length, 0);
  assert(r.texts().some(function(text) { return /共通観測がありません/.test(text); }));
  var counts = plain(r.counters);
  r.selectWith('en').setValue('en');
  assert.strictEqual(r.charts().length, 0);
  assert(r.texts().some(function(text) { return /no common|no shared/i.test(text); }));
  assert.deepStrictEqual(r.counters, counts);
  englishOnly(r);
});

test('failed aggregation stays retryable and translates its status without losing the server error', function() {
  var r = runtime('ja');
  var button = r.find('Button', function(w) { return w.label === 'この地点・指標を集計'; });
  button.click();
  r.requests[0].callback(undefined, 'Synthetic server failure');
  assert.strictEqual(button.disabled, false);
  assert.strictEqual(r.charts().length, 0);
  assert(r.texts().indexOf('Synthetic server failure') >= 0);
  var counts = plain(r.counters);
  r.selectWith('en').setValue('en');
  assert.deepStrictEqual(r.counters, counts);
  assert(r.texts().indexOf('Synthetic server failure') >= 0);
  assert(r.texts().some(function(text) { return /failed|could not/i.test(text); }));
  englishOnly(r);
  button.click();
  assert.strictEqual(r.requests.length, 2, 'Retry should start one new request');
  assert(r.texts().indexOf('Synthetic server failure') < 0, 'Retry clears the previous error');
});

test('English menus select every mode without leaking Japanese legends or captions', function() {
  var r = runtime('en');
  var mode = r.selectWith('cover');
  r.values(mode).forEach(function(key) {
    mode.setValue(key);
    englishOnly(r);
    assert.strictEqual(r.requests.length, 0, 'Selecting an indicator must not aggregate area');
  });
});

test('all statistics modes retain their numeric rows when translated, including joint and SAR warnings', function() {
  var r = runtime('ja');
  var mode = r.selectWith('cover'), language = r.selectWith('en');
  var button = r.find('Button', function(w) { return w.label === 'この地点・指標を集計'; });
  r.values(mode).forEach(function(key) {
    language.setValue('ja');
    mode.setValue(key);
    button.click();
    r.requests[r.requests.length - 1].callback(resultValues(), null);
    var numbers = plain(numericTables(r));
    assert(numbers.length > 0, key + ' should produce the expected statistics fixture');
    var counts = plain(r.counters);
    language.setValue('en');
    assert.deepStrictEqual(plain(numericTables(r)), numbers, key + ' numeric values or ordering changed');
    assert.deepStrictEqual(r.counters, counts, key + ' translation triggered EE work');
    englishOnly(r);
  });
});

console.log('\n' + checks + ' local language/UI checks passed. Live GEE APIs, map layout and image calculations are NOT tested.');
