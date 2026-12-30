(function () {
  Router.register('settings', { title: 'Settings', render: renderSettings });

  async function renderSettings(root) {
    const s = Settings.all();
    root.innerHTML =
      '<div class="page-header"><div><h2>Settings</h2><p>Customize your NEXUS OS experience.</p></div></div>' +

      '<div class="card" style="margin-bottom:var(--space-4);">' +
        '<div class="card-head"><h3>Appearance</h3></div>' +
        row('Sidebar collapsed by default', 'Collapse sidebar on desktop', toggle('sidebarCollapsed', s.sidebarCollapsed)) +
        row('Date format', 'How dates are displayed', '<select class="select" id="set-date" style="width:auto;"><option value="short"' + (s.dateFormat === 'short' ? ' selected' : '') + '>Short</option><option value="medium"' + (s.dateFormat === 'medium' ? ' selected' : '') + '>Medium</option><option value="long"' + (s.dateFormat === 'long' ? ' selected' : '') + '>Long</option></select>') +
        row('Time format', '12 or 24 hour', '<select class="select" id="set-time" style="width:auto;"><option value="12h"' + (s.timeFormat === '12h' ? ' selected' : '') + '>12-hour</option><option value="24h"' + (s.timeFormat === '24h' ? ' selected' : '') + '>24-hour</option></select>') +
      '</div>' +

      '<div class="card" style="margin-bottom:var(--space-4);">' +
        '<div class="card-head"><h3>About</h3></div>' +
        '<div class="muted" style="font-size:13px;line-height:1.7;">' +
          '<strong>NEXUS OS</strong> — One Dashboard. Your Entire Life.<br>' +
          'Local-first personal productivity dashboard. All data stays on your device in IndexedDB / LocalStorage. No servers, no tracking, no telemetry.<br><br>' +
          'Version 1.0 · Open source · MIT License' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h3>Storage Info</h3></div>' +
        '<div class="muted" style="font-size:13px;">' +
          'Storage mode: <strong>' + (DB.isFallback() ? 'LocalStorage fallback' : 'IndexedDB') + '</strong><br><br>' +
          'Browser-based storage has limits: clearing browser data may delete your info. Use <a href="#/backup" style="color:var(--accent);">Data &amp; Backups</a> to export JSON backups regularly.' +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        Settings.set(cb.dataset.toggle, cb.checked);
        if (cb.dataset.toggle === 'sidebarCollapsed') {
          const sb = document.getElementById('sidebar');
          if (window.innerWidth > 768) sb.classList.toggle('collapsed', cb.checked);
        }
        Notifications.success('Settings saved');
      });
    });
    root.querySelector('#set-date').addEventListener('change', (e) => { Settings.set('dateFormat', e.target.value); Notifications.success('Saved'); });
    root.querySelector('#set-time').addEventListener('change', (e) => { Settings.set('timeFormat', e.target.value); Notifications.success('Saved'); });
  }

  function row(label, desc, control) {
    return '<div class="settings-row"><div><div class="settings-label">' + Utils.escapeHtml(label) + '</div><div class="settings-desc">' + Utils.escapeHtml(desc) + '</div></div><div class="settings-actions">' + control + '</div></div>';
  }

  function toggle(key, checked) {
    return '<label class="switch"><input type="checkbox" data-toggle="' + key + '"' + (checked ? ' checked' : '') + '><span class="switch-track"></span></label>';
  }
})();
