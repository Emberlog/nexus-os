/* js/router.js */
(function () {
  'use strict';

  var routes = {};
  var currentCleanup = null;
  var currentRoute = null;

  function parseHash() {
    var raw = (window.location.hash || '#/dashboard').replace(/^#\/?/, '').split('?')[0].trim();
    return raw || 'dashboard';
  }

  function register(name, config) {
    routes[name] = config;
  }

  function navigate(name) {
    var target = '#/' + name;
    if (window.location.hash === target) {
      render();
    } else {
      window.location.hash = target;
    }
  }

  function render() {
    var name = parseHash();
    var route = routes[name] || routes.dashboard;
    if (!route) return;
    if (!routes[name]) name = 'dashboard';

    if (typeof currentCleanup === 'function') {
      try { currentCleanup(); } catch (e) { console.error('Route cleanup error:', e); }
      currentCleanup = null;
    }
    currentRoute = name;

    var titleEl = document.getElementById('page-title');
    if (titleEl) titleEl.textContent = route.title || 'NEXUS OS';
    document.title = (route.title ? route.title + ' — ' : '') + 'NEXUS OS';

    if (window.Sidebar && window.Sidebar.setActive) {
      window.Sidebar.setActive(name);
      window.Sidebar.closeMobile();
    }

    var container = document.getElementById('content');
    if (!container) return;
    container.innerHTML = '<div class="empty-state"><p>Loading...</p></div>';

    Promise.resolve()
      .then(function () { return route.render(container); })
      .then(function (cleanup) {
        if (currentRoute === name && typeof cleanup === 'function') {
          currentCleanup = cleanup;
        }
      })
      .catch(function (err) {
        console.error('Module render failed (' + name + '):', err);
        container.innerHTML = '<div class="error-box">'
          + '<strong>Failed to render ' + Utils.escapeHtml(route.title || name) + '</strong>'
          + '<p>' + Utils.escapeHtml(err && err.message ? err.message : String(err)) + '</p>'
          + '<div><button class="btn btn-sm" id="retry-route-btn">Retry</button></div>'
          + '</div>';
        var btn = document.getElementById('retry-route-btn');
        if (btn) btn.addEventListener('click', render);
        if (window.Notifications) {
          window.Notifications.show('Render error: ' + (err && err.message ? err.message : 'Unknown error'), 'error');
        }
      });
  }

  function start() {
    window.addEventListener('hashchange', render);
    if (!window.location.hash) {
      window.location.hash = '#/dashboard';
    } else {
      render();
    }
  }

  window.Router = {
    register: register,
    navigate: navigate,
    render: render,
    start: start,
    current: function () { return currentRoute; },
    list: function () { return Object.keys(routes).map(function (k) { return { name: k, title: routes[k].title, icon: routes[k].icon }; }); }
  };
})();
