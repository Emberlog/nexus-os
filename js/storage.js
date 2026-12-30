/* js/storage.js */
(function () {
  'use strict';

  var KEY = 'nexus-os:settings';
  var DEFAULTS = {
    sidebarCollapsed: false,
    dateFormat: 'medium',
    timeFormat: '24h',
    firstDayOfWeek: 0,
    theme: 'dark-glass',
    aiEnabled: false,
    aiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    aiApiKey: '',
    aiModel: 'gemini-2.5-flash',
    aiTokenLimit: 100000,
    aiUsage: { prompt: 0, completion: 0, total: 0 },
    aiLimitNotified: false
  };

  var memoryCache = null;

  function loadAll() {
    var base = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.keys(parsed).forEach(function (k) { base[k] = parsed[k]; });
          if (!base.aiUsage || typeof base.aiUsage !== 'object') {
            base.aiUsage = { prompt: 0, completion: 0, total: 0 };
          }
        }
      }
    } catch (e) {
      if (memoryCache) return Object.assign(base, memoryCache);
    }
    memoryCache = base;
    return base;
  }

  function saveAll(obj) {
    memoryCache = obj;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(obj));
    } catch (e) {
      console.error('Settings save failed:', e);
    }
  }

  window.Settings = {
    DEFAULTS: DEFAULTS,
    getAll: function () { return loadAll(); },
    get: function (key) {
      var all = loadAll();
      return key in all ? all[key] : DEFAULTS[key];
    },
    set: function (key, value) {
      var all = loadAll();
      all[key] = value;
      saveAll(all);
      return all;
    },
    update: function (patch) {
      var all = loadAll();
      Object.keys(patch || {}).forEach(function (k) { all[k] = patch[k]; });
      saveAll(all);
      return all;
    }
  };
})();
