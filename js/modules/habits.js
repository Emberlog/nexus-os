/* js/modules/habits.js */
(function () {
  'use strict';

  function computeStreak(dateSet, today) {
    var streak = 0;
    var cur = today;
    while (dateSet[cur]) {
      streak++;
      cur = Utils.addDays(cur, -1);
    }
    return streak;
  }

  function openHabitModal(habit) {
    var isEdit = Boolean(habit);
    var h = habit || { name: '', description: '', category: '' };
    var body = '<div class="field"><label for="h-name">Habit Name</label><input class="input" id="h-name" value="' + Utils.escapeHtml(h.name) + '" placeholder="Morning walk, Read 20 pages..."></div>'
      + '<div class="field"><label for="h-desc">Description</label><textarea class="textarea" id="h-desc" placeholder="Why this habit matters...">' + Utils.escapeHtml(h.description || '') + '</textarea></div>'
      + '<div class="field"><label for="h-cat">Category</label><input class="input" id="h-cat" value="' + Utils.escapeHtml(h.category || '') + '" placeholder="Health, Focus, Learning..."></div>';

    Modal.open({
      title: isEdit ? 'Edit Habit' : 'New Habit',
      body: body,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: isEdit ? 'Save' : 'Create Habit',
          variant: 'primary',
          onClick: function (el, close) {
            var name = el.querySelector('#h-name').value.trim();
            if (!name) { Notifications.error('Habit name is required'); return; }
            DB.put('habits', {
              id: isEdit ? h.id : Utils.uid('habit'),
              name: name,
              description: el.querySelector('#h-desc').value.trim(),
              category: el.querySelector('#h-cat').value.trim(),
              createdAt: isEdit ? h.createdAt : new Date().toISOString()
            }).then(function () {
              close();
              Notifications.success(isEdit ? 'Habit updated' : 'Habit created');
              Router.render();
            }).catch(function (err) { Notifications.error(err.message); });
          }
        }
      ]
    });
  }

  function render(container) {
    var today = Utils.todayStr();
    var days30 = [];
    for (var i = 29; i >= 0; i--) days30.push(Utils.addDays(today, -i));

    return Promise.all([DB.getAll('habits'), DB.getAll('habit_logs')]).then(function (res) {
      var habits = res[0];
      var logs = res[1];
      var logMap = {};
      logs.forEach(function (l) {
        if (!logMap[l.habitId]) logMap[l.habitId] = {};
        logMap[l.habitId][l.date] = l;
      });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head">'
        + '<div><h2>Habits</h2><p class="page-sub">Daily check-ins, streaks, and 30-day consistency.</p></div>'
        + '<button type="button" class="btn btn-primary" id="new-habit-btn">' + Utils.icon('plus') + '<span>New Habit</span></button>'
        + '</div>'
        + (habits.length
          ? '<div class="grid-2">' + habits.map(function (h) {
              var dates = logMap[h.id] || {};
              var checkedToday = Boolean(dates[today]);
              var streak = computeStreak(dates, today);
              var total = Object.keys(dates).length;
              var cells = days30.map(function (d) {
                var cls = 'habit-cell' + (dates[d] ? ' done' : '') + (d === today ? ' today' : '');
                return '<div class="' + cls + '" title="' + Utils.escapeHtml(d) + (dates[d] ? ' (Completed)' : '') + '"></div>';
              }).join('');
              return '<div class="card">'
                + '<div class="row-between">'
                + '<div><div style="font-weight:600;font-size:15px">' + Utils.escapeHtml(h.name) + '</div>'
                + (h.category ? '<span class="badge" style="margin-top:4px">' + Utils.escapeHtml(h.category) + '</span>' : '')
                + '</div>'
                + '<div class="row">'
                + '<button type="button" class="btn btn-sm ' + (checkedToday ? 'btn-primary' : '') + '" data-checkin="' + Utils.escapeHtml(h.id) + '">'
                + (checkedToday ? Utils.icon('check') + '<span>Done Today</span>' : '<span>Check In</span>') + '</button>'
                + '<button type="button" class="icon-btn" data-edit="' + Utils.escapeHtml(h.id) + '" aria-label="Edit habit">' + Utils.icon('edit') + '</button>'
                + '<button type="button" class="icon-btn" data-del="' + Utils.escapeHtml(h.id) + '" aria-label="Delete habit">' + Utils.icon('trash') + '</button>'
                + '</div></div>'
                + (h.description ? '<p class="muted" style="font-size:12px;margin-top:8px">' + Utils.escapeHtml(h.description) + '</p>' : '')
                + '<div class="row" style="margin-top:10px;gap:14px;font-size:12px">'
                + '<span><strong>' + streak + '</strong> <span class="muted">day streak</span></span>'
                + '<span><strong>' + total + '</strong> <span class="muted">total check-ins</span></span>'
                + '</div>'
                + '<div class="habit-grid" aria-label="Last 30 days">' + cells + '</div>'
                + '</div>';
            }).join('') + '</div>'
          : '<div class="card"><div class="empty-state">' + Utils.icon('repeat') + '<h3>No habits tracked</h3><p>Add a daily habit to start building streaks and 30-day heatmaps.</p></div></div>')
        + '</div>';

      var byId = {};
      habits.forEach(function (h) { byId[h.id] = h; });

      document.getElementById('new-habit-btn').addEventListener('click', function () { openHabitModal(null); });

      container.querySelectorAll('[data-checkin]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var hid = btn.getAttribute('data-checkin');
          var existing = logMap[hid] && logMap[hid][today];
          var op = existing
            ? DB.remove('habit_logs', existing.id)
            : DB.put('habit_logs', { id: hid + '_' + today, habitId: hid, date: today, createdAt: new Date().toISOString() });
          op.then(function () {
            Notifications.success(existing ? 'Check-in removed' : 'Checked in for today');
            Router.render();
          }).catch(function (err) { Notifications.error(err.message); });
        });
      });

      container.querySelectorAll('[data-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () { openHabitModal(byId[btn.getAttribute('data-edit')]); });
      });

      container.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var h = byId[btn.getAttribute('data-del')];
          if (!h) return;
          Modal.confirm('Delete habit', 'Delete "' + h.name + '" and its check-in history?', function () {
            var related = logs.filter(function (l) { return l.habitId === h.id; });
            Promise.all([DB.remove('habits', h.id)].concat(related.map(function (l) { return DB.remove('habit_logs', l.id); })))
              .then(function () { Notifications.info('Habit deleted'); Router.render(); })
              .catch(function (err) { Notifications.error(err.message); });
          }, 'Delete');
        });
      });
    });
  }

  window.HabitsModule = { openCreate: function () { openHabitModal(null); } };
  Router.register('habits', { title: 'Habits', icon: 'repeat', render: render });
})();
