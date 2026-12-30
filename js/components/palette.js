/* ============ Command Palette (Ctrl+K) ============ */
const Palette = (function () {
  const commands = [];
  let openState = false;

  function register(cmd) {
    commands.push(cmd);
  }

  function open() {
    if (openState) return;
    openState = true;

    Modal.open({
      title: 'Command Palette',
      content:
        '<input class="palette-input" id="palette-input" placeholder="Type a command or search data…" autocomplete="off" spellcheck="false">' +
        '<div class="palette-list" id="palette-list"></div>',
      onClose: () => { openState = false; }
    });

    const input = document.getElementById('palette-input');
    const list = document.getElementById('palette-list');

    async function render(filter) {
      const f = (filter || '').toLowerCase().trim();

      const staticList = commands.filter((c) => {
        if (!f) return true;
        return c.label.toLowerCase().includes(f) ||
          (c.keywords || '').toLowerCase().includes(f);
      });

      let dataList = [];
      if (window.SearchData && f.length >= 2) {
        try {
          dataList = await window.SearchData.run(f);
        } catch (e) {
          dataList = [];
        }
      }

      const all = staticList.concat(dataList).slice(0, 20);

      if (!all.length) {
        list.innerHTML = '<div class="palette-empty">No matching commands</div>';
        return;
      }

      list.innerHTML = '';
      all.forEach((c, i) => {
        const row = document.createElement('button');
        row.className = 'palette-item' + (i === 0 ? ' active' : '');
        row.innerHTML =
          '<span class="palette-label">' + Utils.escapeHtml(c.label) + '</span>' +
          (c.hint ? '<span class="palette-hint">' + Utils.escapeHtml(c.hint) + '</span>' : '');
        row.addEventListener('click', () => {
          Modal.close();
          c.run();
        });
        list.appendChild(row);
      });
    }

    input.addEventListener('input', () => render(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const first = list.querySelector('.palette-item');
        if (first) first.click();
      }
    });

    render('');
    setTimeout(() => input.focus(), 60);
  }

  return { register, open, isOpen: () => openState };
})();
