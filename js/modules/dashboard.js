/* ============ Command Center / Dashboard ============ */
(function () {
  Router.register('dashboard', {
    title: 'Overview',
    render: renderDashboard
  });

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return 'Good night';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 22) return 'Good evening';
    return 'Good night';
  }

  async function renderDashboard(root) {
    const [tasks, notes, goals, habits] = await Promise.all([
      DB.getAll('tasks'),
      DB.getAll('notes'),
      DB.getAll('goals'),
      DB.getAll('habits')
    ]);

    const today = Utils.todayStr();
    const todaysTasks = tasks.filter((t) => t.dueDate === today);
    const pendingTasks = tasks.filter((t) => !t.completed);
    const completedTasks = tasks.filter((t) => t.completed);
    const activeGoals = goals.filter((g) => g.status !== 'completed');
    const recentNotes = notes
      .slice()
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 5);

    const now = new Date();
    const dateStr = now.toLocaleDateString(undefined, {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    root.innerHTML =
      '<div class="greeting fade-in">' +
        '<h2>' + greeting() + '</h2>' +
        '<div class="greeting-meta">' +
          '<span>' + Utils.escapeHtml(dateStr) + '</span>' +
          '<span>•</span>' +
          '<span class="greeting-clock" id="live-clock"></span>' +
        '</div>' +
      '</div>' +

      '<div class="capture-bar" style="margin-bottom: var(--space-5);">' +
        '<input id="dash-capture-input" placeholder="Quick capture — type a note and press Enter…" autocomplete="off">' +
        '<button class="btn btn-primary btn-sm" id="dash-capture-btn">' +
          Utils.icon('plus') + 'Add' +
        '</button>' +
      '</div>' +

      '<div class="grid grid-4" style="margin-bottom: var(--space-5);">' +
        statCard('check-square', 'Pending Tasks', pendingTasks.length, completedTasks.length + ' completed') +
        statCard('repeat', 'Habits', habits.length, habits.length ? 'Track in Habits' : 'No habits yet') +
        statCard('target', 'Active Goals', activeGoals.length, goals.length + ' total') +
        statCard('calendar', 'Tasks Today', todaysTasks.length, today) +
      '</div>' +

      '<div class="grid grid-2">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<h3>Recent Notes</h3>' +
            '<a class="btn btn-ghost btn-sm" href="#/capture">Open Capture</a>' +
          '</div>' +
          (recentNotes.length
            ? '<div class="list">' + recentNotes.map((n) =>
                '<div class="list-item">' +
                  Utils.icon('edit') +
                  '<span class="list-item-text">' + Utils.escapeHtml(n.text || '') + '</span>' +
                  '<span class="list-item-meta">' + Utils.escapeHtml(Utils.formatDate(n.createdAt)) + '</span>' +
                '</div>'
              ).join('') + '</div>'
            : '<div class="muted" style="font-size:13px;padding:var(--space-4) 0;">No notes yet. Use the capture bar above.</div>') +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><h3>Quick Actions</h3></div>' +
          '<div class="list">' +
            quickAction('check-square', 'New Task', '#/tasks') +
            quickAction('target', 'New Goal', '#/goals') +
            quickAction('repeat', 'New Habit', '#/habits') +
            quickAction('calendar', 'New Event', '#/calendar') +
          '</div>' +
        '</div>' +
      '</div>';

    // Live clock
    const clockEl = document.getElementById('live-clock');
    function updateClock() {
      if (!clockEl || !document.body.contains(clockEl)) return false;
      clockEl.textContent = new Date().toLocaleTimeString(undefined, {
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
      return true;
    }
    updateClock();
    const interval = setInterval(() => {
      if (!updateClock()) clearInterval(interval);
    }, 1000);

    // Quick capture wiring
    const input = document.getElementById('dash-capture-input');
    const btn = document.getElementById('dash-capture-btn');
    async function addNote() {
      const text = input.value.trim();
      if (!text) return;
      await DB.put('notes', {
        id: Utils.uid(),
        text,
        createdAt: new Date().toISOString()
      });
      input.value = '';
      Notifications.success('Note saved');
      renderDashboard(root);
    }
    btn.addEventListener('click', addNote);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addNote();
    });
  }

  function statCard(iconName, label, value, sub) {
    return (
      '<div class="stat">' +
        '<div class="stat-top">' +
          '<span class="stat-label">' + Utils.escapeHtml(label) + '</span>' +
          Utils.icon(iconName) +
        '</div>' +
        '<div class="stat-value">' + Utils.escapeHtml(String(value)) + '</div>' +
        '<div class="stat-sub">' + Utils.escapeHtml(sub || '') + '</div>' +
      '</div>'
    );
  }

  function quickAction(iconName, label, href) {
    return (
      '<a class="list-item" href="' + href + '">' +
        Utils.icon(iconName) +
        '<span class="list-item-text">' + Utils.escapeHtml(label) + '</span>' +
        Utils.icon('arrow-right') +
      '</a>'
    );
  }
})();
