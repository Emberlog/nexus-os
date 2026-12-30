(function () {
  Router.register('finance', { title: 'Finance', render: renderFinance });

  async function renderFinance(root) {
    const [txs, budgets] = await Promise.all([DB.getAll('transactions'), DB.getAll('budgets')]);
    const month = new Date().toISOString().slice(0, 7);
    const monthTxs = txs.filter((t) => (t.date || '').slice(0, 7) === month);
    const income = monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + (t.amount || 0), 0);
    const expense = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + (t.amount || 0), 0);
    const balance = income - expense;

    const catTotals = {};
    monthTxs.filter((t) => t.type === 'expense').forEach((t) => {
      const c = t.category || 'Other';
      catTotals[c] = (catTotals[c] || 0) + (t.amount || 0);
    });
    const cats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 6);

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>Finance Tracker</h2><p>All data stays private and local.</p></div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button class="btn btn-ghost" id="new-tx-btn">' + Utils.icon('plus') + 'Transaction</button>' +
          '<button class="btn btn-primary" id="new-budget-btn">' + Utils.icon('target') + 'Budget</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid grid-3" style="margin-bottom:var(--space-5);">' +
        '<div class="stat"><div class="stat-top"><span class="stat-label">Income (month)</span>' + Utils.icon('wallet') + '</div><div class="stat-value">' + Utils.escapeHtml(fmtMoney(income)) + '</div></div>' +
        '<div class="stat"><div class="stat-top"><span class="stat-label">Expenses (month)</span>' + Utils.icon('wallet') + '</div><div class="stat-value">' + Utils.escapeHtml(fmtMoney(expense)) + '</div></div>' +
        '<div class="stat"><div class="stat-top"><span class="stat-label">Balance</span>' + Utils.icon('chart') + '</div><div class="stat-value">' + Utils.escapeHtml(fmtMoney(balance)) + '</div></div>' +
      '</div>' +
      '<div class="grid grid-2">' +
        '<div class="card">' +
          '<div class="card-head"><h3>Spending by Category</h3></div>' +
          (cats.length ? svgBars(cats.map(([c, v]) => ({ label: c, value: v }))) : '<div class="muted" style="font-size:13px;">No expenses this month.</div>') +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><h3>Budgets</h3></div>' +
          (budgets.length
            ? '<div class="list">' + budgets.map((b) => {
                const spent = catTotals[b.category] || 0;
                const pct = b.amount ? Math.min(100, Math.round((spent / b.amount) * 100)) : 0;
                return '<div class="list-item" style="flex-direction:column;align-items:stretch;gap:6px;">' +
                  '<div style="display:flex;justify-content:space-between;">' +
                    '<span>' + Utils.escapeHtml(b.category) + '</span>' +
                    '<span class="list-item-meta">' + Utils.escapeHtml(fmtMoney(spent)) + ' / ' + Utils.escapeHtml(fmtMoney(b.amount)) + '</span>' +
                  '</div>' +
                  '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
                  '<button class="btn btn-danger btn-sm" data-del-b="' + Utils.escapeHtml(b.id) + '" style="align-self:flex-end;">' + Utils.icon('trash') + 'Remove</button>' +
                '</div>';
              }).join('') + '</div>'
            : '<div class="muted" style="font-size:13px;">No budgets set.</div>') +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-top:var(--space-4);">' +
        '<div class="card-head"><h3>Recent Transactions</h3></div>' +
        (txs.length
          ? '<div class="list">' + txs.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 20).map(txRow).join('') + '</div>'
          : '<div class="muted" style="font-size:13px;">No transactions yet.</div>') +
      '</div>';

    document.getElementById('new-tx-btn').addEventListener('click', () => openTxForm(() => renderFinance(root)));
    document.getElementById('new-budget-btn').addEventListener('click', () => openBudgetForm(() => renderFinance(root)));
    root.querySelectorAll('[data-del-tx]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this transaction?')) return;
      await DB.remove('transactions', b.dataset.delTx);
      Notifications.info('Deleted'); renderFinance(root);
    }));
    root.querySelectorAll('[data-del-b]').forEach((b) => b.addEventListener('click', async () => {
      await DB.remove('budgets', b.dataset.delB);
      Notifications.info('Budget removed'); renderFinance(root);
    }));
  }

  function fmtMoney(n) { return '₹' + (n || 0).toFixed(2); }

  function txRow(t) {
    return '<div class="tx-item">' +
      Utils.icon(t.type === 'income' ? 'plus' : 'wallet') +
      '<div style="flex:1;min-width:0;">' +
        '<div style="font-size:13px;">' + Utils.escapeHtml(t.description || t.category || 'Transaction') + '</div>' +
        '<div class="tx-meta">' + Utils.escapeHtml(t.date || '') + (t.category ? ' · ' + Utils.escapeHtml(t.category) : '') + '</div>' +
      '</div>' +
      '<div class="tx-amount ' + t.type + '">' + (t.type === 'income' ? '+' : '-') + Utils.escapeHtml(fmtMoney(t.amount)) + '</div>' +
      '<button class="icon-btn" data-del-tx="' + Utils.escapeHtml(t.id) + '">' + Utils.icon('trash') + '</button>' +
    '</div>';
  }

  function svgBars(items) {
    const max = Math.max(...items.map((i) => i.value), 1);
    const w = 40, gap = 12, h = 140;
    const totalW = items.length * (w + gap);
    return '<svg class="chart-svg" viewBox="0 0 ' + totalW + ' 170" preserveAspectRatio="xMidYMid meet">' +
      items.map((it, i) => {
        const barH = (it.value / max) * h;
        const x = i * (w + gap);
        return '<rect class="bar" x="' + x + '" y="' + (h - barH) + '" width="' + w + '" height="' + barH + '" rx="3"></rect>' +
          '<text class="label" x="' + (x + w / 2) + '" y="' + (h + 14) + '" text-anchor="middle">' + Utils.escapeHtml(it.label.slice(0, 7)) + '</text>' +
          '<text class="value" x="' + (x + w / 2) + '" y="' + (h - barH - 4) + '" text-anchor="middle">' + Math.round(it.value) + '</text>';
      }).join('') + '</svg>';
  }

  function openTxForm(onSave) {
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Type</label><select class="select" id="tf-type"><option value="expense">Expense</option><option value="income">Income</option></select></div>' +
      '<div class="field"><label>Amount</label><input class="input" type="number" step="0.01" id="tf-amount" required></div>' +
      '<div class="field"><label>Category</label><input class="input" id="tf-cat" placeholder="Food, Transport, etc."></div>' +
      '<div class="field"><label>Description</label><input class="input" id="tf-desc"></div>' +
      '<div class="field"><label>Date</label><input class="input" type="date" id="tf-date" value="' + Utils.todayStr() + '"></div>';
    Modal.open({
      title: 'New Transaction', content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: 'Save', variant: 'primary', onClick: async (o) => {
          const amt = parseFloat(o.querySelector('#tf-amount').value);
          if (!amt || amt <= 0) { Notifications.error('Valid amount required'); return; }
          await DB.put('transactions', {
            id: Utils.uid(),
            type: o.querySelector('#tf-type').value,
            amount: amt,
            category: o.querySelector('#tf-cat').value.trim(),
            description: o.querySelector('#tf-desc').value.trim(),
            date: o.querySelector('#tf-date').value,
            createdAt: new Date().toISOString()
          });
          Modal.close(); Notifications.success('Saved'); onSave();
        }}
      ]
    });
  }

  function openBudgetForm(onSave) {
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Category</label><input class="input" id="bf-cat" required></div>' +
      '<div class="field"><label>Monthly limit</label><input class="input" type="number" step="0.01" id="bf-amt" required></div>';
    Modal.open({
      title: 'Set Budget', content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: 'Save', variant: 'primary', onClick: async (o) => {
          const cat = o.querySelector('#bf-cat').value.trim();
          const amt = parseFloat(o.querySelector('#bf-amt').value);
          if (!cat || !amt) { Notifications.error('All fields required'); return; }
          await DB.put('budgets', { id: Utils.uid(), category: cat, amount: amt, createdAt: new Date().toISOString() });
          Modal.close(); Notifications.success('Budget set'); onSave();
        }}
      ]
    });
  }
})();
