/* js/modules/finance.js */
(function () {
  'use strict';

  function fmtMoney(n) {
    var v = Number(n) || 0;
    return v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function openTxModal(tx) {
    var isEdit = Boolean(tx);
    var t = tx || { type: 'expense', amount: '', category: '', description: '', date: Utils.todayStr() };
    var body = '<div class="grid-2">'
      + '<div class="field"><label for="tx-type">Type</label><select class="select" id="tx-type">'
      + '<option value="expense"' + (t.type === 'expense' ? ' selected' : '') + '>Expense</option>'
      + '<option value="income"' + (t.type === 'income' ? ' selected' : '') + '>Income</option>'
      + '</select></div>'
      + '<div class="field"><label for="tx-amt">Amount</label><input type="number" step="0.01" min="0" class="input" id="tx-amt" value="' + Utils.escapeHtml(t.amount) + '" placeholder="0.00"></div>'
      + '</div>'
      + '<div class="grid-2">'
      + '<div class="field"><label for="tx-cat">Category</label><input class="input" id="tx-cat" value="' + Utils.escapeHtml(t.category || '') + '" placeholder="Food, Rent, Salary..."></div>'
      + '<div class="field"><label for="tx-date">Date</label><input type="date" class="input" id="tx-date" value="' + Utils.escapeHtml(t.date || Utils.todayStr()) + '"></div>'
      + '</div>'
      + '<div class="field"><label for="tx-desc">Description</label><input class="input" id="tx-desc" value="' + Utils.escapeHtml(t.description || '') + '" placeholder="Optional note"></div>';

    Modal.open({
      title: isEdit ? 'Edit Transaction' : 'New Transaction',
      body: body,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: isEdit ? 'Save' : 'Add Transaction',
          variant: 'primary',
          onClick: function (el, close) {
            var amount = Number(el.querySelector('#tx-amt').value);
            var category = el.querySelector('#tx-cat').value.trim() || 'General';
            if (!amount || amount <= 0) { Notifications.error('Enter a valid amount'); return; }
            DB.put('transactions', {
              id: isEdit ? t.id : Utils.uid('tx'),
              type: el.querySelector('#tx-type').value,
              amount: amount,
              category: category,
              description: el.querySelector('#tx-desc').value.trim(),
              date: el.querySelector('#tx-date').value || Utils.todayStr(),
              createdAt: isEdit ? t.createdAt : new Date().toISOString()
            }).then(function () {
              close();
              Notifications.success(isEdit ? 'Transaction updated' : 'Transaction added');
              Router.render();
            }).catch(function (err) { Notifications.error(err.message); });
          }
        }
      ]
    });
  }

  function openBudgetModal(budget) {
    var isEdit = Boolean(budget);
    var b = budget || { category: '', limit: '' };
    var body = '<div class="field"><label for="b-cat">Category</label><input class="input" id="b-cat" value="' + Utils.escapeHtml(b.category) + '" placeholder="Food, Transport..."></div>'
      + '<div class="field"><label for="b-lim">Monthly Limit</label><input type="number" step="0.01" min="1" class="input" id="b-lim" value="' + Utils.escapeHtml(b.limit) + '" placeholder="500"></div>';

    Modal.open({
      title: isEdit ? 'Edit Budget' : 'New Monthly Budget',
      body: body,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: 'Save Budget',
          variant: 'primary',
          onClick: function (el, close) {
            var category = el.querySelector('#b-cat').value.trim();
            var limit = Number(el.querySelector('#b-lim').value);
            if (!category || !limit || limit <= 0) { Notifications.error('Category and valid limit required'); return; }
            DB.put('budgets', {
              id: isEdit ? b.id : Utils.uid('bud'),
              category: category,
              limit: limit,
              createdAt: isEdit ? b.createdAt : new Date().toISOString()
            }).then(function () {
              close();
              Notifications.success('Budget saved');
              Router.render();
            }).catch(function (err) { Notifications.error(err.message); });
          }
        }
      ]
    });
  }

  function render(container) {
    var monthPrefix = Utils.todayStr().slice(0, 7);
    return Promise.all([DB.getAll('transactions'), DB.getAll('budgets')]).then(function (res) {
      var txs = res[0].sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
      var budgets = res[1];
      var monthTxs = txs.filter(function (t) { return String(t.date || '').slice(0, 7) === monthPrefix; });

      var income = 0, expense = 0;
      var byCat = {};
      monthTxs.forEach(function (t) {
        var amt = Number(t.amount) || 0;
        if (t.type === 'income') income += amt;
        else {
          expense += amt;
          var cat = t.category || 'General';
          byCat[cat] = (byCat[cat] || 0) + amt;
        }
      });
      var balance = income - expense;

      var chartItems = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; }).slice(0, 8).map(function (c) {
        return { label: c.slice(0, 10), value: Math.round(byCat[c]) };
      });

      var txById = {};
      txs.forEach(function (t) { txById[t.id] = t; });
      var budById = {};
      budgets.forEach(function (b) { budById[b.id] = b; });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head">'
        + '<div><h2>Finance Tracker</h2><p class="page-sub">Local cashflow and budgets for ' + Utils.escapeHtml(monthPrefix) + '.</p></div>'
        + '<div class="row">'
        + '<button type="button" class="btn" id="new-bud-btn">' + Utils.icon('plus') + '<span>New Budget</span></button>'
        + '<button type="button" class="btn btn-primary" id="new-tx-btn">' + Utils.icon('plus') + '<span>Add Transaction</span></button>'
        + '</div></div>'

        + '<section class="grid-3">'
        + '<div class="stat-card"><span class="stat-label">Monthly Income</span><span class="stat-value text-success">' + fmtMoney(income) + '</span><span class="stat-meta">' + monthPrefix + '</span></div>'
        + '<div class="stat-card"><span class="stat-label">Monthly Expenses</span><span class="stat-value text-danger">' + fmtMoney(expense) + '</span><span class="stat-meta">' + monthPrefix + '</span></div>'
        + '<div class="stat-card"><span class="stat-label">Net Balance</span><span class="stat-value">' + fmtMoney(balance) + '</span><span class="stat-meta">Income minus expenses</span></div>'
        + '</section>'

        + '<section class="grid-2">'
        + '<div class="card">'
        + '<div class="card-head"><h3 class="card-title">Spending by Category (This Month)</h3></div>'
        + (chartItems.length
          ? Utils.renderBarChart(chartItems, { ariaLabel: 'Monthly spending by category' })
          : '<div class="empty-state">' + Utils.icon('chart') + '<h3>No expenses this month</h3><p>Add an expense transaction to visualize category spending.</p></div>')
        + '</div>'

        + '<div class="card">'
        + '<div class="card-head"><h3 class="card-title">Monthly Budgets</h3></div>'
        + (budgets.length
          ? '<div class="stack" style="gap:10px">' + budgets.map(function (b) {
              var spent = byCat[b.category] || 0;
              var pct = Math.min(100, Math.round((spent / Math.max(1, b.limit)) * 100));
              var barCls = spent > b.limit ? 'danger' : pct >= 80 ? 'warn' : '';
              return '<div>'
                + '<div class="row-between" style="font-size:12px;margin-bottom:4px">'
                + '<strong>' + Utils.escapeHtml(b.category) + '</strong>'
                + '<span class="row" style="gap:6px"><span class="muted">' + fmtMoney(spent) + ' / ' + fmtMoney(b.limit) + '</span>'
                + '<button type="button" class="icon-btn" style="width:24px;height:24px" data-edit-bud="' + Utils.escapeHtml(b.id) + '" aria-label="Edit budget">' + Utils.icon('edit') + '</button>'
                + '<button type="button" class="icon-btn" style="width:24px;height:24px" data-del-bud="' + Utils.escapeHtml(b.id) + '" aria-label="Delete budget">' + Utils.icon('trash') + '</button></span>'
                + '</div>'
                + '<div class="progress"><div class="progress-bar ' + barCls + '" style="width:' + pct + '%"></div></div>'
                + '</div>';
            }).join('') + '</div>'
          : '<div class="empty-state">' + Utils.icon('wallet') + '<h3>No budgets set</h3><p>Create category limits to monitor monthly spending.</p></div>')
        + '</div>'
        + '</section>'

        + '<section class="card">'
        + '<div class="card-head"><h3 class="card-title">Recent Transactions</h3></div>'
        + (txs.length
          ? '<div class="stack" style="gap:8px">' + txs.slice(0, 30).map(function (t) {
              var sign = t.type === 'income' ? '+' : '-';
              var cls = t.type === 'income' ? 'text-success' : 'text-danger';
              return '<div class="list-item">'
                + '<div style="min-width:0;flex:1">'
                + '<div class="row" style="gap:8px"><strong>' + Utils.escapeHtml(t.category || 'General') + '</strong>'
                + (t.description ? '<span class="muted" style="font-size:12px">' + Utils.escapeHtml(t.description) + '</span>' : '') + '</div>'
                + '<div class="text-muted" style="font-size:11px">' + Utils.escapeHtml(Utils.formatDate(t.date)) + '</div>'
                + '</div>'
                + '<div class="row">'
                + '<strong class="' + cls + '">' + sign + fmtMoney(t.amount) + '</strong>'
                + '<button type="button" class="icon-btn" data-edit-tx="' + Utils.escapeHtml(t.id) + '" aria-label="Edit transaction">' + Utils.icon('edit') + '</button>'
                + '<button type="button" class="icon-btn" data-del-tx="' + Utils.escapeHtml(t.id) + '" aria-label="Delete transaction">' + Utils.icon('trash') + '</button>'
                + '</div></div>';
            }).join('') + '</div>'
          : '<div class="empty-state">' + Utils.icon('wallet') + '<h3>No transactions yet</h3><p>Record income or expenses to track your finances locally.</p></div>')
        + '</section>'
        + '</div>';

      document.getElementById('new-tx-btn').addEventListener('click', function () { openTxModal(null); });
      document.getElementById('new-bud-btn').addEventListener('click', function () { openBudgetModal(null); });
      container.querySelectorAll('[data-edit-tx]').forEach(function (b) {
        b.addEventListener('click', function () { openTxModal(txById[b.getAttribute('data-edit-tx')]); });
      });
      container.querySelectorAll('[data-del-tx]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del-tx');
          Modal.confirm('Delete transaction', 'Remove this transaction permanently?', function () {
            DB.remove('transactions', id).then(function () { Notifications.info('Transaction deleted'); Router.render(); });
          }, 'Delete');
        });
      });
      container.querySelectorAll('[data-edit-bud]').forEach(function (b) {
        b.addEventListener('click', function () { openBudgetModal(budById[b.getAttribute('data-edit-bud')]); });
      });
      container.querySelectorAll('[data-del-bud]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del-bud');
          Modal.confirm('Delete budget', 'Remove this monthly budget?', function () {
            DB.remove('budgets', id).then(function () { Notifications.info('Budget deleted'); Router.render(); });
          }, 'Delete');
        });
      });
    });
  }

  Router.register('finance', { title: 'Finance', icon: 'wallet', render: render });
})();
