/* js/database.js */
(function () {
  'use strict';

  var DB_NAME = 'nexus-os';
  var DB_VERSION = 2;
  var STORES = [
    'tasks', 'habits', 'habit_logs', 'goals', 'events', 'notes',
    'projects', 'transactions', 'subjects', 'sessions', 'budgets', 'ai_chats'
  ];

  var dbInstance = null;
  var fallbackMode = false;
  var memStores = {};

  function lsKey(store) {
    return 'nexus-os:store:' + store;
  }

  function lsRead(store) {
    try {
      var raw = window.localStorage.getItem(lsKey(store));
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return memStores[store] || [];
    }
  }

  function lsWrite(store, arr) {
    memStores[store] = arr;
    try {
      window.localStorage.setItem(lsKey(store), JSON.stringify(arr));
    } catch (e) {
      throw new Error('Local storage quota exceeded or blocked.');
    }
  }

  function open() {
    if (dbInstance) return Promise.resolve(dbInstance);
    if (fallbackMode) return Promise.resolve(null);

    return new Promise(function (resolve) {
      if (typeof window.indexedDB === 'undefined') {
        fallbackMode = true;
        return resolve(null);
      }
      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) {
          settled = true;
          fallbackMode = true;
          resolve(null);
        }
      }, 2500);

      try {
        var req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          STORES.forEach(function (name) {
            if (!db.objectStoreNames.contains(name)) {
              db.createObjectStore(name, { keyPath: 'id' });
            }
          });
        };
        req.onsuccess = function (e) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          dbInstance = e.target.result;
          resolve(dbInstance);
        };
        req.onerror = function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          fallbackMode = true;
          resolve(null);
        };
        req.onblocked = function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          fallbackMode = true;
          resolve(null);
        };
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          fallbackMode = true;
          resolve(null);
        }
      }
    });
  }

  function withStore(store, mode, fn) {
    return open().then(function (db) {
      if (fallbackMode || !db) return fn(null);
      return new Promise(function (resolve, reject) {
        try {
          var tx = db.transaction(store, mode);
          var os = tx.objectStore(store);
          var req = fn(os);
          req.onsuccess = function () { resolve(req.result); };
          req.onerror = function () { reject(req.error || new Error('IndexedDB request failed')); };
        } catch (err) {
          reject(err);
        }
      });
    });
  }

  function getAll(store) {
    return withStore(store, 'readonly', function (os) {
      if (!os) return Promise.resolve(lsRead(store));
      return os.getAll();
    });
  }

  function get(store, id) {
    return withStore(store, 'readonly', function (os) {
      if (!os) {
        var found = lsRead(store).find(function (x) { return x.id === id; });
        return Promise.resolve(found || null);
      }
      return os.get(id);
    });
  }

  function put(store, item) {
    if (!item || !item.id) return Promise.reject(new Error('Item must have an id'));
    return withStore(store, 'readwrite', function (os) {
      if (!os) {
        var list = lsRead(store);
        var idx = list.findIndex(function (x) { return x.id === item.id; });
        if (idx >= 0) list[idx] = item; else list.push(item);
        lsWrite(store, list);
        return Promise.resolve(item.id);
      }
      return os.put(item);
    });
  }

  function remove(store, id) {
    return withStore(store, 'readwrite', function (os) {
      if (!os) {
        var list = lsRead(store).filter(function (x) { return x.id !== id; });
        lsWrite(store, list);
        return Promise.resolve();
      }
      return os.delete(id);
    });
  }

  function clearStore(store) {
    return withStore(store, 'readwrite', function (os) {
      if (!os) {
        lsWrite(store, []);
        return Promise.resolve();
      }
      return os.clear();
    });
  }

  window.DB = {
    STORES: STORES,
    open: open,
    getAll: getAll,
    get: get,
    put: put,
    remove: remove,
    clearStore: clearStore,
    isFallback: function () { return fallbackMode; }
  };
})();
