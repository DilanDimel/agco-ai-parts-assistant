// Run with: node tests/run.js  (no dependencies)
const assert = require('assert');
const Rules = require('../assets/js/rules.js');
const CASES = require('../assets/js/cases.js');
const Econ = require('../assets/js/econ.js');

const NOW = Date.UTC(2026, 10, 30, 15, 0, 0);
let failed = 0;
function check(name, fn) {
  try { fn(); console.log('PASS', name); } catch (e) { failed++; console.log('FAIL', name, '-', e.message); }
}

for (const c of CASES) {
  check(c.id + ' ' + c.name, () => {
    const req = JSON.parse(JSON.stringify(c.req));
    req.inventory.syncedAt = NOW - req.inventory.minutesOld * 60000;
    const ev = Rules.evaluate(req, c.qty, NOW);
    assert.strictEqual(ev.route, c.expect.route, 'route');
    assert.strictEqual(ev.reserve.allowed, c.expect.reserve, 'reserve');
    assert.strictEqual(ev.order.allowed, c.expect.order, 'order');
    assert.strictEqual(ev.escalate.allowed, c.expect.escalate, 'escalate');
  });
}

check('decide(): reserve lowers dealer stock and locks the request', () => {
  const req = { status: 'open', confidence: 88, serial: 'X', fitsSerial: true, dealerStock: 2, agcoStock: 31, inventory: { available: true, syncedAt: NOW } };
  const r = Rules.decide(req, 'reserve', 1, 'tester', NOW);
  assert.strictEqual(r.dealerStock, 1); assert.strictEqual(r.status, 'reserved');
  assert.throws(() => Rules.decide(r, 'reserve', 1, 'tester', NOW));
});
check('decide(): refuses reserve below 80%', () => {
  const req = { status: 'open', confidence: 79, serial: 'X', fitsSerial: true, dealerStock: 2, agcoStock: 31, inventory: { available: true, syncedAt: NOW } };
  assert.throws(() => Rules.decide(req, 'reserve', 1, 'tester', NOW));
});
check('validateQty rejects 1.5, blank and text', () => {
  ['1.5', '', 'abc'].forEach(v => assert.strictEqual(Rules.validateQty(v).ok, false));
});

check('Cost lines sum to $1.7-3.2M', () => {
  const t = Econ.costTotals();
  assert.strictEqual(t.low, 1.7); assert.strictEqual(t.high, 3.2);
  assert.strictEqual(t.oneLow + t.annLow, 1.7);
});
check('Pilot model matches the report version (1,800 requests, base ~$19K)', () => {
  const r = Econ.run();
  assert.strictEqual(r.pilot.requests, 1800);
  assert.strictEqual(Math.round(r.pilot.incOrders), 90);
  assert.strictEqual(Math.round(r.pilot.incRevenue), 31500);
  assert.strictEqual(Math.round(r.pilot.contribution), 9450);
  assert.strictEqual(Math.round(r.pilot.rework), 2430);
  assert.strictEqual(Math.round(r.pilot.timeValue), 6750);
  assert.strictEqual(Math.round(r.pilot.total / 1000), 19);
  assert.strictEqual(r.na.requests, 357000);
  assert.strictEqual(Math.round(r.naPerPointRevenue / 1e4) / 100, 1.25);
  assert.strictEqual(Math.round(r.na.total / 1e5) / 10, 3.7);
  assert.strictEqual(Math.round(r.threeYearMarginRework / 1e5) / 10, 7.1);
  const lo = Econ.run(Econ.SCENARIOS.low), hi = Econ.run(Econ.SCENARIOS.high);
  assert.strictEqual(Math.round(lo.pilot.total / 1000), 12);
  assert.strictEqual(Math.round(hi.pilot.total / 1000), 25);
  assert.strictEqual(Math.round(lo.na.total / 1e5) / 10, 2.4);
  assert.strictEqual(Math.round(hi.na.total / 1e5) / 10, 5.0);
  assert.strictEqual(Econ.run({ incrementalPoints: 4 }).decision, 'Extend the pilot one more season');
});

console.log(failed ? `\n${failed} failed` : '\nAll tests passed');
process.exit(failed ? 1 : 0);
