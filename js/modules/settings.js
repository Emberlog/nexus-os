/* js/modules/settings.js */
(function () {
  'use strict';

  function render(container) {
    var cfg = Settings.getAll();
    var storageMode = DB.isFallback() ? 'LocalStorage Fallback' : 'IndexedDB (nexus-os v2)';

    container.innerHTML = '<div class="stack">'
      + '<div class="page-head"><div><h2>Settings</h2><p class="page-sub">Preferences are saved locally in your browser.</p></div></div>'

      + '<section class="card">'
      + '<div class="card-head"><h3 class="card-title">Interface &amp; Formatting</h3></div>'
      + '<div class="setting-row">'
      + '<div><div style="font-weight:500">Sidebar Collapsed by Default</div><div class="muted" style="font-size:12px">Start with the compact icon-only sidebar on desktop.</div></div>'
      + '<div class="setting-control"><input type="checkbox" id="set-sidebar"' + (cfg.sidebarCollapsed ? ' checked' : '') + '></div>'
      + '</div>'

      + '<div class="setting-row">'
      + '<div><div style="font-weight:500">Date Format</div><div class="muted" style="font-size:12px">Controls how dates appear across modules.</div></div>'
      + '<div class="setting-control"><select class="select" id="set-date">'
      + '<option value="short"' + (cfg.dateFormat === 'short' ? ' selected' : '') + '>Short</option>'
      + '<option value="medium"' + (cfg.dateFormat === 'medium' ? ' selected' : '') + '>Medium</option>'
      + '<option value="long"' + (cfg.dateFormat === 'long' ? ' selected' : '') + '>Long</option>'
      + '</select></div>'
      + '</div>'

      + '<div class="setting-row">'
      + '<div><div style="font-weight:500">Time Format</div><div class="muted" style="font-size:12px">Choose 12-hour or 24-hour clock display.</div></div>'
      + '<div class="setting-control"><select class="select" id="set-time">'
      + '<option value="24h"' + (cfg.timeFormat === '24h' ? ' selected' : '') + '>24-hour</option>'
      + '<option value="12h"' + (cfg.timeFormat === '12h' ? ' selected' : '') + '>12-hour</option>'
      + '</select></div>'
      + '</div>'

      + '<div class="setting-row">'
      + '<div><div style="font-weight:500">First Day of Week</div><div class="muted" style="font-size:12px">Calendar grid starting weekday.</div></div>'
      + '<div class="setting-control"><select class="select" id="set-week">'
      + '<option value="0"' + (Number(cfg.firstDayOfWeek) === 0 ? ' selected' : '') + '>Sunday</option>'
      + '<option value="1"' + (Number(cfg.firstDayOfWeek) === 1 ? ' selected' : '') + '>Monday</option>'
      + '</select></div>'
      + '</div>'
      + '</section>'

      + '<section class="card">'
      + '<div class="card-head"><h3 class="card-title">Storage &amp; Data Safety</h3></div>'
      + '<div class="stack" style="gap:10px">'
      + '<div class="row-between"><span class="muted">Active Storage Engine</span><strong>' + Utils.escapeHtml(storageMode) + '</strong></div>'
      + '<div class="notice-banner warn"><span>Browser storage is local to this device and profile, and can be cleared by browser cleanup or private browsing. Export regular JSON backups.</span>'
      + '<a class="btn btn-sm" href="#/backup">Open Data &amp; Backups</a></div>'
      + '</div>'
      + '</section>'

      + '<section class="card">'
      + '<div class="card-head"><h3 class="card-title">About NEXUS OS</h3></div>'
      + '<p class="muted" style="font-size:13px">NEXUS OS v1.0.0 — "One Dashboard. Your Entire Life." A 100% offline, local-first personal productivity and life management operating system built with pure HTML5, CSS3, and Vanilla JavaScript.</p>'
      + '</section>'
      + '</div>';

    document.getElementById('set-sidebar').addEventListener('change', function (e) {
      Settings.set('sidebarCollapsed', e.target.checked);
      Sidebar.applyCollapsed(e.target.checked);
      Notifications.success('Sidebar preference saved');
    });
    document.getElementById('set-date').addEventListener('change', function (e) {
      Settings.set('dateFormat', e.target.value);
      Notifications.success('Date format updated');
    });
    document.getElementById('set-time').addEventListener('change', function (e) {
      Settings.set('timeFormat', e.target.value);
      Notifications.success('Time format updated');
    });
    document.getElementById('set-week').addEventListener('change', function (e) {
      Settings.set('firstDayOfWeek', Number(e.target.value));
      Notifications.success('Calendar start day updated');
    });
  }

  Router.register('settings', { title: 'Settings', icon: 'settings', render: render });
})();
