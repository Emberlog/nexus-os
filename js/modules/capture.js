/* js/modules/capture.js */
(function () {
  'use strict';

  function render(container) {
    return DB.getAll('notes').then(function (notes) {
      notes.sort(function (a, b) {
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head"><div><h2>Quick Capture</h2><p class="page-sub">Frictionless local scratchpad for thoughts and notes.</p></div></div>'
        + '<div class="card">'
        + '<form class="capture-bar" id="cap-form">'
        + '<input type="text" class="input" id="cap-input" placeholder="Capture a note and press Enter..." autocomplete="off">'
        + '<button type="submit" class="btn btn-primary">' + Utils.icon('plus') + '<span>Capture</span></button>'
        + '</form>'
        + '</div>'
        + '<div class="card">'
        + (notes.length
          ? '<div class="stack" style="gap:8px">' + notes.map(function (n) {
              return '<div class="list-item">'
                + '<div style="min-width:0;flex:1">'
                + '<div style="word-break:break-word">' + Utils.escapeHtml(n.text) + '</div>'
                + '<div class="text-muted" style="font-size:11px;margin-top:2px">' + Utils.escapeHtml(Utils.formatDate(n.createdAt)) + ' ' + Utils.escapeHtml(Utils.formatTime(n.createdAt)) + '</div>'
                + '</div>'
                + '<button type="button" class="icon-btn" data-del="' + Utils.escapeHtml(n.id) + '" aria-label="Delete note">' + Utils.icon('trash') + '</button>'
                + '</div>';
            }).join('') + '</div>'
          : '<div class="empty-state">' + Utils.icon('zap') + '<h3>Your inbox is clear</h3><p>Type a note above and press Enter to store it locally.</p></div>')
        + '</div>'
        + '</div>';

      var input = document.getElementById('cap-input');
      if (input) input.focus();

      document.getElementById('cap-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var text = input.value.trim();
        if (!text) return;
        DB.put('notes', { id: Utils.uid('note'), text: text, createdAt: new Date().toISOString() })
          .then(function () {
            Notifications.success('Note captured');
            Router.render();
          })
          .catch(function (err) { Notifications.error(err.message); });
      });

      container.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-del');
          Modal.confirm('Delete note', 'Remove this note permanently?', function () {
            DB.remove('notes', id)
              .then(function () { Notifications.info('Note deleted'); Router.render(); })
              .catch(function (err) { Notifications.error(err.message); });
          }, 'Delete');
        });
      });
    });
  }

  Router.register('capture', { title: 'Quick Capture', icon: 'zap', render: render });
})();
