/* js/components/notifications.js */
(function () {
  'use strict';

  var history = [];

  function show(message, type) {
    var kind = type || 'info';
    history.unshift({ message: String(message), type: kind, time: new Date().toISOString() });
    if (history.length > 25) history.pop();

    var container = document.getElementById('toast-container');
    if (!container) return;

    var el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.setAttribute('role', 'status');
    el.textContent = String(message);
    container.appendChild(el);

    setTimeout(function () {
      el.classList.add('fade-out');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 280);
    }, 3200);
  }

  window.Notifications = {
    show: show,
    success: function (m) { show(m, 'success'); },
    error: function (m) { show(m, 'error'); },
    info: function (m) { show(m, 'info'); },
    getHistory: function () { return history.slice(); }
  };
})();
