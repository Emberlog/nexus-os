/* ============ Quick Capture ============ */
(function () {
  Router.register('capture', {
    title: 'Quick Capture',
    render: renderCapture
  });

  async function renderCapture(root) {
    const notes = (await DB.getAll('notes'))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    root.innerHTML =
      '<div class="page-header">' +
        '<div>' +
          '<h2>Quick Capture</h2>' +
          '<p>Jot down notes and ideas instantly. Saved locally.</p>' +
        '</div>' +
      '</div>' +

      '<div class="capture-bar" style="margin-bottom: var(--space-5);">' +
        '<input id="capture-input" placeholder="Type a note or idea…" autocomplete="off">' +
        '<button class="btn btn-primary" id="capture-btn">' + Utils.icon('plus') + 'Save</button>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h3>All Notes (' + notes.length + ')</h3></div>' +
        (notes.length
          ? '<div class="list">' + notes.map((n) =>
              '<div class="list-item">' +
                Utils.icon('edit') +
                '<span class="list-item-text">' + Utils.escapeHtml(n.text || '') + '</span>' +
                '<span class="list-item-meta">' + Utils.escapeHtml(Utils.formatDate(n.createdAt)) + '</span>' +
                '<button class="icon-btn" data-del="' + Utils.escapeHtml(n.id) + '" aria-label="Delete">' +
                  Utils.icon('trash') +
                '</button>' +
              '</div>'
            ).join('') + '</div>'
          : '<div class="muted" style="font-size:13px;padding:var(--space-4) 0;">No notes yet.</div>') +
      '</div>';

    const input = document.getElementById('capture-input');
    const btn = document.getElementById('capture-btn');

    async function add() {
      const text = input.value.trim();
      if (!text) return;
      await DB.put('notes', { id: Utils.uid(), text, createdAt: new Date().toISOString() });
      input.value = '';
      Notifications.success('Saved');
      renderCapture(root);
    }

    btn.addEventListener('click', add);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    setTimeout(() => input.focus(), 80);

    root.querySelectorAll('[data-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        await DB.remove('notes', b.dataset.del);
        Notifications.info('Note deleted');
        renderCapture(root);
      });
    });
  }
})();
