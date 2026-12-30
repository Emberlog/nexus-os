/* ============ Modal system ============ */
const Modal = (function () {
  let current = null;

  function escHandler(e) {
    if (e.key === 'Escape') close();
  }

  function open(opts) {
    close();
    const root = document.getElementById('modal-root');
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true">' +
        '<div class="modal-header">' +
          '<h3>' + Utils.escapeHtml(opts.title || '') + '</h3>' +
          '<button class="icon-btn" data-close aria-label="Close">' + Utils.icon('x') + '</button>' +
        '</div>' +
        '<div class="modal-body"></div>' +
        '<div class="modal-footer"></div>' +
      '</div>';

    const body = overlay.querySelector('.modal-body');
    const footer = overlay.querySelector('.modal-footer');

    if (typeof opts.content === 'string') {
      body.innerHTML = opts.content;
    } else if (opts.content instanceof Node) {
      body.appendChild(opts.content);
    }

    if (opts.actions && opts.actions.length) {
      opts.actions.forEach((a) => {
        const btn = document.createElement('button');
        btn.className = 'btn ' + (
          a.variant === 'primary' ? 'btn-primary' :
          a.variant === 'danger' ? 'btn-danger' : 'btn-ghost'
        );
        btn.textContent = a.label;
        btn.addEventListener('click', () => {
          if (a.onClick) a.onClick(overlay);
        });
        footer.appendChild(btn);
      });
    } else {
      footer.style.display = 'none';
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-close]')) close();
    });

    document.addEventListener('keydown', escHandler);
    root.appendChild(overlay);
    current = { overlay, onClose: opts.onClose };

    requestAnimationFrame(() => overlay.classList.add('show'));
    const focusEl = overlay.querySelector('input, textarea, select, button.btn-primary');
    if (focusEl) setTimeout(() => focusEl.focus(), 60);
  }

  function close() {
    if (!current) return;
    const { overlay, onClose } = current;
    overlay.classList.remove('show');
    document.removeEventListener('keydown', escHandler);
    setTimeout(() => overlay.remove(), 220);
    current = null;
    if (onClose) { try { onClose(); } catch (e) { console.warn(e); } }
  }

  return { open, close };
})();
