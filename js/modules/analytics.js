(function () {
  Router.register('analytics', { title: 'Analytics', render: renderAnalytics });

  async function renderAnalytics(root) {
    const [tasks, habits, logs, goals, sessions, projects] = await Promise.all([
      DB.getAll('tasks'), DB.getAll('habits'), DB.getAll('habit_logs'),
      DB.getAll('goals'), DB.getAll('sessions'), DB.getAll('projects')
    ]);

    // Task completion over last 14 days
    const taskDays = lastNDays(14).map((d) => ({
      label: d.slice(5),
      value: tasks.filter((t) => t.completedAt && t.completedAt.slice(0, 10) === d).length
    }));

    // Habit consistency (last 7 days)
    const last7 = lastNDays(7);
    const habitStats = habits.map((h) => {
      const done = last7.filter((d) => logs.some((l) => l.habitId === h.id && l.date === d)).length;
      return { label: h.name, value: done, max: 7 };
    });

    // Study sessions last 7 days (minutes)
    const studyDays = last7.map((d) => ({
      label: d.slice(5),
      value: sessions.filter((s) => s.date === d).reduce((sum, s) => sum + (s.duration || 0), 0)
    }));

    const hasTasks = taskDays.some((d) => d.value > 0);
    const hasStudy = studyDays.some((d) => d.value > 0);
    const hasGoals = goals.length > 0;
    const hasProjects = projects.length > 0;
    const hasHabits = habitStats.length > 0;

    root.innerHTML =
      '<div class="page-header"><div><h2>Analytics Center</h2><p>Reports based on your real stored data.</p></div></div>' +

      '<div class="grid grid-2">' +
        '<div class="chart-wrap">' +
          '<div class="card-head"><h3>Task Completions (14 days)</h3></div>' +
          (hasTasks ? svgBars(taskDays, 'tasks') : emptyMsg('Complete some tasks to see trends.')) +
        '</div>' +
        '<div class="chart-wrap">' +
          '<div class="card-head"><h3>Study Activity (7 days, minutes)</h3></div>' +
          (hasStudy ? svgBars(studyDays, 'min') : emptyMsg('Log study sessions to see activity.')) +
        '</div>' +
      '</div>' +

      '<div class="grid grid-2" style="margin-top:var(--space-4);">' +
        '<div class="chart-wrap">' +
          '<div class="card-head"><h3>Habit Consistency (last 7 days)</h3></div>' +
          (hasHabits && habitStats.some((h) => h.value > 0) ? svgBars(habitStats, '/7') : emptyMsg('Check in on habits to see stats.')) +
        '</div>' +
        '<div class="chart-wrap">' +
          '<div class="card-head"><h3>Goal Progress</h3></div>' +
          (hasGoals
            ? '<div class="list">' + goals.map((g) =>
                '<div class="list-item" style="flex-direction:column;align-items:stretch;gap:6px;">' +
                  '<div style="display:flex;justify-content:space-between;font-size:13px;">' +
                    '<span>' + Utils.escapeHtml(g.title) + '</span>' +
                    '<span class="muted">' + (g.progress || 0) + '%</span>' +
                  '</div>' +
                  '<div class="progress-bar"><div class="progress-fill" style="width:' + (g.progress || 0) + '%"></div></div>' +
                '</div>'
              ).join('') + '</div>'
            : emptyMsg('Add goals to see progress.')) +
        '</div>' +
      '</div>' +

      (hasProjects ? '<div class="chart-wrap" style="margin-top:var(--space-4);">' +
        '<div class="card-head"><h3>Project Progress</h3></div>' +
        '<div class="list">' + projects.map((p) =>
          '<div class="list-item" style="flex-direction:column;align-items:stretch;gap:6px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:13px;">' +
              '<span>' + Utils.escapeHtml(p.name) + '</span>' +
              '<span class="muted">' + (p.progress || 0) + '%</span>' +
            '</div>' +
            '<div class="progress-bar"><div class="progress-fill" style="width:' + (p.progress || 0) + '%"></div></div>' +
          '</div>'
        ).join('') + '</div>' +
      '</div>' : '');
  }

  function emptyMsg(txt) { return '<div class="muted" style="font-size:13px;padding:16px 0;">' + Utils.escapeHtml(txt) + '</div>'; }

  function lastNDays(n) {
    const out = [];
    const d = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const dt = new Date(d); dt.setDate(dt.getDate() - i);
      out.push(dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'));
    }
    return out;
  }

  function svgBars(items, suffix) {
    const max = Math.max(...items.map((i) => i.value), 1);
    const w = 36, gap = 8, h = 130;
    const totalW = Math.max(items.length * (w + gap), 200);
    return '<svg class="chart-svg" viewBox="0 0 ' + totalW + ' 160" preserveAspectRatio="xMidYMid meet">' +
      items.map((it, i) => {
        const barH = (it.value / max) * h;
        const x = i * (w + gap) + 4;
        return '<rect class="bar" x="' + x + '" y="' + (h - barH) + '" width="' + w + '" height="' + barH + '" rx="3"></rect>' +
          (it.value > 0 ? '<text class="value" x="' + (x + w / 2) + '" y="' + (h - barH - 4) + '" text-anchor="middle">' + it.value + '</text>' : '') +
          '<text class="label" x="' + (x + w / 2) + '" y="' + (h + 14) + '" text-anchor="middle">' + Utils.escapeHtml(it.label.slice(0, 6)) + '</text>';
      }).join('') + '</svg>';
  }
})();
