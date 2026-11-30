(function () {
  var m = Live.money, esc = Live.esc;
  function $(id) { return document.getElementById(id); }

  // Cost table computed from the same line items the tests check.
  var t = Econ.costTotals();
  $('cost-table').querySelector('tbody').innerHTML = Econ.COSTS.map(function (c) {
    return '<tr><td>' + esc(c.item) + '</td><td>' + c.type + '</td><td class="r">$' + c.low.toFixed(1) + 'M</td><td class="r">$' + c.high.toFixed(1) + 'M</td></tr>';
  }).join('');
  $('cost-table').querySelector('tfoot').innerHTML =
    '<tr><td colspan="2">One-time subtotal</td><td class="r">$' + t.oneLow.toFixed(1) + 'M</td><td class="r">$' + t.oneHigh.toFixed(1) + 'M</td></tr>' +
    '<tr><td colspan="2">Annual subtotal (continues after the pilot)</td><td class="r">$' + t.annLow.toFixed(1) + 'M</td><td class="r">$' + t.annHigh.toFixed(1) + 'M</td></tr>' +
    '<tr><td colspan="2">Pilot-year total</td><td class="r">$' + t.low.toFixed(1) + 'M</td><td class="r">$' + t.high.toFixed(1) + 'M</td></tr>';

  var KEYS = ['dealers', 'requestsPerDealerMonth', 'incrementalPoints', 'avgOrder', 'contributionMargin', 'wrongReduction', 'minutesSaved'];
  var state = {};
  function setScenario(name) {
    var s = Econ.SCENARIOS[name];
    KEYS.forEach(function (k) { state[k] = k in s ? s[k] : Econ.DEFAULTS[k]; });
    document.querySelectorAll('[data-sc]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sc') === name); });
    render();
  }
  function show(k) {
    var v = state[k], el = $('i-' + k), u = el.getAttribute('data-unit');
    el.value = v;
    $('o-' + k).textContent = u === '%' ? Math.round(v * 100) + '%' : u === '$' ? '$' + v : v + (u || '');
  }
  function row(label, value, note) {
    return '<tr><td>' + label + (note ? '<br><span class="small muted">' + note + '</span>' : '') + '</td><td class="r">' + value + '</td></tr>';
  }
  function n(x) { return Math.round(x).toLocaleString(); }
  function render() {
    KEYS.forEach(show);
    var r = Econ.run(state), p = r.pilot, a = r.inputs;
    $('model-table').querySelector('tbody').innerHTML =
      row('Eligible requests', n(p.requests), a.dealers + ' dealers × ' + a.requestsPerDealerMonth + '/month × ' + a.months + ' months') +
      row('Incremental orders', n(p.incOrders), a.incrementalPoints + ' points above matched control dealers') +
      row('Incremental parts revenue', m(p.incRevenue), '× $' + a.avgOrder + ' average order') +
      row('Contribution margin', m(p.contribution), Math.round(a.contributionMargin * 100) + '% of incremental revenue') +
      row('Avoided rework', m(p.rework), n(p.returnsAvoided) + ' fewer wrong-part returns × $' + a.handlingCost) +
      row('Dealer time freed', m(p.timeValue), n(p.hours) + ' hours × $' + a.laborRate + '/hour (capacity, not cash)') +
      '<tr><td><strong>Measured pilot value</strong></td><td class="r"><strong>' + m(p.total) + '</strong></td></tr>';
    var t = Econ.costTotals();
    $('model-note').innerHTML = '<p><strong>Against a $' + t.low + '&ndash;' + t.high + 'M pilot cost, the season returns about ' + m(p.total) +
      '.</strong> That is expected: the money buys a reliable answer to one question, whether incremental conversion clears the bar for North America.</p>';
    var na = r.na;
    $('scale-table').querySelector('tbody').innerHTML =
      row('Eligible requests a year', n(na.requests)) +
      row('Each 1 point of incremental conversion', m(r.naPerPointRevenue, 2) + ' revenue', m(r.naPerPointMargin, 2) + ' contribution margin') +
      row('Incremental revenue at ' + a.incrementalPoints + ' points', m(na.incRevenue)) +
      row('Contribution margin', m(na.contribution)) +
      row('Avoided rework', m(na.rework)) +
      row('Dealer time freed', m(na.timeValue), n(na.hours) + ' hours') +
      '<tr><td><strong>Total annual value</strong></td><td class="r"><strong>' + m(na.total) + '</strong></td></tr>' +
      row('Three years of margin plus avoided rework', m(r.threeYearMarginRework), 'must cover NA rollout and run cost');
    $('decision').textContent = r.decision;
  }
  KEYS.forEach(function (k) {
    $('i-' + k).addEventListener('input', function (e) {
      state[k] = parseFloat(e.target.value);
      document.querySelectorAll('[data-sc]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      render();
    });
  });
  document.querySelectorAll('[data-sc]').forEach(function (b) { b.addEventListener('click', function () { setScenario(b.getAttribute('data-sc')); }); });
  $('reset-model').addEventListener('click', function () { setScenario('base'); });
  setScenario('base');
})();
