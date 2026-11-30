/* Connected AI Parts Assistant demo. All records are simulated. Decisions go through Rules.decide(). */
(function () {
  var KEY = 't2-agco-demo-v2';
  var esc = Live.esc;
  var $ = function (id) { return document.getElementById(id); };
  var MIN = 60000;
  var IMG = { belt: 'assets/img/part-belt.jpg', cyl: 'assets/img/part-cylinder.jpg', dpf: 'assets/img/part-dpf.jpg', hyd: 'assets/img/part-hydraulic.jpg' };

  function seed() {
    var now = Date.now();
    function r(o) {
      var base = { status: 'open', qty: 1, safetyCritical: false, fitsSerial: true, inventory: { available: true, syncedAt: now - 2 * MIN }, created: now - 40 * MIN, farmer: 'Hart Farms' };
      for (var k in o) base[k] = o[k];
      return base;
    }
    return {
      seq: 1048, selected: 'R-1042', filter: 'all', tab: 'home', unread: { orders: false, alerts: false },
      requests: [
        r({ id: 'R-1042', source: 'fault', code: 'T4410', machine: 'Fendt 942 Vario', serial: 'FEN942-0815', part: 'Transmission oil temperature sensor', partNo: 'SIM-4410-TS', price: 86, confidence: 88, dealerStock: 2, agcoStock: 31, test: 'T1' }),
        r({ id: 'R-1045', source: 'photo', img: 'belt', machine: 'Massey Ferguson 5713 SL', serial: 'MF5713-2231', part: 'Alternator drive belt', partNo: 'SIM-5713-DB', price: 64, confidence: 80, dealerStock: 3, agcoStock: 14, test: 'T2' }),
        r({ id: 'R-1047', source: 'photo', machine: 'Valtra N175', serial: 'VN175-1180', part: 'Cab air filter', partNo: 'SIM-175-CF', price: 48, confidence: 79, dealerStock: 6, agcoStock: 52, test: 'T3' }),
        r({ id: 'R-1043', source: 'photo', machine: 'Fendt 724 Vario', serial: 'FEN724-3307', part: 'Front brake pad set', partNo: 'SIM-724-BP', price: 312, confidence: 92, safetyCritical: true, dealerStock: 4, agcoStock: 22, test: 'T4' }),
        r({ id: 'R-1044', source: 'fault', code: 'P2463', img: 'dpf', machine: 'Valtra T235', serial: 'VT235-0442', part: 'Diesel particulate filter (fits T Series 2021+ only)', partNo: 'SIM-T235-DPF', price: 1890, confidence: 90, fitsSerial: false, dealerStock: 1, agcoStock: 6, test: 'T5' }),
        r({ id: 'R-1039', source: 'photo', img: 'cyl', machine: 'Unknown (no label)', serial: '', fitsSerial: null, part: 'Hydraulic cylinder, possible loader lift', partNo: 'SIM-HC-??', price: 640, confidence: 41, dealerStock: 2, agcoStock: 8, test: 'T6' }),
        r({ id: 'R-1046', source: 'fault', code: 'B1A20', machine: 'Massey Ferguson 8S.265', serial: 'MF8S-0960', part: '150A alternator', partNo: 'SIM-8S-ALT', price: 455, confidence: 90, dealerStock: 1, agcoStock: 9, inventory: { available: true, syncedAt: now - 47 * MIN }, test: 'T7' }),
        r({ id: 'R-1041', source: 'photo', img: 'hyd', machine: 'Massey Ferguson 9700 mower', serial: 'MF9700-0127', part: 'Hydraulic fitting kit', partNo: 'SIM-9700-HF', price: 39, confidence: 84, dealerStock: 5, agcoStock: 40 }),
        r({ id: 'R-1040', source: 'fault', code: 'P0087', machine: 'Massey Ferguson 5713 SL', serial: 'MF5713-2231', part: 'Fuel filter element', partNo: 'SIM-5713-FF', price: 27, confidence: 97, qty: 2, dealerStock: 0, agcoStock: 140, test: 'T9' }),
        r({ id: 'R-1038', source: 'fault', code: 'P0401', machine: 'Valtra A145', serial: 'VA145-2210', part: 'EGR valve', partNo: 'SIM-A145-EGR', price: 520, confidence: 93, dealerStock: 0, agcoStock: 11, status: 'reserved', decision: { action: 'reserve', qty: 1, actor: 'Dealer parts counter', at: now - 3 * 3600000 } })
      ],
      orders: [
        { id: 'ORD-7715', req: 'R-1038', part: 'EGR valve', status: 'Reserved at dealer', eta: null, at: now - 3 * 3600000 },
        { id: 'ORD-7709', req: null, part: 'Hydraulic oil filter (×2)', status: 'On order from AGCO warehouse', eta: now + 6 * 86400000, at: now - 2 * 86400000 }
      ],
      alerts: [{ at: now - 3 * 3600000, kind: 'ok', title: 'EGR valve reserved', body: 'Hart Machinery Co. reserved your part. Pick up today or choose on-farm delivery.' }],
      feed: [], audit: [{ at: now - 3 * 3600000, req: 'R-1038', action: 'Reserved 1 × EGR valve', actor: 'Dealer parts counter' }],
      scan: { pick: null, serial: 'MF5713-2231', result: null, own: null }
    };
  }

  var S;
  function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (!S || !S.requests) S = seed(); }
  var chan = ('BroadcastChannel' in window) ? new BroadcastChannel(KEY) : null;
  function save() {
    var copy = JSON.parse(JSON.stringify(S)); if (copy.scan) copy.scan.own = null; // never persist the user's photo
    try { localStorage.setItem(KEY, JSON.stringify(copy)); } catch (e) {}
    if (chan) chan.postMessage('sync');
  }
  function syncFromOther() { var own = S.scan.own; load(); S.scan.own = own; renderAll(); }
  if (chan) chan.onmessage = syncFromOther;
  window.addEventListener('storage', function (e) { if (e.key === KEY) syncFromOther(); });

  function time(t) { return new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function day(t) { return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }); }
  function feed(lane, text) { S.feed.unshift({ at: Date.now(), lane: lane, text: text }); S.feed = S.feed.slice(0, 60); }
  function alertFarmer(kind, title, body) { S.alerts.unshift({ at: Date.now(), kind: kind, title: title, body: body }); S.unread.alerts = true; }
  function find(id) { return S.requests.filter(function (r) { return r.id === id; })[0]; }
  function evalReq(r, qty) { return Rules.evaluate(r, qty == null ? r.qty : qty, Date.now()); }
  function hint(t) { $('guide-hint').textContent = t; }

  /* ---------- Dealer desk ---------- */
  function bucket(r) {
    var ev = evalReq(r);
    if (ev.route === 'closed') return 'done';
    if (ev.route === 'reserve' || ev.route === 'order') return 'ready';
    return 'review';
  }
  function renderKpis() {
    var c = { open: 0, ready: 0, review: 0, done: 0 };
    S.requests.forEach(function (r) { var b = bucket(r); c[b]++; if (b !== 'done') c.open++; });
    $('kpis').innerHTML = [['Open', c.open], ['Ready for dealer', c.ready], ['Needs review', c.review], ['Done', c.done]]
      .map(function (k) { return '<div><div class="n">' + k[1] + '</div><div class="l">' + k[0] + '</div></div>'; }).join('');
  }
  function renderQueue() {
    document.querySelectorAll('[data-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === S.filter); });
    var list = S.requests.filter(function (r) { return S.filter === 'all' || bucket(r) === S.filter; });
    $('queue').innerHTML = list.length ? list.map(function (r) {
      var ev = evalReq(r);
      return '<li><button data-id="' + r.id + '" aria-current="' + (r.id === S.selected) + '"><span class="qid">' + r.id + ' · ' + (r.source === 'fault' ? 'Fault ' + esc(r.code) : 'Photo') + '</span>' +
        '<span class="st ' + ev.route + '">' + (ev.route === 'closed' ? statusText(r) : ev.label) + '</span><span class="qpart">' + esc(r.part) + '</span>' +
        '<span class="qmeta">' + esc(r.machine) + ' · AI ' + r.confidence + '%</span></button></li>';
    }).join('') : '<li class="muted" style="padding:16px">No requests in this filter.</li>';
  }
  function statusText(r) { return { reserved: 'Reserved', ordered: 'Ordered from AGCO', escalated: 'With specialist' }[r.status] || r.status; }
  function meter(conf) {
    var col = conf >= Rules.POLICY.confidenceMin ? 'var(--field)' : 'var(--wheat)';
    return '<div class="meter" role="img" aria-label="AI confidence ' + conf + ' percent; minimum 80"><i style="width:' + conf + '%;background:' + col + '"></i><b title="80% minimum"></b></div><div class="meter-l"><span>0%</span><span>80% min</span><span>100%</span></div>';
  }
  function renderDetail() {
    var r = find(S.selected) || S.requests[0];
    if (!r) { $('detail').innerHTML = '<p class="muted">No request selected.</p>'; return; }
    S.selected = r.id;
    var ev = evalReq(r);
    var age = Math.floor((Date.now() - r.inventory.syncedAt) / MIN);
    var stale = !r.inventory.available || age > Rules.POLICY.staleMinutes;
    var visual = r.img ? '<img src="' + IMG[r.img] + '" alt="AI-generated photo of the part">' : r.ownImg ? '<img src="' + r.ownImg + '" alt="Photo you selected">' :
      '<div class="fault">' + (r.source === 'fault' ? 'AGCO Connect<br>fault ' + esc(r.code) : 'Photo<br>(not shown)') + '</div>';
    var serialFact = !r.serial ? ['bad', 'Serial', 'Missing'] : r.fitsSerial === false ? ['bad', 'Serial check', 'Conflict'] : ['good', 'Serial check', 'Fits ' + esc(r.serial)];
    var facts = [
      [r.confidence >= Rules.POLICY.confidenceMin ? 'good' : 'warn', 'AI confidence', r.confidence + '%'],
      serialFact,
      [r.safetyCritical ? 'warn' : '', 'Safety-sensitive', r.safetyCritical ? 'Yes' : 'No'],
      ['', 'Dealer stock', r.dealerStock],
      ['', 'AGCO warehouse', r.agcoStock],
      [stale ? 'bad' : 'good', 'Stock data', !r.inventory.available ? 'Offline' : (age < 1 ? 'Just now' : age + ' min old')]
    ];
    var closed = ev.route === 'closed';
    var whyClass = closed ? 'ok' : (ev.route === 'reserve' || ev.route === 'order') ? 'ok' : ev.route === 'verify-stock' ? 'stale' : 'no';
    var whyText = closed ? 'Decision locked: ' + statusText(r) + ' by ' + esc(r.decision.actor) + ' at ' + time(r.decision.at) + '. Buttons stay disabled so nothing can double-count.' :
      (ev.route === 'reserve' ? '<strong>Ready for dealer approval.</strong> All checks pass and the dealer has stock. Nothing happens until you click Reserve.' :
       ev.route === 'order' ? '<strong>Ready for dealer approval.</strong> All checks pass; the dealer is short, so order from the AGCO warehouse.' :
       '<strong>' + esc(ev.label) + ':</strong> ' + ev.reasons.map(esc).join(' '));
    $('detail').innerHTML =
      '<div class="top">' + visual + '<div><div class="small muted mono">' + r.id + ' · ' + (r.source === 'fault' ? 'Started automatically from a fault code' : 'Farmer photo request') + (r.test ? ' · test ' + r.test : '') + '</div>' +
      '<h3 style="margin:4px 0">' + esc(r.part) + '</h3><div class="small muted">' + esc(r.machine) + ' · ' + esc(r.farmer) + ' · <span class="mono">' + esc(r.partNo) + '</span> · $' + r.price + '</div>' + meter(r.confidence) + '</div></div>' +
      '<div class="facts">' + facts.map(function (f) { return '<div class="fact ' + f[0] + '"><div class="l">' + f[1] + '</div><div class="v">' + f[2] + '</div></div>'; }).join('') + '</div>' +
      '<div class="why ' + whyClass + '">' + whyText + '</div>' +
      (closed ? '' : '<div class="qty-row"><label>Quantity<input id="qty" inputmode="numeric" value="' + esc(r.qty) + '" aria-describedby="qty-msg"></label><span id="qty-msg" class="ph-err" role="alert"></span></div>') +
      '<div class="btn-row">' +
      '<button class="btn green" data-act="reserve"' + (ev.reserve.allowed ? '' : ' disabled') + ' title="' + esc(ev.reserve.reason || 'Reserve from dealer stock') + '">Reserve &amp; notify farmer</button>' +
      '<button class="btn blue" data-act="order"' + (ev.order.allowed ? '' : ' disabled') + ' title="' + esc(ev.order.reason || 'Order from AGCO warehouse') + '">Order from AGCO</button>' +
      '<button class="btn warn" data-act="escalate"' + (ev.escalate.allowed ? '' : ' disabled') + '>Send to specialist</button>' +
      (ev.recheck.allowed && !closed ? '<button class="btn ghost" data-act="recheck">Re-check stock</button>' : '') +
      '</div>' +
      (closed ? '' : '<p class="small muted mt1">' + (ev.reserve.allowed || ev.order.allowed ? 'The AI suggested this part. A person approves it.' : 'Reserve and Order unlock only at 80%+ confidence, a matching serial, a non-safety part and fresh stock data.') + '</p>');
    var q = $('qty');
    if (q) q.addEventListener('input', function () {
      r.qty = q.value; var e2 = evalReq(r, q.value);
      q.setAttribute('aria-invalid', !e2.qty.ok); $('qty-msg').textContent = e2.qty.ok ? '' : e2.qty.msg;
      document.querySelector('[data-act="reserve"]').disabled = !e2.reserve.allowed;
      document.querySelector('[data-act="order"]').disabled = !e2.order.allowed;
      save(); renderKpis(); renderQueue();
    });
  }

  function act(action) {
    var r = find(S.selected); if (!r) return;
    var idx = S.requests.indexOf(r);
    if (action === 'recheck') {
      r.inventory = { available: true, syncedAt: Date.now() };
      feed('ERP', r.id + ': live stock re-checked. Dealer ' + r.dealerStock + ', AGCO ' + r.agcoStock + '.');
      hint('Stock re-synced. If the other checks pass, Reserve is now available.');
      save(); renderAll(); return;
    }
    var updated;
    try { updated = Rules.decide(r, action, r.qty, 'Dealer parts counter', Date.now()); }
    catch (e) { hint('Blocked: ' + e.message); return; }
    S.requests[idx] = updated;
    var q = updated.decision.qty;
    if (action === 'reserve') {
      S.audit.unshift({ at: Date.now(), req: r.id, action: 'Reserved ' + q + ' × ' + r.part, actor: 'Dealer parts counter' });
      feed('Dealer', r.id + ': dealer approved and reserved ' + q + '. Dealer stock ' + r.dealerStock + ' → ' + updated.dealerStock + '.');
      feed('ERP', 'Reservation written to dealer inventory.');
      addOrder(r, 'Reserved at dealer', null);
      alertFarmer('ok', r.part + ' reserved', 'Hart Machinery Co. reserved ' + q + ' for you. Pick up today or choose on-farm delivery.');
      hint('Reserved. Check the farmer’s Alerts and Orders tabs.');
    } else if (action === 'order') {
      S.audit.unshift({ at: Date.now(), req: r.id, action: 'Ordered ' + q + ' × ' + r.part + ' from AGCO', actor: 'Dealer parts counter' });
      feed('Dealer', r.id + ': dealer approved an AGCO warehouse order for ' + q + '.');
      feed('ERP', 'AGCO order created. Warehouse stock ' + r.agcoStock + ' → ' + updated.agcoStock + '. ETA calculated.');
      addOrder(r, 'On order from AGCO warehouse', Date.now() + 4 * 86400000);
      alertFarmer('info', r.part + ' ordered', 'Your dealer ordered this from the AGCO warehouse. Estimated arrival ' + day(Date.now() + 4 * 86400000) + '. We’ll tell you if that changes.');
      hint('Ordered from AGCO. Try step 5 to see an automatic ETA update.');
    } else {
      S.audit.unshift({ at: Date.now(), req: r.id, action: 'Sent to parts specialist', actor: 'Dealer parts counter' });
      feed('Dealer', r.id + ': sent to a parts specialist with the photo, serial and stock attached.');
      addOrder(r, 'Specialist reviewing', null);
      alertFarmer('info', 'A specialist is checking your part', 'To make sure you get the right ' + r.part.toLowerCase() + ', a parts specialist is reviewing your request. Expect a call within 2 business hours.');
      hint('Escalated. The farmer was told a specialist is checking.');
    }
    save(); renderAll();
  }
  function addOrder(r, status, eta) {
    var existing = S.orders.filter(function (o) { return o.req === r.id; })[0];
    if (existing) { existing.status = status; existing.eta = eta; existing.at = Date.now(); }
    else S.orders.unshift({ id: 'ORD-' + (7716 + S.orders.length), req: r.id, part: r.part, status: status, eta: eta, at: Date.now() });
    S.unread.orders = true;
  }

  /* ---------- Farmer phone ---------- */
  var SAMPLES = {
    belt: { label: 'Worn drive belt', part: 'Alternator drive belt', partNo: 'SIM-5713-DB', price: 64, confidence: 62 },
    hyd: { label: 'Hydraulic fitting', part: 'Hydraulic fitting kit', partNo: 'SIM-9700-HF', price: 39, confidence: 86 },
    dpf: { label: 'Exhaust filter', part: 'Diesel particulate filter', partNo: 'SIM-5713-DPF', price: 1640, confidence: 91 },
    cyl: { label: 'Unlabeled cylinder', part: 'Hydraulic cylinder, possible loader lift', partNo: 'SIM-HC-??', price: 640, confidence: 41 }
  };
  var SERIAL_RE = /^[A-Z0-9]{2,6}-\d{4}$/;
  function phone() {
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tab') === S.tab); });
    $('orders-dot').hidden = !S.unread.orders; $('alerts-dot').hidden = !S.unread.alerts;
    var h = '';
    if (S.tab === 'home') {
      var openFault = S.requests.filter(function (r) { return r.source === 'fault' && r.status === 'open'; }).length;
      h = '<div class="ph-title">Good morning, Hart Farms</div>' +
        '<div class="ph-card" id="ph-weather"><div class="small muted">Loading live field weather…</div></div>' +
        '<div class="ph-card ph-info"><h4>Your connected machines</h4><div class="small">5 machines sharing fault codes with Hart Machinery Co. (opt-in). ' + openFault + ' open fault request' + (openFault === 1 ? '' : 's') + '.</div><div class="small mt1"><a href="privacy.html#map">What data is shared?</a> · Turn off anytime in Settings</div></div>' +
        S.alerts.slice(0, 2).map(alertCard).join('') +
        '<button class="btn primary ph-btn" data-go="scan">Scan a part</button>';
    } else if (S.tab === 'scan') h = scanScreen();
    else if (S.tab === 'orders') {
      S.unread.orders = false;
      h = '<div class="ph-title">Orders</div>' + S.orders.map(function (o) {
        return '<div class="ph-card ' + (/Reserved/.test(o.status) ? 'ph-ok' : /Specialist/.test(o.status) ? '' : 'ph-info') + '"><div class="small muted mono">' + o.id + (o.req ? ' · ' + o.req : '') + '</div><h4>' + esc(o.part) + '</h4><div class="small"><strong>' + esc(o.status) + '</strong>' +
          (o.eta ? ' · ETA ' + day(o.eta) : '') + '</div><div class="small muted">Updated ' + day(o.at) + ' ' + time(o.at) + '</div></div>';
      }).join('');
    } else {
      S.unread.alerts = false;
      h = '<div class="ph-title">Alerts</div>' + (S.alerts.length ? S.alerts.map(alertCard).join('') : '<p class="small muted">No alerts.</p>');
    }
    $('ph-body').innerHTML = h;
    $('orders-dot').hidden = !S.unread.orders; $('alerts-dot').hidden = !S.unread.alerts;
    if (S.tab === 'home') Live.weather('hesston').then(function (w) {
      var el = $('ph-weather'); if (!el) return;
      el.className = 'ph-card ' + (w.windowOpen ? 'ph-ok' : '');
      el.innerHTML = '<div class="small muted">Field conditions near ' + esc(w.site.name) + ' <span class="badge live">LIVE</span></div><h4>' + w.tempF + '°F · ' + esc(w.sky) + '</h4><div class="small">Wind ' + w.wind + ' mph · 3-day rain ' + w.rain3.toFixed(2) + ' in · Field window <strong>' + (w.windowOpen ? 'open' : 'limited') + '</strong></div>' +
        (w.windowOpen ? '<div class="small mt1">Good field days ahead: parts requests are flagged as time-critical for your dealer.</div>' : '');
    }).catch(function () { var el = $('ph-weather'); if (el) el.innerHTML = '<div class="small muted">Live weather unavailable right now.</div>'; });
    if (S.tab === 'scan') wireScan();
  }
  function alertCard(a) {
    return '<div class="ph-card ' + (a.kind === 'ok' ? 'ph-ok' : a.kind === 'alert' ? 'ph-alert' : 'ph-info') + '"><div class="small muted">' + time(a.at) + '</div><h4>' + esc(a.title) + '</h4><div class="small">' + esc(a.body) + '</div></div>';
  }
  function scanScreen() {
    var sc = S.scan, h = '<div class="ph-title">Scan a part</div>';
    if (sc.result) {
      var res = sc.result, ok = res.confidence >= Rules.POLICY.confidenceMin;
      return h + (res.img ? '<img class="preview-img" src="' + res.img + '" alt="Selected part photo">' : '') +
        '<div class="ph-card ' + (ok ? 'ph-ok' : '') + '"><div class="small muted">AI suggestion <span class="badge sim">SIMULATED SCORE</span></div><h4>' + esc(res.part) + '</h4>' + meter(res.confidence) +
        '<div class="small mt1">' + res.confidence + '% confident for serial <span class="mono">' + esc(res.serial) + '</span>. ' +
        (ok ? 'Your dealer will confirm stock and approve the order.' : 'Below 80%, so a parts specialist will check before anything is ordered.') + '</div></div>' +
        '<button class="btn primary ph-btn" id="send-req">Send to Hart Machinery Co.</button><button class="btn ghost ph-btn mt1" id="rescan">Start over</button>';
    }
    return h + '<p class="small muted">Pick a sample photo, or try your own. Your photo stays on this device; nothing is uploaded.</p><div class="thumbs">' +
      Object.keys(SAMPLES).map(function (k) { return '<button data-pick="' + k + '" aria-pressed="' + (sc.pick === k) + '"><img src="' + IMG[k] + '" alt=""><span>' + SAMPLES[k].label + '</span></button>'; }).join('') +
      '</div><label class="ph-field">Or use your own photo<input type="file" accept="image/*" id="own-photo"></label>' +
      (sc.own ? '<img class="preview-img" src="' + sc.own + '" alt="Your photo preview">' : '') +
      '<label class="ph-field">Machine serial number<input id="serial" value="' + esc(sc.serial) + '" autocomplete="off" spellcheck="false" aria-describedby="serial-err"></label><div class="ph-err" id="serial-err" role="alert"></div>' +
      '<button class="btn primary ph-btn" id="identify"' + (sc.pick || sc.own ? '' : ' disabled') + '>Identify part</button>';
  }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i += 97) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function wireScan() {
    document.querySelectorAll('[data-pick]').forEach(function (b) { b.addEventListener('click', function () { S.scan.pick = b.getAttribute('data-pick'); S.scan.own = null; phone(); }); });
    var f = $('own-photo');
    if (f) f.addEventListener('change', function () {
      var file = f.files[0]; if (!file || !/^image\//.test(file.type)) return;
      if (file.size > 15e6) { $('serial-err').textContent = 'That photo is over 15 MB. Try a smaller one.'; return; }
      var rd = new FileReader();
      rd.onload = function () { S.scan.own = rd.result; S.scan.pick = null; phone(); };
      rd.readAsDataURL(file); // read locally only; never sent anywhere
    });
    var s = $('serial'); if (s) s.addEventListener('input', function () { S.scan.serial = s.value.toUpperCase(); });
    var id = $('identify');
    if (id) id.addEventListener('click', function () {
      var serial = ($('serial').value || '').trim().toUpperCase();
      if (!SERIAL_RE.test(serial)) { $('serial-err').textContent = 'Enter the serial from the machine plate, like MF5713-2231.'; return; }
      var res;
      if (S.scan.pick) { var p = SAMPLES[S.scan.pick]; res = { part: p.part, partNo: p.partNo, price: p.price, confidence: p.confidence, img: IMG[S.scan.pick], imgKey: S.scan.pick }; }
      else { var conf = 35 + hashStr(S.scan.own) % 61; res = { part: conf >= 80 ? 'Hydraulic fitting kit (possible match)' : 'Unrecognized part', partNo: 'SIM-OWN-' + conf, price: 0, confidence: conf, img: S.scan.own }; }
      res.serial = serial; S.scan.result = res;
      feed('Farmer', 'Photo and serial ' + serial + ' submitted from the FarmerCore app.');
      feed('AI', 'Suggested "' + res.part + '" at ' + res.confidence + '% (simulated model).');
      save(); phone(); renderFeed();
    });
    var send = $('send-req');
    if (send) send.addEventListener('click', function () {
      var res = S.scan.result, id = 'R-' + (S.seq++);
      var rq = { id: id, source: 'photo', img: res.imgKey || null, ownImg: res.imgKey ? null : res.img, machine: 'Massey Ferguson 5713 SL', serial: res.serial, fitsSerial: true,
        part: res.part, partNo: res.partNo, price: res.price, confidence: res.confidence, safetyCritical: false, dealerStock: res.confidence >= 80 ? 2 : 1, agcoStock: 18,
        qty: 1, status: 'open', farmer: 'Hart Farms', created: Date.now(), inventory: { available: true, syncedAt: Date.now() } };
      if (rq.ownImg) rq.ownImgSession = true;
      S.requests.unshift(rq); S.selected = id; S.filter = 'all';
      feed('ERP', id + ': dealer and AGCO stock checked in one call (dealer ' + rq.dealerStock + ', AGCO ' + rq.agcoStock + ').');
      feed('AI', id + ' routed to ' + (evalReq(rq).route === 'reserve' ? 'dealer approval queue' : 'parts specialist review') + ' automatically.');
      alertFarmer('info', 'Request ' + id + ' sent', 'Hart Machinery Co. has your photo and serial. You’ll get an update here.');
      S.scan = { pick: null, serial: res.serial, result: null, own: null };
      S.tab = 'alerts';
      hint(id + ' is now in the dealer queue and selected on the right.');
      save(); renderAll();
    });
    var re = $('rescan'); if (re) re.addEventListener('click', function () { S.scan.result = null; phone(); });
  }

  /* ---------- Guided steps and system events ---------- */
  function faultEvent() {
    var id = 'R-' + (S.seq++);
    var rq = { id: id, source: 'fault', code: 'H0217', machine: 'Fendt 942 Vario', serial: 'FEN942-0815', fitsSerial: true, part: 'Hydraulic pump pressure sensor', partNo: 'SIM-942-PS', price: 118,
      confidence: 87, safetyCritical: false, dealerStock: 1, agcoStock: 24, qty: 1, status: 'open', farmer: 'Hart Farms', created: Date.now(), inventory: { available: true, syncedAt: Date.now() } };
    S.requests.unshift(rq); S.selected = id; S.filter = 'all';
    feed('Tractor', 'Fendt 942 Vario sent fault H0217 (low hydraulic pressure) through AGCO Connect.');
    feed('AI', 'Mapped H0217 to a hydraulic pump pressure sensor (87%). Request ' + id + ' drafted automatically.');
    feed('ERP', 'Stock checked: dealer 1, AGCO warehouse 24. Routed to dealer approval queue.');
    alertFarmer('alert', 'Your Fendt 942 reported a fault', 'Hart Machinery Co. was alerted and a likely part is in stock. Nothing is ordered until your dealer confirms it with you.');
    hint(id + ' appeared in the dealer queue before the farmer called. The farmer got an alert; no order was placed.');
    save(); renderAll();
  }
  function etaEvent() {
    var o = S.orders.filter(function (x) { return x.eta; })[0];
    if (!o) { hint('No open AGCO orders. Order a request from AGCO first (try R-1040).'); return; }
    var old = o.eta; o.eta = old - 3 * 86400000; o.at = Date.now(); S.unread.orders = true;
    feed('ERP', 'AGCO warehouse moved ' + o.id + ' ETA from ' + day(old) + ' to ' + day(o.eta) + '.');
    feed('AI', 'Sent farmer an automatic ETA update (no dealer action needed).');
    alertFarmer('ok', 'Good news: ' + o.part + ' arrives sooner', 'New estimated arrival ' + day(o.eta) + ' (was ' + day(old) + ').');
    hint('Automatic update sent to the farmer. This is one of the only steps with no human approval, because it commits no money.');
    save(); renderAll();
  }
  var HARD = ['R-1043', 'R-1044', 'R-1046', 'R-1045', 'R-1047', 'R-1039'], hardIdx = 0;
  function step(n) {
    document.querySelector('[data-step="' + n + '"]').classList.add('done');
    if (n === 1) faultEvent();
    if (n === 2) { S.tab = 'scan'; S.scan.result = null; save(); phone(); hint('Pick a sample photo, check the serial, then tap Identify part.'); $('phone').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    if (n === 3) {
      var ready = S.requests.filter(function (r) { return bucket(r) === 'ready'; })[0];
      if (ready) { S.selected = ready.id; S.filter = 'ready'; save(); renderAll(); hint(ready.id + ' passes every check. Click Reserve or Order to approve it.'); }
      else hint('No requests are ready right now. Try step 1 to create one.');
      $('detail').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (n === 4) {
      var id = HARD[hardIdx++ % HARD.length], r = find(id);
      S.selected = id; S.filter = 'all'; save(); renderAll();
      hint(r && r.status === 'open' ? id + ': ' + evalReq(r).label + '. Click step 4 again for the next hard case.' : id + ' was already decided. Reset the demo to try it again.');
      $('detail').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (n === 5) etaEvent();
  }

  function renderFeed() {
    $('feed').innerHTML = S.feed.length ? S.feed.map(function (f) {
      return '<li><span class="t">' + time(f.at) + '</span><span class="lane ' + f.lane + '">' + { Tractor: 'Tractor', Farmer: 'Farmer app', AI: 'AI assistant', Dealer: 'Dealer', ERP: 'AGCO ERP' }[f.lane] + '</span><span>' + esc(f.text) + '</span></li>';
    }).join('') : '<li class="muted" style="display:block">Events will appear here as you use the demo.</li>';
    $('audit').innerHTML = S.audit.map(function (a) { return '<tr><td>' + time(a.at) + '</td><td class="mono">' + a.req + '</td><td>' + esc(a.action) + '</td><td>' + esc(a.actor) + '</td></tr>'; }).join('');
  }
  function renderAll() { renderKpis(); renderQueue(); renderDetail(); phone(); renderFeed(); }

  /* ---------- Wiring ---------- */
  $('queue').addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (!b) return; S.selected = b.getAttribute('data-id'); save(); renderQueue(); renderDetail(); });
  $('detail').addEventListener('click', function (e) { var b = e.target.closest('[data-act]'); if (b && !b.disabled) act(b.getAttribute('data-act')); });
  document.querySelectorAll('[data-filter]').forEach(function (b) { b.addEventListener('click', function () { S.filter = b.getAttribute('data-filter'); save(); renderQueue(); }); });
  document.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { S.tab = b.getAttribute('data-tab'); save(); phone(); }); });
  $('ph-body').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) { S.tab = b.getAttribute('data-go'); save(); phone(); } });
  document.querySelectorAll('[data-step]').forEach(function (b) { b.addEventListener('click', function () { step(+b.getAttribute('data-step')); }); });
  $('reset-demo').addEventListener('click', function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    S = seed(); document.querySelectorAll('[data-step]').forEach(function (b) { b.classList.remove('done'); });
    feed('AI', 'Demo reset. 10 simulated requests loaded.'); save(); renderAll(); hint('Demo reset.');
  });
  setInterval(function () { $('ph-time').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }, 10000);
  $('ph-time').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  load();
  // Requests that used a photo from a previous visit cannot show it (photos are never stored).
  S.requests.forEach(function (r) { if (r.ownImgSession && !r.ownImg) r.ownImg = null; });
  if (!S.feed.length) feed('AI', '10 simulated requests loaded into the dealer queue.');
  renderAll();
  // Stock-age labels change over time; refresh the desk every 30 seconds.
  setInterval(function () { renderKpis(); renderQueue(); var a = document.activeElement; if (!a || a.id !== 'qty') renderDetail(); }, 30000);
})();
