(function () {
  Router.register('habits', { title: 'Habits', render: renderHabits });

  async function renderHabits(root) {
    const [habits, logs] = await Promise.all([DB.getAll('habits'), DB.getAll('habit_logs')]);
    const today = Utils.todayStr();

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>Habits</h2><p>Track daily routines and build streaks.</p></div>' +
        '<button class="btn btn-primary" id="new-habit-btn">' + Utils.icon('plus') + 'New Habit</button>' +
      '</div>' +
      (habits.length
        ? '<div class="card"><div class="list">' + habits.map((h) => habitRow(h, logs, today)).join('') + '</div></div>'
        : '<div class="empty-state"><div class="empty-icon">' + Utils.icon('repeat') + '</div>' +
          '<h2>No habits yet</h2><p>Start tracking your daily routines.</p></div>');

    document.getElementById('new-habit-btn').addEventListener('click', () => openHabitForm(null, () => renderHabits(root)));

    root.querySelectorAll('[data-check]').forEach((b) => {
      b.addEventListener('click', async () => {
        const habitId = b.dataset.check;
        const existing = logs.find((l) => l.habitId === habitId && l.date === today);
        if (existing) await DB.remove('habit_logs', existing.id);
        else await DB.put('habit_logs', { id: Utils.uid(), habitId, date: today, createdAt: new Date().toISOString() });
        renderHabits(root);
      });
    });
    root.querySelectorAll('[data-edit-h]').forEach((b) => {
      b.addEventListener('click', async () => {
        const h = await DB.get('habits', b.dataset.editH);
        openHabitForm(h, () => renderHabits(root));
      });
    });
    root.querySelectorAll('[data-del-h]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Delete this habit and all its logs?')) return;
        await DB.remove('habits', b.dataset.delH);
        const allLogs = await DB.getAll('habit_logs');
        for (const l of allLogs) if (l.habitId === b.dataset.delH) await DB.remove('habit_logs', l.id);
        Notifications.info('Habit deleted');
        renderHabits(root);
      });
    });
  }

  function habitRow(h, logs, today) {
    const myLogs = logs.filter((l) => l.habitId === h.id);
    const doneToday = myLogs.some((l) => l.date === today);
    const streak = calculateStreak(myLogs);
    const last30 = lastNDays(30);
    const cells = last30.map((d) => {
      const done = myLogs.some((l) => l.date === d);
      return '<div class="habit-cell' + (done ? ' done' : '') + (d === today ? ' today' : '') + '"></div>';
    }).join('');
    return '<div class="habit-row">' +
      '<div class="habit-info">' +
        '<div class="habit-name">' + Utils.escapeHtml(h.name) + '</div>' +
        '<div class="habit-streak">' + streak + ' day streak · ' + myLogs.length + ' total check-ins</div>' +
        '<div class="habit-grid">' + cells + '</div>' +
      '</div>' +
      '<div style="display:flex;gap:4px;align-items:center;">' +
        '<button class="icon-btn" data-edit-h="' + Utils.escapeHtml(h.id) + '">' + Utils.icon('edit') + '</button>' +
        '<button class="icon-btn" data-del-h="' + Utils.escapeHtml(h.id) + '">' + Utils.icon('trash') + '</button>' +
        '<button class="habit-toggle' + (doneToday ? ' done' : '') + '" data-check="' + Utils.escapeHtml(h.id) + '" aria-label="Check-in">' +
          (doneToday ? Utils.icon('check-square') : Utils.icon('plus')) +
        '</button>' +
      '</div>' +
    '</div>';
  }

  function calculateStreak(logs) {
    if (!logs.length) return 0;
    const dates = new Set(logs.map((l) => l.date));
    let streak = 0;
    const d = new Date();
    while (true) {
      const ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (dates.has(ds)) { streak++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return streak;
  }

  function lastNDays(n) {
    const out = [];
    const d = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const dt = new Date(d); dt.setDate(dt.getDate() - i);
      out.push(dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'));
    }
    return out;
  }

  function openHabitForm(existing, onSave) {
    const h = existing || {};
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Habit name</label><input class="input" id="hf-name" value="' + Utils.escapeHtml(h.name || '') + '" required></div>' +
      '<div class="field"><label>Description</label><textarea class="textarea" id="hf-desc">' + Utils.escapeHtml(h.description || '') + '</textarea></div>' +
      '<div class="field"><label>Category</label><input class="input" id="hf-cat" value="' + Utils.escapeHtml(h.category || '') + '"></div>';

    Modal.open({
      title: existing ? 'Edit Habit' : 'New Habit',
      content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: existing ? 'Save' : 'Create', variant: 'primary', onClick: async (overlay) => {
          const name = overlay.querySelector('#hf-name').value.trim();
          if (!name) { Notifications.error('Name required'); return; }
          await DB.put('habits', {
            id: existing ? h.id : Utils.uid(),
            name,
            description: overlay.querySelector('#hf-desc').value.trim(),
            category: overlay.querySelector('#hf-cat').value.trim(),
            createdAt: existing ? h.createdAt : new Date().toISOString()
          });
          Modal.close();
          Notifications.success(existing ? 'Habit updated' : 'Habit created');
          onSave();
        }}
      ]
    });
  }
})();
