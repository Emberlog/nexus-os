(function () {
  Router.register('goals', { title: 'Goals', render: renderGoals });

  const STATUSES = ['active', 'paused', 'completed', 'abandoned'];

  async function renderGoals(root) {
    const goals = await DB.getAll('goals');
    goals.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>Goals</h2><p>Long-term and short-term goals with milestones.</p></div>' +
        '<button class="btn btn-primary" id="new-goal-btn">' + Utils.icon('plus') + 'New Goal</button>' +
      '</div>' +
      (goals.length
        ? '<div class="grid grid-auto">' + goals.map(goalCard).join('') + '</div>'
        : '<div class="empty-state"><div class="empty-icon">' + Utils.icon('target') + '</div>' +
          '<h2>No goals yet</h2><p>Set your first goal to start tracking progress.</p></div>');

    document.getElementById('new-goal-btn').addEventListener('click', () => openGoalForm(null, () => renderGoals(root)));
    root.querySelectorAll('[data-edit-g]').forEach((b) => {
      b.addEventListener('click', async () => {
        const g = await DB.get('goals', b.dataset.editG);
        openGoalForm(g, () => renderGoals(root));
      });
    });
    root.querySelectorAll('[data-del-g]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Delete this goal?')) return;
        await DB.remove('goals', b.dataset.delG);
        Notifications.info('Goal deleted');
        renderGoals(root);
      });
    });
    root.querySelectorAll('[data-ms]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const [goalId, msId] = cb.dataset.ms.split('|');
        const g = await DB.get('goals', goalId);
        if (!g) return;
        const ms = (g.milestones || []).find((m) => m.id === msId);
        if (ms) { ms.done = cb.checked; ms.completedAt = cb.checked ? new Date().toISOString() : null; }
        g.progress = computeProgress(g);
        await DB.put('goals', g);
        renderGoals(root);
      });
    });
  }

  function computeProgress(g) {
    const ms = g.milestones || [];
    if (!ms.length) return g.progress || 0;
    return Math.round((ms.filter((m) => m.done).length / ms.length) * 100);
  }

  function goalCard(g) {
    const progress = computeProgress(g);
    const ms = g.milestones || [];
    return '<div class="item-card">' +
      '<div class="item-card-head">' +
        '<div><h3>' + Utils.escapeHtml(g.title) + '</h3></div>' +
        '<span class="badge">' + Utils.escapeHtml(g.status || 'active') + '</span>' +
      '</div>' +
      (g.description ? '<div class="item-card-desc">' + Utils.escapeHtml(g.description) + '</div>' : '') +
      '<div class="progress-bar"><div class="progress-fill" style="width:' + progress + '%"></div></div>' +
      '<div class="item-card-meta">' +
        '<span>' + progress + '% complete</span>' +
        (g.targetDate ? '<span>Target: ' + Utils.escapeHtml(Utils.formatDate(g.targetDate)) + '</span>' : '') +
        (g.category ? '<span class="badge">' + Utils.escapeHtml(g.category) + '</span>' : '') +
      '</div>' +
      (ms.length ? '<div>' + ms.map((m) =>
        '<label class="milestone"><input type="checkbox" data-ms="' + Utils.escapeHtml(g.id) + '|' + Utils.escapeHtml(m.id) + '"' + (m.done ? ' checked' : '') + '>' +
        '<span class="' + (m.done ? 'done' : '') + '">' + Utils.escapeHtml(m.text) + '</span></label>'
      ).join('') + '</div>' : '') +
      '<div class="item-card-actions">' +
        '<button class="btn btn-ghost btn-sm" data-edit-g="' + Utils.escapeHtml(g.id) + '">' + Utils.icon('edit') + 'Edit</button>' +
        '<button class="btn btn-danger btn-sm" data-del-g="' + Utils.escapeHtml(g.id) + '">' + Utils.icon('trash') + 'Delete</button>' +
      '</div>' +
    '</div>';
  }

  function openGoalForm(existing, onSave) {
    const g = existing || {};
    const form = document.createElement('div');
    const msLines = (g.milestones || []).map((m) => m.text).join('\n');
    form.innerHTML =
      '<div class="field"><label>Title</label><input class="input" id="gf-title" value="' + Utils.escapeHtml(g.title || '') + '" required></div>' +
      '<div class="field"><label>Description</label><textarea class="textarea" id="gf-desc">' + Utils.escapeHtml(g.description || '') + '</textarea></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
        '<div class="field"><label>Target date</label><input class="input" type="date" id="gf-date" value="' + Utils.escapeHtml(g.targetDate || '') + '"></div>' +
        '<div class="field"><label>Category</label><input class="input" id="gf-cat" value="' + Utils.escapeHtml(g.category || '') + '"></div>' +
      '</div>' +
      '<div class="field"><label>Status</label><select class="select" id="gf-status">' +
        STATUSES.map((s) => '<option value="' + s + '"' + ((g.status || 'active') === s ? ' selected' : '') + '>' + s + '</option>').join('') +
      '</select></div>' +
      '<div class="field"><label>Milestones (one per line)</label><textarea class="textarea" id="gf-ms" placeholder="Milestone 1&#10;Milestone 2">' + Utils.escapeHtml(msLines) + '</textarea></div>';

    Modal.open({
      title: existing ? 'Edit Goal' : 'New Goal',
      content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: existing ? 'Save' : 'Create', variant: 'primary', onClick: async (overlay) => {
          const title = overlay.querySelector('#gf-title').value.trim();
          if (!title) { Notifications.error('Title required'); return; }
          const lines = overlay.querySelector('#gf-ms').value.split('\n').map((x) => x.trim()).filter(Boolean);
          const oldMs = (g.milestones || []);
          const milestones = lines.map((text, i) => {
            const old = oldMs.find((m) => m.text === text);
            return old ? old : { id: Utils.uid(), text, done: false, completedAt: null };
          });
          const item = {
            id: existing ? g.id : Utils.uid(),
            title,
            description: overlay.querySelector('#gf-desc').value.trim(),
            targetDate: overlay.querySelector('#gf-date').value || null,
            category: overlay.querySelector('#gf-cat').value.trim(),
            status: overlay.querySelector('#gf-status').value,
            milestones,
            createdAt: existing ? g.createdAt : new Date().toISOString()
          };
          item.progress = computeProgress(item);
          await DB.put('goals', item);
          Modal.close();
          Notifications.success(existing ? 'Goal updated' : 'Goal created');
          onSave();
        }}
      ]
    });
  }
})();
