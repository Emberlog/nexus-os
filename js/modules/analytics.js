/* js/modules/analytics.js */
(function () {
  'use strict';

  function lastNDays(n) {
    var today = Utils.todayStr();
    var out = [];
    for (var i = n - 1; i >= 0; i--) out.push(Utils.addDays(today, -i));
    return out;
  }

  function render(container) {
    return Promise.all([
      DB.getAll('tasks'),
      DB.getAll('sessions'),
      DB.getAll('habit_logs'),
      DB.getAll('goals'),
      DB.getAll('projects')
    ]).then(function (res) {
      var tasks = res[0];
      var sessions = res[1];
      var logs = res[2];
      var goals = res[3];
      var projects = res[4];

      var days14 = lastNDays(14);
      var days7 = lastNDays(7);

      var taskCounts = {};
      tasks.forEach(function (t) {
        if (t.status === 'done' && t.completedAt) {
          var d = String(t.completedAt).slice(0, 10);
          taskCounts[d] = (taskCounts[d] || 0) + 1;
        }
      });
      var taskSeries = days14.map(function (d) { return { label: d.slice(5), value: taskCounts[d] || 0 }; });
      var hasTaskData = taskSeries.some(function (x) { return x.value > 0; });

      var studyMins = {};
      sessions.forEach(function (s) {
        var d = String(s.date || '').slice(0, 10);
        studyMins[d] = (studyMins[d] || 0) + (Number(s.duration) || 0);
      });
      var studySeries = days7.map(function (d) { return { label: d.slice(5), value: studyMins[d] || 0 }; });
      var hasStudyData = studySeries.some(function (x) { return x.value > 0; });

      var habitCounts = {};
      logs.forEach(function (l) {
        habitCounts[l.date] = (habitCounts[l.date] || 0) + 1;
      });
      var habitSeries = days7.map(function (d) { return { label: d.slice(5), value: habitCounts[d] || 0, color: '#4ADE80' }; });
      var hasHabitData = habitSeries.some(function (x) { return x.value > 0; });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head"><div><h2>Analytics Center</h2><p class="page-sub">Honest trends computed directly from your local data.</p></div></div>'

        + '<section class="card">'
        + '<div class="card-head"><h3 class="card-title">Task Completions (Last 14 Days)</h3></div>'
        + (hasTaskData
          ? Utils.renderBarChart(taskSeries, { ariaLabel: 'Task completions last 14 days' })
          : '<div class="empty-state">' + Utils.icon('check-square') + '<h3>Not enough data yet</h3><p>Complete some tasks to see trends.</p></div>')
        + '</section>'

        + '<section class="grid-2">'
        + '<div class="card">'
        + '<div class="card-head"><h3 class="card-title">Study Activity (Last 7 Days, Minutes)</h3></div>'
        + (hasStudyData
          ? Utils.renderBarChart(studySeries, { unit: 'm', ariaLabel: 'Study minutes last 7 days' })
          : '<div class="empty-state">' + Utils.icon('book') + '<h3>No study sessions logged</h3><p>Log study sessions in Learning Center to track minutes here.</p></div>')
        + '</div>'

        + '<div class="card">'
        + '<div class="card-head"><h3 class="card-title">Habit Consistency (Last 7 Days)</h3></div>'
        + (hasHabitData
          ? Utils.renderBarChart(habitSeries, { ariaLabel: 'Habit check-ins last 7 days' })
          : '<div class="empty-state">' + Utils.icon('repeat') + '<h3>No recent check-ins</h3><p>Check in on your habits daily to visualize consistency.</p></div>')
        + '</div>'
        + '</section>'

        + '<section class="grid-2">'
        + '<div class="card">'
        + '<div class="card-head"><h3 class="card-title">Goal Progress</h3></div>'
        + (goals.length
          ? '<div class="stack" style="gap:10px">' + goals.map(function (g) {
              var pct = window.GoalsModule ? window.GoalsModule.progress(g) : 0;
              return '<div><div class="row-between" style="font-size:12px;margin-bottom:4px"><span>' + Utils.escapeHtml(g.title) + '</span><strong>' + pct + '%</strong></div>'
                + '<div class="progress"><div class="progress-bar' + (pct === 100 ? ' success' : '') + '" style="width:' + pct + '%"></div></div></div>';
            }).join('') + '</div>'
          : '<div class="empty-state">' + Utils.icon('target') + '<h3>No goals tracked</h3><p>Add goals with milestones to track progress here.</p></div>')
        + '</div>'

        + '<div class="card">'
        + '<div class="card-head"><h3 class="card-title">Project Progress</h3></div>'
        + (projects.length
          ? '<div class="stack" style="gap:10px">' + projects.map(function (p) {
              var pct = window.ProjectsModule ? window.ProjectsModule.progress(p) : 0;
              return '<div><div class="row-between" style="font-size:12px;margin-bottom:4px"><span>' + Utils.escapeHtml(p.name) + '</span><strong>' + pct + '%</strong></div>'
                + '<div class="progress"><div class="progress-bar' + (pct === 100 ? ' success' : '') + '" style="width:' + pct + '%"></div></div></div>';
            }).join('') + '</div>'
          : '<div class="empty-state">' + Utils.icon('folder') + '<h3>No projects tracked</h3><p>Create projects with milestones to track delivery progress.</p></div>')
        + '</div>'
        + '</section>'
        + '</div>';
    });
  }

  Router.register('analytics', { title: 'Analytics', icon: 'chart', render: render });
})();
