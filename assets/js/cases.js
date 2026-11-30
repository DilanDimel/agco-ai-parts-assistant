/* Test cases for the decision rules. Shared by tests.html (runs live in the browser) and tests/run.js (Node).
   Each case: id, name, why (what it proves), req, qty, minutesOld, expect {route, reserve, order, escalate}. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CASES = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function base(o) {
    var r = { status: 'open', confidence: 88, safetyCritical: false, serial: 'FEN942-0815', fitsSerial: true,
      dealerStock: 2, agcoStock: 31, inventory: { available: true, minutesOld: 2 } };
    for (var k in o) r[k] = o[k];
    return r;
  }
  return [
    { id: 'T1', name: 'Normal reserve: 88%, qty 1, dealer has 2', why: 'Happy path. Dealer gets one-click Reserve.',
      req: base({}), qty: 1, expect: { route: 'reserve', reserve: true, order: false, escalate: true } },
    { id: 'T2', name: 'Boundary: exactly 80%', why: 'The rule is "80% or more", so 80 must pass (instructor feedback).',
      req: base({ confidence: 80 }), qty: 1, expect: { route: 'reserve', reserve: true, order: false, escalate: true } },
    { id: 'T3', name: 'Boundary: 79%', why: 'One point under the line must block Reserve and go to a specialist.',
      req: base({ confidence: 79 }), qty: 1, expect: { route: 'specialist', reserve: false, order: false, escalate: true } },
    { id: 'T4', name: '92% but safety-sensitive brake part', why: 'High confidence is not enough for safety parts (instructor feedback).',
      req: base({ confidence: 92, safetyCritical: true }), qty: 1, expect: { route: 'specialist', reserve: false, order: false, escalate: true } },
    { id: 'T5', name: '90% but serial number conflict', why: 'The part does not fit the serial entered, so a specialist checks (instructor feedback).',
      req: base({ confidence: 90, fitsSerial: false }), qty: 1, expect: { route: 'specialist', reserve: false, order: false, escalate: true } },
    { id: 'T6', name: '41% unlabeled cylinder, no serial', why: 'Original exception path from Sprint 10.',
      req: base({ confidence: 41, serial: '', fitsSerial: null }), qty: 1, expect: { route: 'specialist', reserve: false, order: false, escalate: true } },
    { id: 'T7', name: 'Stale stock data (47 min old)', why: 'Never promise stock from old data: shows "Stock unconfirmed" (instructor feedback).',
      req: base({ confidence: 90, inventory: { available: true, minutesOld: 47 } }), qty: 1, expect: { route: 'verify-stock', reserve: false, order: false, escalate: true } },
    { id: 'T8', name: 'Inventory system offline', why: 'Fallback: block commits and use the dealer callback queue.',
      req: base({ confidence: 95, inventory: { available: false, minutesOld: 0 } }), qty: 1, expect: { route: 'verify-stock', reserve: false, order: false, escalate: true } },
    { id: 'T9', name: 'Qty 3 with 2 at dealer, 31 at AGCO', why: 'Limit case: switches from Reserve to Order from AGCO.',
      req: base({}), qty: 3, expect: { route: 'order', reserve: false, order: true, escalate: true } },
    { id: 'T10', name: 'Qty 0', why: 'Invalid input is rejected, never silently changed.',
      req: base({}), qty: 0, expect: { route: 'invalid', reserve: false, order: false, escalate: true } },
    { id: 'T11', name: 'Qty 6', why: 'Above the 5-per-request limit.',
      req: base({}), qty: 6, expect: { route: 'invalid', reserve: false, order: false, escalate: true } },
    { id: 'T12', name: 'Out of stock everywhere', why: 'Regression test for the Sprint 10 defect: escalation must still work.',
      req: base({ dealerStock: 0, agcoStock: 0 }), qty: 1, expect: { route: 'specialist', reserve: false, order: false, escalate: true } },
    { id: 'T13', name: 'Repeat click after reserving', why: 'Decision is locked; nothing can double-count.',
      req: base({ status: 'reserved' }), qty: 1, expect: { route: 'closed', reserve: false, order: false, escalate: false } }
  ];
});
