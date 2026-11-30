/* Shared page behavior: menu, live SEC data, live weather. No cookies, no analytics. */
(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.querySelector('nav.main');
  if (btn && nav) btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

var Live = (function () {
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(v, d) {
    var a = Math.abs(v), s = v < 0 ? '−' : '';
    if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(d == null ? 2 : d) + 'B';
    if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(d == null ? 1 : d) + 'M';
    if (a >= 1e3) return s + '$' + (a / 1e3).toFixed(d == null ? 1 : d) + 'K';
    return s + '$' + Math.round(a);
  }
  function fmtDate(iso) {
    var d = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
  var FORM_LABEL = { '10-K': 'Annual report', '10-Q': 'Quarterly report', '8-K': 'Current report', 'DEF 14A': 'Proxy statement', 'ARS': 'Annual report to holders' };
  var ITEM_LABEL = { '1.01': 'material agreement', '1.05': 'cybersecurity incident', '2.02': 'results', '2.03': 'debt obligation', '5.02': 'officer/director change', '5.07': 'shareholder vote', '7.01': 'Reg FD', '8.01': 'other event', '9.01': 'exhibits' };

  var secPromise;
  function sec() {
    if (!secPromise) secPromise = fetch('data/sec.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
    });
    return secPromise;
  }

  // Fills elements marked data-sec="..." on any page.
  function fillSec() {
    var els = document.querySelectorAll('[data-sec]');
    if (!els.length) return;
    sec().then(function (d) {
      var ns = d.annual.netSales, last = ns[ns.length - 1], prev = ns[ns.length - 2];
      var ni = d.annual.netIncome[d.annual.netIncome.length - 1];
      var gp = d.annual.grossProfit[d.annual.grossProfit.length - 1];
      var q = d.quarterlyNetSales[d.quarterlyNetSales.length - 1];
      var qPrev = d.quarterlyNetSales.filter(function (x) { return x.period === (parseInt(q.period) - 1) + q.period.slice(4); })[0];
      var map = {
        'fy-sales': money(last.value), 'fy-year': 'FY' + last.year,
        'fy-change': ((last.value / prev.value - 1) * 100).toFixed(1) + '% vs FY' + prev.year,
        'fy-ni': money(ni.value), 'fy-gm': (gp.value / last.value * 100).toFixed(1) + '%',
        'q-sales': money(q.value), 'q-period': q.period.slice(0, 4) + ' ' + q.period.slice(4),
        'q-yoy': qPrev ? ((q.value / qPrev.value - 1) * 100).toFixed(1) + '% vs ' + qPrev.period.slice(0, 4) + ' ' + qPrev.period.slice(4) : '',
        'fetched': fmtDate(d.fetchedAt), 'latest-filing': d.filings[0] ? d.filings[0].form + ' · ' + fmtDate(d.filings[0].filed) : ''
      };
      els.forEach(function (el) { var k = el.getAttribute('data-sec'); if (k in map) el.textContent = map[k]; });
      var feed = document.getElementById('filings-feed');
      if (feed) {
        feed.innerHTML = d.filings.slice(0, 6).map(function (f) {
          var items = f.items ? f.items.split(',').map(function (i) { return ITEM_LABEL[i] || i; }).filter(function (x) { return x !== 'exhibits'; }).join(', ') : '';
          return '<li><span class="form">' + esc(f.form) + '</span><span><a href="' + esc(f.url) + '" target="_blank" rel="noopener">' +
            esc((FORM_LABEL[f.form] || f.form) + (items ? ': ' + items : '')) + '</a><br><span class="muted small">Filed ' + fmtDate(f.filed) + '</span></span></li>';
        }).join('');
      }
    }).catch(function (e) {
      els.forEach(function (el) { if (el.textContent.trim() === '…') el.textContent = 'unavailable'; });
      var feed = document.getElementById('filings-feed');
      if (feed) feed.innerHTML = '<li class="muted">Could not load SEC data.</li>';
    });
  }

  // Live weather from Open-Meteo (free, no key, CORS enabled). Fixed coordinates; never the visitor's location.
  var SITES = {
    hesston: { name: 'Hesston, Kansas', note: 'home of AGCO’s Hesston manufacturing site', lat: 38.138, lon: -97.431 },
    jackson: { name: 'Jackson, Minnesota', note: 'AGCO manufacturing site', lat: 43.621, lon: -94.988 }
  };
  var WMO = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm' };
  function weather(siteKey) {
    var s = SITES[siteKey || 'hesston'];
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + s.lat + '&longitude=' + s.lon +
      '&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m' +
      '&daily=precipitation_sum,precipitation_probability_max,temperature_2m_max,temperature_2m_min' +
      '&hourly=soil_moisture_0_to_1cm&forecast_days=3&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto';
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (w) {
      var c = w.current, d = w.daily;
      var rain3 = d.precipitation_sum.reduce(function (a, b) { return a + (b || 0); }, 0);
      var maxProb = Math.max.apply(null, d.precipitation_probability_max.map(function (x) { return x || 0; }));
      // Simple field-work rule for the demo: dry next 3 days and wind under 20 mph = "window open".
      var windowOpen = rain3 < 0.25 && maxProb < 50 && c.wind_speed_10m < 20;
      return { site: s, tempF: Math.round(c.temperature_2m), humidity: c.relative_humidity_2m, wind: Math.round(c.wind_speed_10m),
        precipNow: c.precipitation, sky: WMO[c.weather_code] || 'Code ' + c.weather_code, rain3: rain3, maxProb: maxProb,
        hi: Math.round(d.temperature_2m_max[0]), lo: Math.round(d.temperature_2m_min[0]), windowOpen: windowOpen, time: c.time, tz: w.timezone_abbreviation };
    });
  }
  function fillWeather() {
    var box = document.querySelector('[data-weather]');
    if (!box) return;
    weather(box.getAttribute('data-weather')).then(function (w) {
      box.innerHTML = '<div class="kpi"><div class="label">' + w.site.name + ' <span class="badge live">LIVE</span></div>' +
        '<div class="num">' + w.tempF + '°F</div><div class="sub">' + w.sky + ', wind ' + w.wind + ' mph · 3-day rain ' + w.rain3.toFixed(2) + ' in</div>' +
        '<div class="sub">Field-work window: <strong style="color:' + (w.windowOpen ? 'var(--field)' : 'var(--wheat)') + '">' + (w.windowOpen ? 'open' : 'limited') + '</strong> · Open-Meteo, ' + w.time.replace('T', ' ') + ' ' + w.tz + '</div></div>';
    }).catch(function () {
      box.innerHTML = '<div class="kpi"><div class="label">Field weather</div><div class="sub">Live weather could not load. The rest of the page still works.</div></div>';
    });
  }

  document.addEventListener('DOMContentLoaded', function () { fillSec(); fillWeather(); });
  return { esc: esc, sec: sec, weather: weather, money: money, fmtDate: fmtDate };
})();
