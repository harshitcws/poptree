const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');
const React = require('react');
const { act, create } = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
const root = path.resolve(__dirname, '..');
const flush = () => new Promise(resolve => setImmediate(resolve));
const series = { market: 'Test Market', wood_type: 'Test Poplar' };
function load(relative, mocks = {}) {
  const filename = path.resolve(root, relative), module = { exports: {} };
  const code = babel.transformSync(fs.readFileSync(filename, 'utf8'), { filename, configFile: false, babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs', ['@babel/plugin-transform-react-jsx', { runtime: 'automatic' }]] }).code;
  vm.runInThisContext('(function(require,module,exports){' + code + '\n})', { filename })((name) =>
    Object.hasOwn(mocks, name) ? mocks[name] : name.startsWith('.') ? load(path.relative(root, path.resolve(path.dirname(filename), name + '.js')), mocks) : require(name), module, module.exports);
  return module.exports;
}
const helpers = load('utils/marketHistory.js');
function payload(period = '15d', points = [{ id: 'one', recorded_at: '2026-09-23T09:00:00Z', price: 1400.125 }]) {
  return { success: true, data: { period, series: { ...series, currency: 'INR', unit: 'Qtl' }, resolution: 'day',
    start_at: '2021-09-24T00:00:00Z', end_at: '2026-09-24T12:00:00Z', points } };
}
function controllerFixture(timeoutMs = 20000) {
  const calls = [];
  const controller = helpers.createMarketHistoryController({ series, timeoutMs, fetchHistory: options => {
    let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    calls.push({ ...options, resolve, reject }); return promise;
  } });
  return { controller, calls };
}

test('history accepts valid backend observations, sorts and deduplicates without filling missing dates', () => {
  const input = payload('15d', [{ id: 'later', recorded_at: '2026-09-23T09:00:00Z', price: 1450 },
    { id: 'earlier', recorded_at: '2026-09-12T09:00:00Z', price: 1400 },
    { id: 'corrected', recorded_at: '2026-09-23T09:00:00Z', price: 1475.1234 }]);
  const result = helpers.normalizeMarketHistory(input, '15d', series);
  assert.equal(result.points.length, 2); assert.equal(result.points[0].id, 'earlier'); assert.equal(result.points[1].price, 1475.1234);
  assert.match(helpers.formatHistoryDate(result.points[1].time, true), /23 Sept 2026, 09:00 UTC/);
  assert.equal(helpers.formatHistoryRate(1475.1234), 'Rs 1,475.1234 / Qtl');
});

test('invalid, mismatched, oversized and unsupported-unit history is never displayed as zero or fabricated data', () => {
  for (const change of [p => p.data.period = '5y', p => p.data.series.market = 'Other market', p => p.data.series.currency = 'USD',
    p => p.data.points[0].price = '', p => p.data.points[0].price = 0, p => p.data.points[0].price = Infinity,
    p => p.data.points[0].recorded_at = 'bad', p => p.data.points[0].recorded_at = '2027-01-01T00:00:00Z',
    p => p.data.points = Array(201).fill(p.data.points[0])]) {
    const p = payload(); change(p); assert.throws(() => helpers.normalizeMarketHistory(p, '15d', series));
  }
  assert.deepEqual(helpers.normalizeMarketHistory(payload('15d', []), '15d', series).points, []);
});

test('history retains simulated/current/verified provenance without changing prices or creating client data', () => {
  const input = payload('15d', [
    {id:'demo', recorded_at:'2026-09-21T09:30:00Z', price:1361.5, is_demo:true, source:'simulated', timestamp_kind:'simulated'},
    {id:'real', recorded_at:'2026-09-22T09:30:00Z', price:1550},
    {id:'now', recorded_at:'2026-09-24T12:00:00Z', price:1420.125, is_demo:false, source:'current_rate', timestamp_kind:'observed_at'},
  ]);
  const result = helpers.normalizeMarketHistory(input, '15d', series);
  assert.equal(result.contains_simulated, true);
  assert.deepEqual(result.points.map(p=>p.source), ['simulated','verified','current_rate']);
  assert.equal(result.points[2].price, 1420.125);
  assert.equal(result.points[2].timestamp_kind, 'observed_at');
  assert.equal(result.points[2].is_demo, false);
  assert.equal(helpers.normalizeMarketHistory(payload(), '15d', series).contains_simulated, false);
});

test('default 15-day load is coalesced and all five periods trigger fresh corresponding requests', async () => {
  const { controller: c, calls } = controllerFixture();
  const start = c.start(); assert.equal(c.getSnapshot().period, '15d'); assert.equal(c.refresh(), start); await flush();
  calls[0].resolve(payload().data); await start;
  assert.equal(c.getSnapshot().isLoading, false);
  for (const id of ['1m','6m','1y','5y','15d']) {
    const pending = c.selectPeriod(id); assert.equal(c.getSnapshot().data, null); await flush();
    assert.equal(calls.at(-1).period, id); calls.at(-1).resolve(payload(id).data); await pending;
  }
  assert.equal(calls.length, 6); c.dispose();
});

test('daily history preserves exact carry-forward values, effective dates and original publication timestamps', () => {
  const input = payload('15d', [
    {id:'day1',recorded_at:'2026-09-23T09:00:00Z',price:1425.1234,source:'verified',rate_date:'2026-09-23'},
    {id:'day2',recorded_at:'2026-09-24T00:00:00Z',price:1425.1234,source:'carried_forward',rate_date:'2026-09-24',
      timestamp_kind:'effective_at',updated_at:'2026-09-24T00:01:00Z',last_manual_update_at:'2026-09-23T09:00:00Z'},
  ]);
  const result = helpers.normalizeMarketHistory(input, '15d', series);
  assert.equal(result.points[1].price, result.points[0].price);
  assert.equal(result.points[1].source, 'carried_forward');
  assert.equal(result.points[1].rate_date, '2026-09-24');
  assert.equal(result.points[1].last_manual_update_at, '2026-09-23T09:00:00Z');
  assert.equal(result.points[1].timestamp_kind, 'effective_at');
  assert.equal(result.contains_simulated, false);
});

test('fast period changes abort old requests and late responses cannot overwrite the chosen range', async () => {
  const { controller: c, calls } = controllerFixture(); const first = c.start(); await flush();
  const latest = c.selectPeriod('5y'); await flush(); assert.equal(calls[0].signal.aborted, true);
  calls[1].resolve(payload('5y').data); await latest; calls[0].resolve(payload().data); await first; await flush();
  assert.equal(c.getSnapshot().data.period, '5y'); c.dispose();
});

test('refresh failure preserves known history with an error, retry replaces it, empty data clears old points', async () => {
  const { controller: c, calls } = controllerFixture(); const start = c.start(); await flush(); calls[0].resolve(payload().data); await start;
  const refresh = c.refresh(); assert.equal(c.getSnapshot().isRefreshing, true); await flush(); calls[1].reject(new Error('Offline')); await refresh;
  assert.equal(c.getSnapshot().error, 'Offline'); assert.equal(c.getSnapshot().data.points.length, 1);
  const retry = c.refresh(); await flush(); calls[2].resolve(payload('15d', []).data); await retry;
  assert.equal(c.getSnapshot().error, ''); assert.equal(c.getSnapshot().data.points.length, 0); c.dispose();
});

test('timeouts stop loading even if the fetch ignores abort, and disposal ignores late data', async () => {
  const { controller: c, calls } = controllerFixture(15); await c.start();
  assert.match(c.getSnapshot().error, /timed out/); assert.equal(c.getSnapshot().isLoading, false); assert.equal(calls[0].signal.aborted, true);
  const next = c.refresh(); await flush(); c.dispose(); calls[1].resolve(payload().data); await next;
  assert.equal(c.getSnapshot().data, null);
});

test('history API uses uncached query filters, supports WordPress fallback URLs and identifies an outdated plugin', async () => {
  const calls = [];
  const api = load('utils/marketHistoryApi.js', {
    'expo/fetch': { fetch: async (url, options) => { calls.push({url,options}); return calls.length === 1 ? { ok:false, status:404 } : { ok:true, json:async()=>payload() }; } },
    './popwoodApi': { POPWOOD_API_BASE_URL:'https://example.com/' }, './marketHistory': helpers,
  });
  const controller = new AbortController(); const result = await api.fetchMarketHistory({ period:'15d', series, signal:controller.signal });
  assert.equal(result.points.length, 1); assert.equal(calls.length, 2);
  assert.match(calls[1].url, /rest_route=\/popwood\/v1\/rates\/history/);
  assert.equal(new URL(calls[0].url).searchParams.get('market'), series.market);
  assert.equal(calls[0].options.cache, 'no-store'); assert.equal(calls[0].options.signal, controller.signal);
  const unavailable = load('utils/marketHistoryApi.js', { 'expo/fetch':{fetch:async()=>({ok:false,status:404})}, './popwoodApi':{POPWOOD_API_BASE_URL:'https://example.com'}, './marketHistory':helpers });
  await assert.rejects(unavailable.fetchMarketHistory({period:'15d',series}), /plugin to version 2.1.0/);
});

test('chart provides default selector, precise tooltip, single-point/empty/loading/error states without extra data', async () => {
  const native = Object.fromEntries(['View','Text','TouchableOpacity','ActivityIndicator'].map(n=>[n,n]));
  native.StyleSheet = { create: s=>s };
  const Chart = load('components/MarketHistoryChart.js', { 'react-native':native, '@expo/vector-icons':{Ionicons:'Ionicons'},
    'react-native-svg':{__esModule:true,default:'Svg',Circle:'Circle',Line:'Line',Path:'Path',Text:'SvgText'}, '../utils/marketHistory':helpers }).default;
  const changes = []; let retries = 0, screen;
  let history = {period:'15d',enabled:true,isLoading:true,isRefreshing:false,data:null,error:'',selectPeriod:p=>changes.push(p),refresh:()=>retries++};
  const render = async () => act(async()=>{if(screen)screen.update(React.createElement(Chart,{history}));else screen=create(React.createElement(Chart,{history}));});
  await render();
  try {
    assert.equal(screen.root.findAllByType('ActivityIndicator').length,1);
    assert.equal(screen.root.findAllByType('Svg').length,0);
    const radios=screen.root.findAllByType('TouchableOpacity'); assert.equal(radios.length,5);
    assert.equal(radios[0].props.accessibilityState.checked,true); await act(async()=>radios[4].props.onPress()); assert.deepEqual(changes,['5y']);
    history={...history,isLoading:false,data:helpers.normalizeMarketHistory(payload(),'15d',series)}; await render();
    const frame=screen.root.findAllByType('View').find(n=>n.props.onLayout); await act(async()=>frame.props.onLayout({nativeEvent:{layout:{width:280}}}));
    const plot=screen.root.findAllByType('View').find(n=>n.props.onTouchEnd);
    assert.ok(screen.root.findByType('Svg'));
    assert.equal(screen.root.findAllByType('Circle').length,2);
    await act(async()=>plot.props.onTouchEnd({nativeEvent:{locationX:100}}));
    const tooltip=screen.root.findByProps({testID:'market-rate-tooltip'});
    assert.match(tooltip.findAllByType('Text').map(n=>n.props.children).join(' '), /1,400.125/);
    const demoPayload=payload(); demoPayload.data.points[0].is_demo=true; demoPayload.data.points[0].source='simulated';
    history={...history,data:helpers.normalizeMarketHistory(demoPayload,'15d',series)};await render();
    assert.match(JSON.stringify(screen.toJSON()), /Demo history/);
    assert.match(JSON.stringify(screen.toJSON()), /Simulated/);
    history={...history,data:helpers.normalizeMarketHistory(payload(),'15d',series)};await render();
    assert.doesNotMatch(JSON.stringify(screen.toJSON()), /Demo history|Simulated/);
    history={...history,error:'Offline'};await render();assert.equal(screen.root.findAllByType('Svg').length,1);
    await act(async()=>screen.root.findByProps({accessibilityLabel:'Retry market history'}).props.onPress());assert.equal(retries,1);
    history={...history,data:helpers.normalizeMarketHistory(payload('15d',[]),'15d',series),error:''};await render();
    assert.equal(screen.root.findAllByType('Svg').length,0);
    assert.match(JSON.stringify(screen.toJSON()), /No published rates/);
  } finally {await act(async()=>screen.unmount());}
});
