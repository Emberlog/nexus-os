/* js/modules/goals.js */
(function () {
  'use strict';

  function goalProgress(g) {
    var ms = Array.isArray(g.milestones) ? g.milestones : [];
    if (!ms.length) return g.status === 'completed' ? 100 : 0;
    var done = ms.filter(function (m) { return m.done; }).length;
    return Math.round((done / ms.length) * 100);
  }

  function openGoalModal(goal) {
    var isEdit = Boolean(goal);
    var g = goal || { title: '', description: '', targetDate: '', category: '', status: 'active', milestones: [] };
    var msLines = (g.milestones || []).map(function (m) { return m.title; }).join('\n');

    var body = '<div class="field"><label for="g-title">Goal Title</label><input class="input" id="g-title" value="' + Utils.escapeHtml(g.title) + '" placeholder="Ship personal OS v1..."></div>'
      + '<div class="field"><label for="g-desc">Description</label><textarea class="textarea" id="g-desc">' + Utils.escapeHtml(g.description || '') + '</textarea></div>'
      + '<div class="grid-3">'
      + '<div class="field"><label for="g-date">Target Date</label><input type="date" class="input" id="g-date" value="' + Utils.escapeHtml(g.targetDate || '') + '"></div>'
      + '<div class="field"><label for="g-cat">Category</label><input class="input" id="g-cat" value="' + Utils.escapeHtml(g.category || '') + '" placeholder="Career, Health..."></div>'
      + '<div class="field"><label for="g-status">Status</label><select class="select" id="g-status">'
      + ['active', 'paused', 'completed', 'abandoned'].map(function (s) {
          return '<option value="' + s + '"' + (g.status === s ? ' selected' : '') + '>' + s.charAt(0).toUpperCase() + s.slice(1) + '</option>';
        }).join('')
      + '</select></div>'
      + '</div>'
      + '<div class="field"><label for="g-ms">Milestones (one per line)</label><textarea class="textarea" id="g-ms" placeholder="Define scope\nBuild MVP\nTest & ship">' + Utils.escapeHtml(msLines) + '</textarea></div>';

    Modal.open({
      title: isEdit ? 'Edit Goal' : 'New Goal',
      body: body,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: isEdit ? 'Save' : 'Create Goal',
          variant: 'primary',
          onClick: function (el, close) {
            var title = el.querySelector('#g-title').value.trim();
            if (!title) { Notifications.error('Goal title is required'); return; }
            var oldDone = {};
            (g.milestones || []).forEach(function (m) { oldDone[m.title] = Boolean(m.done); });
            var milestones = el.querySelector('#g-ms').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (line) {
              return { id: Utils.uid('ms'), title: line, done: Boolean(oldDone[line]) };
            });

            DB.put('goals', {
              id: isEdit ? g.id : Utils.uid('goal'),
              title: title,
              description: el.querySelector('#g-desc').value.trim(),
              targetDate: el.querySelector('#g-date').value,
              category: el.querySelector('#g-cat').value.trim(),
              status: el.querySelector('#g-status').value,
              milestones: milestones,
              createdAt: isEdit ? g.createdAt : new Date().toISOString()
            }).then(function () {
              close();
              Notifications.success(isEdit ? 'Goal updated' : 'Goal created');
              Router.render();
            }).catch(function (err) { Notifications.error(err.message); });
          }
        }
      ]
    });
  }

  function render(container) {
    return DB.getAll('goals').then(function (goals) {
      goals.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      var byId = {};
      goals.forEach(function (g) { byId[g.id] = g; });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head">'
        + '<div><h2>Goals</h2><p class="page-sub">Track long-term outcomes with live milestone progress.</p></div>'
        + '<button type="button" class="btn btn-primary" id="new-goal-btn">' + Utils.icon('plus') + '<span>New Goal</span></button>'
        + '</div>'
        + (goals.length
          ? '<div class="grid-2">' + goals.map(function (g) {
              var pct = goalProgress(g);
              var msHtml = (g.milestones || []).map(function (m, idx) {
                return '<button type="button" class="list-item" style="width:100%;text-align:left;padding:8px 10px" data-goal="' + Utils.escapeHtml(g.id) + '" data-ms="' + idx + '">'
                  + '<span class="row" style="gap:8px">'
                  + '<span class="checkbox' + (m.done ? ' checked' : '') + '">' + (m.done ? Utils.icon('check') : '') + '</span>'
                  + '<span class="' + (m.done ? 'task-done-title' : '') + '">' + Utils.escapeHtml(m.title) + '</span>'
                  + '</span></button>';
              }).join('');
              return '<div class="card">'
                + '<div class="row-between">'
                + '<div><div style="font-weight:600;font-size:15px">' + Utils.escapeHtml(g.title) + '</div>'
                + '<div class="row" style="margin-top:4px;gap:6px">'
                + '<span class="badge">' + Utils.escapeHtml(g.status || 'active') + '</span>'
                + (g.category ? '<span class="badge">' + Utils.escapeHtml(g.category) + '</span>' : '')
                + (g.targetDate ? '<span class="text-muted" style="font-size:11px">Target: ' + Utils.escapeHtml(Utils.formatDate(g.targetDate)) + '</span>' : '')
                + '</div></div>'
                + '<div class="row">'
                + '<button type="button" class="icon-btn" data-edit="' + Utils.escapeHtml(g.id) + '" aria-label="Edit goal">' + Utils.icon('edit') + '</button>'
                + '<button type="button" class="icon-btn" data-del="' + Utils.escapeHtml(g.id) + '" aria-label="Delete goal">' + Utils.icon('trash') + '</button>'
                + '</div></div>'
                + (g.description ? '<p class="muted" style="font-size:12px;margin-top:8px">' + Utils.escapeHtml(g.description) + '</p>' : '')
                + '<div style="margin-top:12px">'
                + '<div class="row-between" style="font-size:12px;margin-bottom:6px"><span class="muted">Progress</span><strong>' + pct + '%</strong></div>'
                + '<div class="progress"><div class="progress-bar' + (pct === 100 ? ' success' : '') + '" style="width:' + pct + '%"></div></div>'
                + '</div>'
                + (msHtml ? '<div class="stack" style="gap:6px;margin-top:12px">' + msHtml + '</div>' : '')
                + '</div>';
            }).join('') + '</div>'
          : '<div class="card"><div class="empty-state">' + Utils.icon('target') + '<h3>No goals yet</h3><p>Define your key goals and break them into checkable milestones.</p></div></div>')
        + '</div>';

      document.getElementById('new-goal-btn').addEventListener('click', function () { openGoalModal(null); });
      container.querySelectorAll('[data-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () { openGoalModal(byId[btn.getAttribute('data-edit')]); });
      });
      container.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var g = byId[btn.getAttribute('data-del')];
          if (!g) return;
          Modal.confirm('Delete goal', 'Delete "' + g.title + '"?', function () {
            DB.remove('goals', g.id).then(function () { Notifications.info('Goal deleted'); Router.render(); });
          }, 'Delete');
        });
      });
      container.querySelectorAll('[data-ms]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var g = byId[btn.getAttribute('data-goal')];
          var idx = Number(btn.getAttribute('data-ms'));
          if (!g || !g.milestones || !g.milestones[idx]) return;
          g.milestones[idx].done = !g.milestones[idx].done;
          DB.put('goals', g).then(function () { Router.render(); }).catch(function (err) { Notifications.error(err.message); });
        });
      });
    });
  }

  window.GoalsModule = { openCreate: function () { openGoalModal(null); }, progress: goalProgress };
  Router.register('goals', { title: 'Goals', icon: 'target', render: render });
})();
