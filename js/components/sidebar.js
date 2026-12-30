/* js/components/sidebar.js */
(function () {
  'use strict';

  function applyCollapsed(collapsed) {
    var app = document.getElementById('app');
    if (!app) return;
    app.classList.toggle('sidebar-collapsed', Boolean(collapsed));
  }

  function openMobile() {
    var sb = document.getElementById('sidebar');
    var bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.add('mobile-open');
    if (bd) bd.classList.add('open');
  }

  function closeMobile() {
    var sb = document.getElementById('sidebar');
    var bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.remove('mobile-open');
    if (bd) bd.classList.remove('open');
  }

  function setActive(route) {
    document.querySelectorAll('#sidebar-nav .nav-item').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-route') === route);
    });
  }

  function init() {
    applyCollapsed(Settings.get('sidebarCollapsed'));

    var collapseBtn = document.getElementById('sidebar-collapse-btn');
    if (collapseBtn) {
      collapseBtn.addEventListener('click', function () {
        var next = !Settings.get('sidebarCollapsed');
        Settings.set('sidebarCollapsed', next);
        applyCollapsed(next);
      });
    }

    var menuBtn = document.getElementById('mobile-menu-btn');
    var closeBtn = document.getElementById('sidebar-close');
    var backdrop = document.getElementById('sidebar-backdrop');
    if (menuBtn) menuBtn.addEventListener('click', openMobile);
    if (closeBtn) closeBtn.addEventListener('click', closeMobile);
    if (backdrop) backdrop.addEventListener('click', closeMobile);
  }

  window.Sidebar = {
    init: init,
    setActive: setActive,
    applyCollapsed: applyCollapsed,
    openMobile: openMobile,
    closeMobile: closeMobile
  };
})();
