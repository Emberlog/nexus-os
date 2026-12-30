/* js/modules/dashboard.js */
(function () {
  'use strict';

  function greetingText() {
    var h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function render(container) {
    var today = Utils.todayStr();
    return Promise.all([
      DB.getAll('tasks'),
      DB.getAll('habits'),
      DB.getAll('goals'),
      DB.getAll('notes')
    ]).then(function (res) {
      var tasks = res[0];
      var habits = res[1];
      var goals = res[2];
      var notes = res[3].sort(function (a, b) {
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });

      var pendingTasks = tasks.filter(function (t) { return t.status !== 'done'; });
      var tasksToday = pendingTasks.filter(function (t) { return t.dueDate === today; });
      var activeGoals = goals.filter(function (g) { return g.status === 'active'; });
      var recentNotes = notes.slice(0, 5);

      container.innerHTML = '<div class="stack">'
        + '<section class="card hero-clock">'
        + '<div>'
        + '<h2 style="font-size:22px;font-weight:600">' + Utils.escapeHtml(greetingText()) + '</h2>'
        + '<p class="clock-date" id="dash-date">' + Utils.escapeHtml(Utils.formatDate(new Date())) + '</p>'
        + '</div>'
        + '<div class="clock-time" id="dash-clock">' + Utils.escapeHtml(Utils.formatTime(new Date(), true)) + '</div>'
        + '</section>'

        + '<section class="card">'
        + '<form class="capture-bar" id="dash-capture-form">'
        + '<input type="text" class="input" id="dash-capture-input" placeholder="Quick capture a thought, idea, or note and press Enter..." autocomplete="off">'
        + '<button type="submit" class="btn btn-primary">' + Utils.icon('plus') + '<span>Save</span></button>'
        + '</form>'
        + '</section>'

        + '<section class="grid-4">'
        + '<div class="stat-card"><span class="stat-label">Pending Tasks</span><span class="stat-value">' + pendingTasks.length + '</span><span class="stat-meta">' + tasks.length + ' total</span></div>'
        + '<div class="stat-card"><span class="stat-label">Habits</span><span class="stat-value">' + habits.length + '</span><span class="stat-meta">Tracked daily</span></div>'
        + '<div class="stat-card"><span class="stat-label">Active Goals</span><span class="stat-value">' + activeGoals.length + '</span><span class="stat-meta">' + goals.length + ' total</span></div>'
        + '<div class="stat-card"><span class="stat-label">Tasks Today</span><span class="stat-value">' + tasksToday.length + '</span><span class="stat-meta">Due ' + Utils.escapeHtml(today) + '</span></div>'
        + '</section>'

        + '<section class="grid-2">'
        + '<div class="card">'
        + '<div class="card-head"><h3 class="card-title">Recent Notes</h3><a class="btn btn-ghost btn-sm" href="#/capture">View all</a></div>'
        + (recentNotes.length
          ? '<div class="stack" style="gap:8px">' + recentNotes.map(function (n) {
              return '<div class="list-item"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + Utils.escapeHtml(n.text) + '</span>'
                + '<span class="text-muted" style="font-size:11px;flex-shrink:0">' + Utils.escapeHtml(Utils.formatDate(n.createdAt)) + '</span></div>';
            }).join('') + '</div>'
          : '<div class="empty-state">' + Utils.icon('zap') + '<h3>No notes yet</h3><p>Use the quick capture bar above to jot down your first note.</p></div>')
        + '</div>'

        + '<div class="card">'
        + '<div class="card-head"><h3 class="card-title">Quick Actions</h3></div>'
        + '<div class="grid-2" style="gap:10px">'
        + '<button type="button" class="btn" id="qa-task">' + Utils.icon('check-square') + '<span>New Task</span></button>'
        + '<button type="button" class="btn" id="qa-goal">' + Utils.icon('target') + '<span>New Goal</span></button>'
        + '<button type="button" class="btn" id="qa-habit">' + Utils.icon('repeat') + '<span>New Habit</span></button>'
        + '<button type="button" class="btn" id="qa-event">' + Utils.icon('calendar') + '<span>New Event</span></button>'
        + '</div>'
        + '</div>'
        + '</section>'
        + '</div>';

      var form = document.getElementById('dash-capture-form');
      var input = document.getElementById('dash-capture-input');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var text = input.value.trim();
        if (!text) return;
        DB.put('notes', { id: Utils.uid('note'), text: text, createdAt: new Date().toISOString() })
          .then(function () {
            Notifications.success('Note saved');
            Router.render();
          })
          .catch(function (err) { Notifications.error(err.message); });
      });

      document.getElementById('qa-task').addEventListener('click', function () {
        Router.navigate('tasks');
        setTimeout(function () { if (window.TasksModule && window.TasksModule.openCreate) window.TasksModule.openCreate(); }, 60);
      });
      document.getElementById('qa-goal').addEventListener('click', function () {
        Router.navigate('goals');
        setTimeout(function () { if (window.GoalsModule && window.GoalsModule.openCreate) window.GoalsModule.openCreate(); }, 60);
      });
      document.getElementById('qa-habit').addEventListener('click', function () {
        Router.navigate('habits');
        setTimeout(function () { if (window.HabitsModule && window.HabitsModule.openCreate) window.HabitsModule.openCreate(); }, 60);
      });
      document.getElementById('qa-event').addEventListener('click', function () {
        Router.navigate('calendar');
        setTimeout(function () { if (window.CalendarModule && window.CalendarModule.openCreate) window.CalendarModule.openCreate(); }, 60);
      });

      var timer = setInterval(function () {
        var c = document.getElementById('dash-clock');
        var d = document.getElementById('dash-date');
        var now = new Date();
        if (c) c.textContent = Utils.formatTime(now, true);
        if (d) d.textContent = Utils.formatDate(now);
      }, 1000);

      return function () { clearInterval(timer); };
    });
  }

  Router.register('dashboard', { title: 'Overview', icon: 'home', render: render });
})();
