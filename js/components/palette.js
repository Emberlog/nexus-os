/* js/components/palette.js */
(function () {
  'use strict';

  var isOpen = false;
  var items = [];
  var selectedIdx = 0;

  function staticCommands() {
    var cmds = Router.list().map(function (r) {
      return {
        title: 'Go to ' + r.title,
        type: 'Navigate',
        icon: r.icon || 'arrow-right',
        action: function () { Router.navigate(r.name); }
      };
    });
    cmds.push({
      title: 'Create new note',
      type: 'Action',
      icon: 'zap',
      action: function () { Router.navigate('capture'); }
    });
    cmds.push({
      title: 'Open settings',
      type: 'System',
      icon: 'settings',
      action: function () { Router.navigate('settings'); }
    });
    return cmds;
  }

  function renderList() {
    var listEl = document.getElementById('palette-list');
    if (!listEl) return;
    if (!items.length) {
      listEl.innerHTML = '<div class="empty-state"><p>No matching commands or records.</p></div>';
      return;
    }
    listEl.innerHTML = items.map(function (item, idx) {
      return '<button type="button" class="palette-item' + (idx === selectedIdx ? ' selected' : '') + '" data-idx="' + idx + '">'
        + '<span class="palette-item-main">' + Utils.icon(item.icon || 'command') + '<span class="palette-item-title">' + Utils.escapeHtml(item.title) + '</span></span>'
        + '<span class="palette-item-type">' + Utils.escapeHtml(item.type) + '</span>'
        + '</button>';
    }).join('');

    listEl.querySelectorAll('.palette-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activate(Number(btn.getAttribute('data-idx')));
      });
    });
  }

  function activate(idx) {
    var item = items[idx];
    if (!item) return;
    close();
    if (typeof item.action === 'function') item.action();
  }

  function update(query) {
    var q = String(query || '').trim().toLowerCase();
    var statics = staticCommands().filter(function (c) {
      return !q || c.title.toLowerCase().indexOf(q) !== -1;
    });
    if (q.length < 2 || !window.SearchData) {
      items = statics.slice(0, 20);
      selectedIdx = 0;
      renderList();
      return;
    }
    window.SearchData.run(q).then(function (results) {
      items = statics.concat(results).slice(0, 20);
      selectedIdx = 0;
      renderList();
    });
  }

  var debouncedUpdate = Utils.debounce(update, 160);

  function open() {
    var root = document.getElementById('palette-root');
    if (!root) return;
    isOpen = true;
    root.innerHTML = '<div class="palette" role="dialog" aria-modal="true" aria-label="Command palette">'
      + '<div class="palette-input-wrap">'
      + Utils.icon('search')
      + '<input type="text" class="palette-input" id="palette-input" placeholder="Type a command or search your data..." autocomplete="off">'
      + '<kbd class="kbd">Esc</kbd>'
      + '</div>'
      + '<div class="palette-list" id="palette-list"></div>'
      + '</div>';
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');

    root.onclick = function (e) { if (e.target === root) close(); };

    var input = document.getElementById('palette-input');
    input.focus();
    update('');

    input.addEventListener('input', function () { debouncedUpdate(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); selectedIdx = Math.min(items.length - 1, selectedIdx + 1); renderList(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selectedIdx = Math.max(0, selectedIdx - 1); renderList(); }
      else if (e.key === 'Enter') { e.preventDefault(); activate(selectedIdx); }
    });
  }

  function close() {
    var root = document.getElementById('palette-root');
    if (!root) return;
    isOpen = false;
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
  }

  window.Palette = {
    open: open,
    close: close,
    toggle: function () { if (isOpen) close(); else open(); }
  };
})();
