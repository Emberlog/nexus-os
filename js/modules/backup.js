(function () {
  Router.register('backup', { title: 'Data & Backups', render: renderBackup });

  async function renderBackup(root) {
    const counts = {};
    for (const s of DB.STORES) {
      const arr = await DB.getAll(s);
      counts[s] = arr.length;
    }

    root.innerHTML =
      '<div class="page-header"><div><h2>Data &amp; Backups</h2><p>Export or restore all your NEXUS OS data.</p></div></div>' +

      '<div class="card" style="margin-bottom:var(--space-4);">' +
        '<div class="card-head"><h3>Export</h3></div>' +
        '<p class="muted" style="font-size:13px;margin-bottom:var(--space-4);">Download a JSON file with all your data. Keep it safe — this is your backup.</p>' +
        '<button class="btn btn-primary" id="export-btn">' + Utils.icon('database') + 'Export All Data</button>' +
      '</div>' +

      '<div class="card" style="margin-bottom:var(--space-4);">' +
        '<div class="card-head"><h3>Import / Restore</h3></div>' +
        '<p class="muted" style="font-size:13px;margin-bottom:var(--space-4);">Upload a previously exported JSON file. <strong>Warning:</strong> this will REPLACE all current data.</p>' +
        '<input type="file" id="import-file" accept="application/json,.json" class="input" style="margin-bottom:var(--space-3);">' +
        '<button class="btn btn-danger" id="import-btn" disabled>' + Utils.icon('database') + 'Import and Replace</button>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h3>Storage Overview</h3></div>' +
        '<div class="list">' + DB.STORES.map((s) =>
          '<div class="list-item">' + Utils.icon('database') +
          '<span class="list-item-text">' + s + '</span>' +
          '<span class="list-item-meta">' + counts[s] + ' items</span></div>'
        ).join('') + '</div>' +
      '</div>';

    document.getElementById('export-btn').addEventListener('click', exportAll);

    const fileInput = document.getElementById('import-file');
    const importBtn = document.getElementById('import-btn');
    fileInput.addEventListener('change', () => { importBtn.disabled = !fileInput.files.length; });
    importBtn.addEventListener('click', () => importAll(fileInput.files[0], root));
  }

  async function exportAll() {
    const data = { _meta: { app: 'nexus-os', version: 1, exportedAt: new Date().toISOString() }, stores: {} };
    for (const s of DB.STORES) data.stores[s] = await DB.getAll(s);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexus-os-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
    Notifications.success('Backup downloaded');
  }

  async function importAll(file, root) {
    if (!file) return;
    if (!confirm('This will REPLACE all current NEXUS OS data. Continue?')) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data || typeof data !== 'object' || !data.stores) throw new Error('Invalid backup file: missing stores.');
      if (data._meta && data._meta.app !== 'nexus-os') throw new Error('Invalid backup file: not a NEXUS OS backup.');
      const storeNames = Object.keys(data.stores);
      for (const name of storeNames) {
        if (!DB.STORES.includes(name)) continue;
        if (!Array.isArray(data.stores[name])) throw new Error('Invalid data in store: ' + name);
      }
      for (const name of DB.STORES) {
        await DB.clearStore(name);
        const items = data.stores[name] || [];
        for (const item of items) {
          if (item && typeof item === 'object' && item.id) await DB.put(name, item);
        }
      }
      Notifications.success('Backup restored successfully');
      renderBackup(root);
    } catch (e) {
      console.error(e);
      Notifications.error('Import failed: ' + e.message);
    }
  }
})();
