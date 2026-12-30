/* ============ Database (IndexedDB with LocalStorage fallback) ============ */
const DB = (function () {
  const DB_NAME = 'nexus-os';
  const DB_VERSION = 1;
  const STORES = [
    'tasks', 'habits', 'habit_logs', 'goals', 'events',
    'notes', 'projects', 'transactions', 'subjects', 'sessions'
  ];

  let db = null;
  let fallbackMode = false;

  function open() {
    return new Promise((resolve) => {
      if (!('indexedDB' in window)) {
        fallbackMode = true;
        resolve(null);
        return;
      }
      let req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (e) {
        fallbackMode = true;
        resolve(null);
        return;
      }

      req.onupgradeneeded = (e) => {
        const d = e.target.result;
        STORES.forEach((name) => {
          if (!d.objectStoreNames.contains(name)) {
            d.createObjectStore(name, { keyPath: 'id' });
          }
        });
      };

      req.onsuccess = (e) => {
        db = e.target.result;
        resolve(db);
      };

      req.onerror = () => {
        console.warn('IndexedDB unavailable — using fallback storage.');
        fallbackMode = true;
        resolve(null);
      };

      req.onblocked = () => {
        console.warn('IndexedDB blocked — using fallback storage.');
        fallbackMode = true;
        resolve(null);
      };
    });
  }

  /* ---- Fallback (LocalStorage JSON) ---- */
  function fbKey(store) { return 'nexus-os:store:' + store; }

  function fbGetAll(store) {
    try {
      return JSON.parse(localStorage.getItem(fbKey(store)) || '[]');
    } catch (e) {
      return [];
    }
  }

  function fbSaveAll(store, arr) {
    try {
      localStorage.setItem(fbKey(store), JSON.stringify(arr));
    } catch (e) {
      console.warn('Fallback storage write failed', e);
    }
  }

  /* ---- Public API ---- */
  async function getAll(store) {
    if (!STORES.includes(store)) throw new Error('Unknown store: ' + store);
    if (fallbackMode || !db) return fbGetAll(store);
    return new Promise((resolve) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async function get(store, id) {
    if (!STORES.includes(store)) throw new Error('Unknown store: ' + store);
    if (fallbackMode || !db) return fbGetAll(store).find((x) => x.id === id) || null;
    return new Promise((resolve) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async function put(store, item) {
    if (!STORES.includes(store)) throw new Error('Unknown store: ' + store);
    if (!item || typeof item !== 'object') throw new Error('Invalid item');
    if (!item.id) item.id = Utils.uid();

    if (fallbackMode || !db) {
      const arr = fbGetAll(store);
      const idx = arr.findIndex((x) => x.id === item.id);
      if (idx >= 0) arr[idx] = item; else arr.push(item);
      fbSaveAll(store, arr);
      return item;
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(item);
      tx.oncomplete = () => resolve(item);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function remove(store, id) {
    if (!STORES.includes(store)) throw new Error('Unknown store: ' + store);
    if (fallbackMode || !db) {
      const arr = fbGetAll(store).filter((x) => x.id !== id);
      fbSaveAll(store, arr);
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearStore(store) {
    if (!STORES.includes(store)) throw new Error('Unknown store: ' + store);
    if (fallbackMode || !db) {
      fbSaveAll(store, []);
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  return {
    open,
    getAll,
    get,
    put,
    remove,
    clearStore,
    isFallback: () => fallbackMode,
    STORES
  };
})();
