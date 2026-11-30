(function () {
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
  Chart.defaults.color = '#5a5f73';
  var NAVY = '#1a2260', VIOLET = '#5714d9', FIELD = '#2d6a3e', WHEAT = '#b7791f', GRID = '#ebe8e0';
  var B = function (v) { return '$' + (v / 1e9).toFixed(1) + 'B'; };
  var scale = function (fmt) { return { grid: { color: GRID }, ticks: { callback: fmt } }; };

  // Static 10-K disaggregation figures (USD millions), quoted in the parts dashboard.
  var PARTS = { years: ['2023', '2024', '2025'], total: [14412.4, 11661.9, 10082.0], parts: [1816.0, 1827.8, 1873.3] };
  var REGION = [['Europe/Middle East', 1227.6, 6736.7], ['North America', 381.1, 1665.5], ['South America', 157.1, 1115.6], ['Asia/Pacific/Africa', 107.5, 564.2]];

  new Chart(document.getElementById('chart-parts'), {
    data: { labels: PARTS.years, datasets: [
      { type: 'bar', label: 'Total net sales ($M)', data: PARTS.total, backgroundColor: '#c9cce0', yAxisID: 'y', order: 2 },
      { type: 'bar', label: 'Parts ($M)', data: PARTS.parts, backgroundColor: VIOLET, yAxisID: 'y', order: 1 },
      { type: 'line', label: 'Parts share (%)', data: PARTS.parts.map(function (p, i) { return +(p / PARTS.total[i] * 100).toFixed(1); }), borderColor: FIELD, backgroundColor: FIELD, yAxisID: 'y2', tension: .3, order: 0 }
    ] },
    options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } },
      scales: { y: scale(function (v) { return '$' + (v / 1000) + 'B'; }), y2: { position: 'right', min: 0, max: 25, grid: { display: false }, ticks: { callback: function (v) { return v + '%'; } } } } }
  });
  new Chart(document.getElementById('chart-region'), {
    type: 'bar',
    data: { labels: REGION.map(function (r) { return r[0]; }), datasets: [{ label: 'Parts sales ($M)', data: REGION.map(function (r) { return r[1]; }),
      backgroundColor: REGION.map(function (r) { return r[0] === 'North America' ? VIOLET : '#c9cce0'; }) }] },
    options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return '$' + c.raw.toLocaleString() + 'M'; } } } },
      scales: { x: scale(function (v) { return '$' + v + 'M'; }), y: { grid: { display: false } } } }
  });
  new Chart(document.getElementById('chart-share'), {
    type: 'bar',
    data: { labels: REGION.map(function (r) { return r[0].replace('/Middle East', '/ME').replace('/Pacific/Africa', '/Pac/Afr'); }),
      datasets: [{ label: 'Parts share of segment sales', data: REGION.map(function (r) { return +(r[1] / r[2] * 100).toFixed(1); }),
        backgroundColor: REGION.map(function (r) { return r[0] === 'North America' ? FIELD : '#c9cce0'; }) }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return c.raw + '%'; } } } },
      scales: { y: { min: 0, max: 25, grid: { color: GRID }, ticks: { callback: function (v) { return v + '%'; } } }, x: { grid: { display: false } } } }
  });

  Live.sec().then(function (d) {
    var ns = d.annual.netSales, ni = d.annual.netIncome;
    var niBy = {}; ni.forEach(function (x) { niBy[x.year] = x.value; });
    new Chart(document.getElementById('chart-annual'), {
      data: { labels: ns.map(function (x) { return x.year; }), datasets: [
        { type: 'bar', label: 'Net sales', data: ns.map(function (x) { return x.value; }), backgroundColor: NAVY, yAxisID: 'y', order: 1 },
        { type: 'line', label: 'Net income', data: ns.map(function (x) { return niBy[x.year]; }), borderColor: WHEAT, backgroundColor: WHEAT, yAxisID: 'y2', tension: .3, order: 0 }
      ] },
      options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: function (c) { return c.dataset.label + ': ' + Live.money(c.raw); } } } },
        scales: { y: scale(B), y2: { position: 'right', grid: { display: false }, ticks: { callback: function (v) { return Live.money(v, 1); } } } } }
    });
    var q = d.quarterlyNetSales;
    new Chart(document.getElementById('chart-quarterly'), {
      type: 'bar',
      data: { labels: q.map(function (x) { return x.period.slice(0, 4) + ' ' + x.period.slice(4); }), datasets: [{ label: 'Net sales', data: q.map(function (x) { return x.value; }),
        backgroundColor: q.map(function (x) { return /derived/.test(x.form) ? '#9aa0c8' : NAVY; }) }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return Live.money(c.raw) + (/derived/.test(q[c.dataIndex].form) ? ' (derived)' : ''); } } } },
        scales: { y: scale(B), x: { grid: { display: false } } } }
    });
  }).catch(function () {
    ['chart-annual', 'chart-quarterly'].forEach(function (id) {
      document.getElementById(id).parentNode.innerHTML = '<p class="muted">Live SEC data could not load right now.</p>';
    });
  });
})();
