/* js/utils.js */
(function () {
  'use strict';

  function uid(prefix) {
    var p = prefix || 'id';
    return p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toDateStr(d) {
    var dt = d instanceof Date ? d : new Date(d);
    if (isNaN(dt.getTime())) return '';
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  }

  function todayStr() {
    return toDateStr(new Date());
  }

  function addDays(dateStr, days) {
    var parts = (dateStr || todayStr()).split('-').map(Number);
    var dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
    dt.setDate(dt.getDate() + days);
    return toDateStr(dt);
  }

  function formatDate(val) {
    if (!val) return '';
    var dt = typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)
      ? new Date(val + 'T00:00:00')
      : new Date(val);
    if (isNaN(dt.getTime())) return String(val);
    var fmt = (window.Settings && window.Settings.get('dateFormat')) || 'medium';
    var opts = fmt === 'short'
      ? { year: '2-digit', month: 'numeric', day: 'numeric' }
      : fmt === 'long'
        ? { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' }
        : { year: 'numeric', month: 'short', day: 'numeric' };
    return dt.toLocaleDateString(undefined, opts);
  }

  function formatTime(val, includeSeconds) {
    var dt = val instanceof Date ? val : new Date(val);
    if (isNaN(dt.getTime())) return '';
    var tf = (window.Settings && window.Settings.get('timeFormat')) || '24h';
    var opts = { hour: '2-digit', minute: '2-digit', hour12: tf === '12h' };
    if (includeSeconds) opts.second = '2-digit';
    return dt.toLocaleTimeString(undefined, opts);
  }

  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + escapeHtml(name) + '"></use></svg>';
  }

  function debounce(fn, wait) {
    var t;
    return function () {
      var ctx = this;
      var args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait || 200);
    };
  }

  function formatDuration(mins) {
    var total = Math.max(0, Math.round(Number(mins) || 0));
    var h = Math.floor(total / 60);
    var m = total % 60;
    return h > 0 ? (h + 'h ' + m + 'm') : (m + 'm');
  }

  function renderBarChart(items, opts) {
    opts = opts || {};
    var width = opts.width || 560;
    var height = opts.height || 180;
    var unit = opts.unit || '';
    if (!items || !items.length) return '';
    var max = Math.max.apply(null, items.map(function (d) { return d.value; }).concat([1]));
    var padL = 12, padR = 12, padT = 22, padB = 28;
    var plotW = width - padL - padR;
    var plotH = height - padT - padB;
    var gap = Math.max(4, Math.min(12, Math.floor(plotW / items.length * 0.22)));
    var barW = Math.max(8, (plotW - gap * (items.length - 1)) / items.length);

    var bars = items.map(function (item, idx) {
      var h = Math.max(item.value > 0 ? 3 : 0, Math.round((item.value / max) * plotH));
      var x = padL + idx * (barW + gap);
      var y = padT + (plotH - h);
      var label = escapeHtml(item.label);
      var valText = item.value > 0 ? escapeHtml(String(item.value) + unit) : '';
      return '<g>'
        + '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h + '" rx="4" fill="' + (item.color || '#F5F5F5') + '" fill-opacity="' + (item.value > 0 ? '0.88' : '0.15') + '">'
        + '<title>' + label + ': ' + escapeHtml(String(item.value)) + escapeHtml(unit) + '</title></rect>'
        + (valText ? '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" font-size="10" fill="#888888">' + valText + '</text>' : '')
        + '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (height - 8) + '" text-anchor="middle" font-size="10" fill="#888888">' + label + '</text>'
        + '</g>';
    }).join('');

    return '<div class="chart-wrap"><svg class="chart-svg" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + escapeHtml(opts.ariaLabel || 'Bar chart') + '">'
      + '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (width - padR) + '" y2="' + (padT + plotH) + '" stroke="#292929" stroke-width="1"/>'
      + bars + '</svg></div>';
  }

  window.Utils = {
    uid: uid,
    escapeHtml: escapeHtml,
    toDateStr: toDateStr,
    todayStr: todayStr,
    addDays: addDays,
    formatDate: formatDate,
    formatTime: formatTime,
    formatDuration: formatDuration,
    icon: icon,
    debounce: debounce,
    renderBarChart: renderBarChart
  };
})();
