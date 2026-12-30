/* js/modules/backup.js */
(function () {
  'use strict';

  function validateBackup(data) {
    if (!data || typeof data !== 'object') return 'Backup file must be a JSON object.';
    if (!data._meta || data._meta.app !== 'nexus-os') return 'Invalid backup metadata (_meta.app must be "nexus-os").';
    if (!data.stores || typeof data.stores !== 'object') return 'Missing "stores" object in backup file.';

    var storeNames = Object.keys(data.stores);
    for (var i = 0; i < storeNames.length; i++) {
      var s = storeNames[i];
      var arr = data.stores[s];
      if (!Array.isArray(arr)) return 'Store "' + s + '" must be an array.';
      for (var j = 0; j < arr.length; j++) {
        if (!arr[j] || typeof arr[j] !== 'object' || !arr[j].id) {
          return 'Item at index ' + j + ' in store "' + s + '" is missing a valid "id".';
        }
      }
    }
    return null;
  }

  function exportAll() {
    Promise.all(DB.STORES.map(function (s) {
      return DB.getAll(s).then(function (items) { return { name: s, items: items }; });
    })).then(function (pairs) {
      var stores = {};
      pairs.forEach(function (p) { stores[p.name] = p.items; });
      var payload = {
        _meta: { app: 'nexus-os', version: 1, exportedAt: new Date().toISOString() },
        stores: stores
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'nexus-os-backup-' + Utils.todayStr() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      Notifications.success('Backup exported');
    }).catch(function (err) {
      Notifications.error('Export failed: ' + err.message);
    });
  }

  function importReplace(parsed) {
    var tasks = DB.STORES.map(function (store) {
      var incoming = Array.isArray(parsed.stores[store]) ? parsed.stores[store] : [];
      return DB.clearStore(store).then(function () {
        return Promise.all(incoming.map(function (item) { return DB.put(store, item); }));
      });
    });
    return Promise.all(tasks);
  }

  function render(container) {
    return Promise.all(DB.STORES.map(function (s) {
      return DB.getAll(s).then(function (items) { return { name: s, count: items.length }; });
    })).then(function (counts) {
      var total = counts.reduce(function (sum, c) { return sum + c.count; }, 0);

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head"><div><h2>Data &amp; Backups</h2><p class="page-sub">Export, inspect, and restore all local NEXUS OS stores.</p></div></div>'

        + '<section class="grid-2">'
        + '<div class="card stack">'
        + '<div><h3 class="card-title">Export All Data</h3><p class="muted" style="font-size:12px;margin-top:4px">Download a portable JSON snapshot of all ' + total + ' local records.</p></div>'
        + '<div><button type="button" class="btn btn-primary" id="export-btn">' + Utils.icon('download') + '<span>Export All JSON</span></button></div>'
        + '</div>'

        + '<div class="card stack">'
        + '<div><h3 class="card-title">Import &amp; Replace</h3><p class="muted" style="font-size:12px;margin-top:4px">Restore from a valid NEXUS OS backup file. Existing data will be replaced after confirmation.</p></div>'
        + '<div class="row">'
        + '<input type="file" id="import-file" accept=".json,application/json" class="input" style="flex:1;min-width:180px">'
        + '<button type="button" class="btn btn-danger" id="import-btn">' + Utils.icon('upload') + '<span>Import and Replace</span></button>'
        + '</div>'
        + '<div id="import-error" class="text-danger" style="font-size:12px"></div>'
        + '</div>'
        + '</section>'

        + '<section class="card">'
        + '<div class="card-head"><h3 class="card-title">Store Item Counts</h3><span class="badge">' + total + ' total items</span></div>'
        + '<div class="grid-3">' + counts.map(function (c) {
            return '<div class="list-item"><span class="mono" style="font-size:12px">' + Utils.escapeHtml(c.name) + '</span><strong>' + c.count + '</strong></div>';
          }).join('') + '</div>'
        + '</section>'
        + '</div>';

      document.getElementById('export-btn').addEventListener('click', exportAll);

      document.getElementById('import-btn').addEventListener('click', function () {
        var fileInput = document.getElementById('import-file');
        var errBox = document.getElementById('import-error');
        errBox.textContent = '';
        var file = fileInput.files && fileInput.files[0];
        if (!file) { errBox.textContent = 'Select a JSON backup file first.'; return; }

        var reader = new FileReader();
        reader.onload = function () {
          var parsed;
          try {
            parsed = JSON.parse(String(reader.result || ''));
          } catch (e) {
            errBox.textContent = 'Invalid JSON file: ' + e.message;
            Notifications.error('Invalid JSON file');
            return;
          }
          var validationErr = validateBackup(parsed);
          if (validationErr) {
            errBox.textContent = validationErr;
            Notifications.error(validationErr);
            return;
          }
          Modal.confirm(
            'Replace all local data?',
            'This will permanently clear all current stores and restore data from "' + file.name + '".',
            function () {
              importReplace(parsed)
                .then(function () {
                  Notifications.success('Backup imported successfully');
                  Router.render();
                })
                .catch(function (err) {
                  errBox.textContent = 'Import failed: ' + err.message;
                  Notifications.error('Import failed');
                });
            },
            'Replace All Data'
          );
        };
        reader.onerror = function () { errBox.textContent = 'Could not read selected file.'; };
        reader.readAsText(file);
      });
    });
  }

  Router.register('backup', { title: 'Data & Backups', icon: 'database', render: render });
})();
