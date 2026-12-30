/* js/components/modal.js */
(function () {
  'use strict';

  var root = null;
  var escHandler = null;

  function close() {
    if (!root) root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
    if (escHandler) {
      document.removeEventListener('keydown', escHandler);
      escHandler = null;
    }
  }

  function open(opts) {
    opts = opts || {};
    root = document.getElementById('modal-root');
    if (!root) return;

    var actions = Array.isArray(opts.actions) ? opts.actions : [];
    var footHtml = actions.length
      ? '<div class="modal-foot">' + actions.map(function (a, i) {
          var v = a.variant === 'primary' ? 'btn-primary' : a.variant === 'danger' ? 'btn-danger' : 'btn-ghost';
          return '<button type="button" class="btn ' + v + '" data-modal-action="' + i + '">' + Utils.escapeHtml(a.label) + '</button>';
        }).join('') + '</div>'
      : '';

    root.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + Utils.escapeHtml(opts.title || 'Dialog') + '">'
      + '<div class="modal-head">'
      + '<h3>' + Utils.escapeHtml(opts.title || '') + '</h3>'
      + '<button type="button" class="icon-btn" id="modal-close-btn" aria-label="Close">' + Utils.icon('x') + '</button>'
      + '</div>'
      + '<div class="modal-body" id="modal-body">' + (opts.body || '') + '</div>'
      + footHtml
      + '</div>';

    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');

    var closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', close);

    root.onclick = function (e) {
      if (e.target === root) close();
    };

    actions.forEach(function (a, i) {
      var btn = root.querySelector('[data-modal-action="' + i + '"]');
      if (btn && typeof a.onClick === 'function') {
        btn.addEventListener('click', function () { a.onClick(document.getElementById('modal-body'), close); });
      }
    });

    if (escHandler) document.removeEventListener('keydown', escHandler);
    escHandler = function (e) {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', escHandler);

    var firstInput = root.querySelector('input:not([type="hidden"]), textarea, select');
    if (firstInput) setTimeout(function () { firstInput.focus(); }, 20);
  }

  function confirm(title, message, onConfirm, confirmLabel) {
    open({
      title: title || 'Confirm action',
      body: '<p class="muted">' + Utils.escapeHtml(message || 'Are you sure?') + '</p>',
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: close },
        {
          label: confirmLabel || 'Confirm',
          variant: 'danger',
          onClick: function () {
            close();
            if (typeof onConfirm === 'function') onConfirm();
          }
        }
      ]
    });
  }

  window.Modal = {
    open: open,
    close: close,
    confirm: confirm
  };
})();
