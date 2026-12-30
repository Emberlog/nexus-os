/* ============ Utils ============ */
const Utils = {
  uid() {
    if (window.crypto && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  },

  escapeHtml(value) {
    if (value == null) return '';
    return String(value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  },

  formatDate(input, opts) {
    if (!input) return '';
    const date = input instanceof Date ? input : new Date(input);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString(undefined, opts || { year: 'numeric', month: 'short', day: 'numeric' });
  },

  formatTime(input) {
    if (!input) return '';
    const date = input instanceof Date ? input : new Date(input);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  },

  todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  },

  icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  },

  stub(root, iconName, title, text) {
    root.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-icon">' + this.icon(iconName) + '</div>' +
        '<h2>' + this.escapeHtml(title) + '</h2>' +
        '<p>' + this.escapeHtml(text) + '</p>' +
      '</div>';
  },

  debounce(fn, ms) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), ms || 200);
    };
  }
};
