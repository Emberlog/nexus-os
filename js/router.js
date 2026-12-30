/* ============ Hash Router ============ */
const Router = (function () {
  const routes = {};
  const listeners = [];
  let current = null;

  function register(name, config) {
    routes[name] = config;
  }

  function navigate(name) {
    const hash = '#/' + name;
    if (window.location.hash === hash) {
      resolve();
    } else {
      window.location.hash = hash;
    }
  }

  function parseHash() {
    const raw = window.location.hash.replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);
    return { name: parts[0] || 'dashboard', params: parts.slice(1) };
  }

  function resolve() {
    const { name, params } = parseHash();
    const config = routes[name] || routes['dashboard'];
    if (!config) return;

    current = name;
    const content = document.getElementById('content');
    const titleEl = document.getElementById('page-title');

    content.innerHTML = '';
    if (titleEl) titleEl.textContent = config.title || name;

    try {
      config.render(content, params);
    } catch (e) {
      console.error('Route render failed:', e);
      content.innerHTML =
        '<div class="empty-state"><div class="empty-icon">' +
        Utils.icon('x') + '</div><h2>Something went wrong</h2>' +
        '<p>' + Utils.escapeHtml(e.message) + '</p></div>';
    }

    listeners.forEach((fn) => {
      try { fn(name); } catch (e) { console.warn(e); }
    });
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  function init() {
    window.addEventListener('hashchange', resolve);
    if (!window.location.hash) {
      window.location.hash = '#/dashboard';
    } else {
      resolve();
    }
  }

  return { register, navigate, onChange, init, getCurrent: () => current };
})();
