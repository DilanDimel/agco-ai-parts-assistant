(function () {
  var esc = Live.esc;
  function yn(b) { return b ? 'yes' : 'no'; }
  function desc(e) { return 'route <b>' + e.route + '</b> · reserve ' + yn(e.reserve) + ' · order ' + yn(e.order) + ' · escalate ' + yn(e.escalate); }
  function run() {
    var now = Date.now(), pass = 0, rows = [];
    window.CASES.forEach(function (c) {
      var req = JSON.parse(JSON.stringify(c.req));
      req.inventory.syncedAt = now - req.inventory.minutesOld * 60000;
      var ev = Rules.evaluate(req, c.qty, now);
      var act = { route: ev.route, reserve: ev.reserve.allowed, order: ev.order.allowed, escalate: ev.escalate.allowed };
      var ok = act.route === c.expect.route && act.reserve === c.expect.reserve && act.order === c.expect.order && act.escalate === c.expect.escalate;
      if (ok) pass++;
      var reason = (ev.reasons && ev.reasons[0]) || (ev.reserve.allowed ? 'Reserve enabled' : ev.order.allowed ? 'Order from AGCO enabled' : ev.reserve.reason);
      rows.push('<tr><td class="mono">' + c.id + '</td><td><strong>' + esc(c.name) + '</strong><br><span class="small muted">' + esc(c.why) + '</span></td><td class="small">' + desc(c.expect) +
        '</td><td class="small">' + desc(act) + '<br><span class="muted">“' + esc(reason) + '”</span></td><td>' + (ok ? '<span class="badge ok">PASS</span>' : '<span class="badge bad">FAIL</span>') + '</td></tr>');
    });
    document.querySelector('#test-table tbody').innerHTML = rows.join('');
    var total = window.CASES.length;
    document.getElementById('test-summary').innerHTML =
      '<div class="card kpi"><div class="label">Passed</div><div class="num" style="color:var(--field)">' + pass + ' / ' + total + '</div><div class="sub">run ' + new Date(now).toLocaleTimeString() + '</div></div>' +
      '<div class="card kpi"><div class="label">Instructor-requested cases</div><div class="num">6</div><div class="sub">T2, T3, T4, T5, T7, T8</div></div>' +
      '<div class="card kpi"><div class="label">Escalate available on open requests</div><div class="num">' + window.CASES.filter(function (c) { return c.expect.escalate; }).length + ' / ' + (total - 1) + '</div><div class="sub">locked only after a decision</div></div>';
  }
  document.getElementById('pol-conf').textContent = Rules.POLICY.confidenceMin;
  document.getElementById('pol-stale').textContent = Rules.POLICY.staleMinutes;
  document.getElementById('pol-qty').textContent = Rules.POLICY.qtyMin + '–' + Rules.POLICY.qtyMax;
  document.getElementById('rerun').addEventListener('click', run);
  run();
})();
