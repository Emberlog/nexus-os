/* js/app.js */
(function () {
  'use strict';

  function openQuickCaptureModal() {
    Modal.open({
      title: 'Quick Capture',
      body: '<div class="field"><label for="qc-modal-text">Note</label><textarea class="textarea" id="qc-modal-text" placeholder="Write a quick note..."></textarea></div>',
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: 'Save Note',
          variant: 'primary',
          onClick: function (el, close) {
            var text = el.querySelector('#qc-modal-text').value.trim();
            if (!text) { Notifications.error('Note cannot be empty'); return; }
            DB.put('notes', { id: Utils.uid('note'), text: text, createdAt: new Date().toISOString() })
              .then(function () {
                close();
                Notifications.success('Note captured');
                if (Router.current() === 'dashboard' || Router.current() === 'capture') Router.render();
              })
              .catch(function (err) { Notifications.error(err.message); });
          }
        }
      ]
    });
  }

  function openNotificationsModal() {
    var list = Notifications.getHistory();
    var body = list.length
      ? '<div class="stack" style="gap:8px">' + list.map(function (n) {
          return '<div class="list-item">'
            + '<span>' + Utils.escapeHtml(n.message) + '</span>'
            + '<span class="text-muted" style="font-size:11px;flex-shrink:0">' + Utils.escapeHtml(Utils.formatTime(n.time)) + '</span>'
            + '</div>';
        }).join('') + '</div>'
      : '<div class="empty-state">' + Utils.icon('bell') + '<h3>No recent activity</h3><p>System notices and confirmations will appear here.</p></div>';

    Modal.open({
      title: 'Recent Notifications',
      body: body,
      actions: [{ label: 'Close', variant: 'ghost', onClick: Modal.close }]
    });
  }

  function bindGlobalHandlers() {
    window.addEventListener('error', function (e) {
      console.error('Global error:', e.error || e.message);
      if (window.Notifications) Notifications.error('Error: ' + (e.message || 'Unexpected error'));
    });

    window.addEventListener('unhandledrejection', function (e) {
      console.error('Unhandled rejection:', e.reason);
      var msg = e.reason && e.reason.message ? e.reason.message : String(e.reason || 'Async operation failed');
      if (window.Notifications) Notifications.error(msg);
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.Palette) Palette.toggle();
      }
    });

    var searchBtn = document.getElementById('search-trigger');
    if (searchBtn) searchBtn.addEventListener('click', function () { Palette.open(); });

    var captureBtn = document.getElementById('quick-capture-btn');
    if (captureBtn) captureBtn.addEventListener('click', openQuickCaptureModal);

    var notifBtn = document.getElementById('notifications-btn');
    if (notifBtn) notifBtn.addEventListener('click', openNotificationsModal);

    var profileBtn = document.getElementById('profile-btn');
    if (profileBtn) profileBtn.addEventListener('click', function () { Router.navigate('settings'); });
  }

  function bootstrap() {
    Sidebar.init();
    bindGlobalHandlers();
    DB.open().then(function () {
      if (DB.isFallback()) {
        Notifications.info('IndexedDB unavailable — using LocalStorage fallback mode.');
      }
      Router.start();
    }).catch(function (err) {
      console.error('Bootstrap failed:', err);
      Notifications.error('Database initialization warning: ' + err.message);
      Router.start();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
