/* ============ LocalStorage settings wrapper ============ */
const Settings = (function () {
  const KEY = 'nexus-os:settings';
  const defaults = {
    sidebarCollapsed: false,
    dateFormat: 'medium',
    timeFormat: '24h',
    firstDayOfWeek: 1,
    theme: 'monochrome'
  };

  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(KEY);
      cache = raw ? Object.assign({}, defaults, JSON.parse(raw)) : Object.assign({}, defaults);
    } catch (e) {
      cache = Object.assign({}, defaults);
    }
    return cache;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
    } catch (e) {
      console.warn('Could not save settings', e);
    }
  }

  function get(key) {
    return load()[key];
  }

  function set(key, value) {
    load()[key] = value;
    save();
    return value;
  }

  return { get, set, all: load, defaults };
})();
