/* Pilot economics model (team illustration, not AGCO data). Same defaults as the report and deck. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Econ = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  // Report-thread version (Nov 30, 2026). All values are team assumptions, not AGCO data.
  var DEFAULTS = {
    dealers: 12, requestsPerDealerMonth: 25, months: 6,
    baselineConversion: 0.70, incrementalPoints: 5, avgOrder: 350, contributionMargin: 0.30,
    wrongRate: 0.06, wrongReduction: 0.25, handlingCost: 120,
    minutesSaved: 5, laborRate: 45,
    naDealers: 1190
  };
  var SCENARIOS = {
    low: { incrementalPoints: 2, wrongReduction: 0.15 },
    base: { incrementalPoints: 5, wrongReduction: 0.25 },
    high: { incrementalPoints: 8, wrongReduction: 0.35 }
  };
  var COSTS = [
    { item: 'ERP integration and limited API', type: 'One-time', low: 0.5, high: 1.0 },
    { item: 'AI image recognition setup', type: 'One-time', low: 0.3, high: 0.5 },
    { item: 'AI vendor, first year', type: 'Annual', low: 0.2, high: 0.4 },
    { item: 'Cloud hosting (PaaS)', type: 'Annual', low: 0.1, high: 0.2 },
    { item: 'Security and compliance (MFA, audits, privacy review)', type: 'One-time', low: 0.2, high: 0.4 },
    { item: 'Dealer training and change management', type: 'One-time', low: 0.1, high: 0.2 },
    { item: 'Pilot program (10-15 dealers, one season)', type: 'One-time', low: 0.3, high: 0.5 }
  ];
  function costTotals() {
    var t = { low: 0, high: 0, oneLow: 0, oneHigh: 0, annLow: 0, annHigh: 0 };
    COSTS.forEach(function (c) {
      t.low += c.low; t.high += c.high;
      if (c.type === 'Annual') { t.annLow += c.low; t.annHigh += c.high; } else { t.oneLow += c.low; t.oneHigh += c.high; }
    });
    for (var k in t) t[k] = Math.round(t[k] * 10) / 10;
    return t;
  }
  function calc(a, requests) {
    var inc = a.incrementalPoints / 100;
    var incOrders = requests * inc;
    var incRevenue = incOrders * a.avgOrder;
    var contribution = incRevenue * a.contributionMargin;
    var orders = requests * (a.baselineConversion + inc);
    var returnsAvoided = orders * a.wrongRate * a.wrongReduction;
    var rework = returnsAvoided * a.handlingCost;
    var hours = requests * a.minutesSaved / 60;
    var timeValue = hours * a.laborRate;
    return { requests: requests, incOrders: incOrders, incRevenue: incRevenue, contribution: contribution,
      orders: orders, returnsAvoided: returnsAvoided, rework: rework, hours: hours, timeValue: timeValue,
      total: contribution + rework + timeValue };
  }
  function run(input) {
    var a = {}; for (var k in DEFAULTS) a[k] = DEFAULTS[k]; for (k in input || {}) a[k] = input[k];
    var pilot = calc(a, a.dealers * a.requestsPerDealerMonth * a.months);
    var na = calc(a, a.naDealers * a.requestsPerDealerMonth * 12);
    var onePoint = a.naDealers * a.requestsPerDealerMonth * 12 * 0.01 * a.avgOrder;
    var p = a.incrementalPoints;
    return { inputs: a, pilot: pilot, na: na, naPerPointRevenue: onePoint, naPerPointMargin: onePoint * a.contributionMargin,
      threeYearMarginRework: 3 * (na.contribution + na.rework),
      decision: p >= 5 ? 'Recommend North America scale-up' : p >= 3 ? 'Extend the pilot one more season' : 'Stop or redesign' };
  }
  return { DEFAULTS: DEFAULTS, SCENARIOS: SCENARIOS, COSTS: COSTS, costTotals: costTotals, run: run };
});
