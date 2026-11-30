/* Decision rules for the Connected AI Parts Assistant (simulated prototype).
   One source of truth: the dealer desk, the in-browser test page and the Node tests all call evaluate().
   The AI never commits money. A person clicks Reserve or Order; the system only offers
   those buttons when every check below passes. Anything else goes to a parts specialist. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Rules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var POLICY = {
    confidenceMin: 80,      // percent, inclusive. Provisional: to be re-set from labeled pilot data.
    staleMinutes: 15,       // inventory older than this must be re-checked before committing stock
    qtyMin: 1,
    qtyMax: 5
  };

  function validateQty(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (s === '') return { ok: false, msg: 'Enter a quantity.' };
    if (!/^-?\d+$/.test(s)) return { ok: false, msg: 'Quantity must be a whole number.' };
    var n = parseInt(s, 10);
    if (n < POLICY.qtyMin) return { ok: false, msg: 'Must be at least ' + POLICY.qtyMin + '.' };
    if (n > POLICY.qtyMax) return { ok: false, msg: 'Max ' + POLICY.qtyMax + ' per request.' };
    return { ok: true, value: n };
  }

  // req: {status, confidence (int %), safetyCritical, serial, fitsSerial (bool|null),
  //       dealerStock, agcoStock, inventory: {available: bool, syncedAt: ms}}
  function evaluate(req, rawQty, now) {
    now = now == null ? Date.now() : now;
    var out = {
      route: null, label: '', reasons: [],
      reserve: { allowed: false, reason: '' },
      order: { allowed: false, reason: '' },
      escalate: { allowed: false, reason: '' },
      recheck: { allowed: false },
      qty: validateQty(rawQty)
    };
    if (req.status && req.status !== 'open') {
      out.route = 'closed'; out.label = 'Locked';
      out.reserve.reason = out.order.reason = out.escalate.reason = 'Decision already made and logged.';
      return out;
    }
    out.escalate.allowed = true; // a person can always hand an open request to a specialist

    var specialist = [];
    if (!(req.confidence >= POLICY.confidenceMin))
      specialist.push('AI confidence ' + req.confidence + '% is below the ' + POLICY.confidenceMin + '% minimum.');
    if (req.safetyCritical)
      specialist.push('Safety-sensitive part (brakes, steering, hitch, hydraulics under load): a specialist confirms fit, whatever the confidence.');
    if (!req.serial)
      specialist.push('No serial number, so fitment cannot be checked.');
    else if (req.fitsSerial === false)
      specialist.push('Serial number conflict: the suggested part does not fit serial ' + req.serial + '.');

    var inv = req.inventory || { available: true, syncedAt: now };
    var stale = null;
    if (!inv.available) stale = 'Inventory system unavailable: stock unconfirmed. Request goes to the dealer callback queue.';
    else {
      var age = Math.floor((now - inv.syncedAt) / 60000);
      if (age > POLICY.staleMinutes) stale = 'Stock data is ' + age + ' min old (limit ' + POLICY.staleMinutes + '). Stock unconfirmed: re-check before committing.';
    }

    if (specialist.length) {
      out.route = 'specialist'; out.label = 'Needs specialist';
      out.reasons = specialist.concat(stale ? [stale] : []);
      out.reserve.reason = out.order.reason = specialist[0];
      return out;
    }
    if (stale) {
      out.route = 'verify-stock'; out.label = 'Stock unconfirmed';
      out.reasons = [stale];
      out.reserve.reason = out.order.reason = stale;
      out.recheck.allowed = true; // re-sync, or send to the dealer callback queue
      return out;
    }
    if (!out.qty.ok) {
      out.route = 'invalid'; out.label = 'Fix quantity';
      out.reasons = [out.qty.msg];
      out.reserve.reason = out.order.reason = out.qty.msg;
      return out;
    }
    var q = out.qty.value;
    if (q <= req.dealerStock) {
      out.route = 'reserve'; out.label = 'Ready to reserve';
      out.reserve.allowed = true;
      out.order.reason = 'Dealer has stock; reserve locally instead.';
    } else if (q <= req.agcoStock) {
      out.route = 'order'; out.label = 'Order from AGCO';
      out.order.allowed = true;
      out.reserve.reason = 'Not enough dealer stock (' + req.dealerStock + ' on hand).';
    } else {
      out.route = 'specialist'; out.label = 'Needs specialist';
      out.reserve.reason = out.order.reason = 'Not enough stock at the dealer or AGCO. A specialist sets up a backorder.';
      out.reasons = [out.reserve.reason];
    }
    return out;
  }

  // Applies a decision and returns the new request state. Throws if the rules do not allow it.
  function decide(req, action, rawQty, actor, now) {
    now = now == null ? Date.now() : now;
    var ev = evaluate(req, rawQty, now);
    if (!ev[action] || !ev[action].allowed) throw new Error(ev[action] ? (ev[action].reason || 'Not allowed') : 'Unknown action');
    var r = JSON.parse(JSON.stringify(req));
    var q = ev.qty.ok ? ev.qty.value : 0;
    if (action === 'reserve') { r.dealerStock -= q; r.status = 'reserved'; }
    if (action === 'order') { r.agcoStock -= q; r.status = 'ordered'; }
    if (action === 'escalate') r.status = 'escalated';
    r.decision = { action: action, qty: q, actor: actor || 'Dealer parts counter', at: now };
    return r;
  }

  return { POLICY: POLICY, validateQty: validateQty, evaluate: evaluate, decide: decide };
});
