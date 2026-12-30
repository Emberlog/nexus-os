(function () {
  Router.register('tasks', { title: 'Tasks', render: renderTasks });

  const PRIORITIES = ['low', 'medium', 'high'];
  const VIEWS = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'done', label: 'Completed' },
    { id: 'kanban', label: 'Kanban' }
  ];

  let state = { view: 'all', search: '', priority: '' };

  async function renderTasks(root) {
    const tasks = await DB.getAll('tasks');
    const filtered = filterTasks(tasks);

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>Tasks</h2><p>Manage everything you need to do.</p></div>' +
        '<button class="btn btn-primary" id="new-task-btn">' + Utils.icon('plus') + 'New Task</button>' +
      '</div>' +
      '<div class="filter-bar">' +
        VIEWS.map((v) =>
          '<button class="filter-pill' + (state.view === v.id ? ' active' : '') + '" data-view="' + v.id + '">' + v.label + '</button>'
        ).join('') +
        '<input class="input filter-search" id="task-search" placeholder="Search tasks…" value="' + Utils.escapeHtml(state.search) + '">' +
        '<select class="select" id="task-prio" style="width:auto;min-width:120px;">' +
          '<option value="">All priorities</option>' +
          PRIORITIES.map((p) => '<option value="' + p + '"' + (state.priority === p ? ' selected' : '') + '>' + p + '</option>').join('') +
        '</select>' +
      '</div>' +
      '<div id="tasks-view"></div>';

    renderView(document.getElementById('tasks-view'), filtered);

    document.getElementById('new-task-btn').addEventListener('click', () => openTaskForm(null, () => renderTasks(root)));
    document.querySelectorAll('[data-view]').forEach((b) => {
      b.addEventListener('click', () => { state.view = b.dataset.view; renderTasks(root); });
    });
    document.getElementById('task-search').addEventListener('input', Utils.debounce((e) => {
      state.search = e.target.value; renderTasks(root);
    }, 200));
    document.getElementById('task-prio').addEventListener('change', (e) => {
      state.priority = e.target.value; renderTasks(root);
    });
  }

  function filterTasks(tasks) {
    let out = tasks.slice();
    if (state.view === 'pending') out = out.filter((t) => !t.completed && t.status !== 'done');
    else if (state.view === 'done') out = out.filter((t) => t.completed || t.status === 'done');

    if (state.search) {
      const q = state.search.toLowerCase();
      out = out.filter((t) =>
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.tags || []).join(' ').toLowerCase().includes(q));
    }
    if (state.priority) out = out.filter((t) => t.priority === state.priority);

    const prioRank = { high: 0, medium: 1, low: 2 };
    out.sort((a, b) => {
      const ap = prioRank[a.priority] ?? 3, bp = prioRank[b.priority] ?? 3;
      if (ap !== bp) return ap - bp;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
    return out;
  }

  function renderView(el, tasks) {
    if (state.view === 'kanban') { renderKanban(el, tasks); return; }
    if (!tasks.length) {
      el.innerHTML = '<div class="empty-state"><div class="empty-icon">' + Utils.icon('check-square') + '</div>' +
        '<h2>No tasks</h2><p>Create your first task to get started.</p></div>';
      return;
    }
    el.innerHTML = '<div class="card"><div class="list">' + tasks.map(taskRow).join('') + '</div></div>';

    el.querySelectorAll('[data-toggle]').forEach((b) => {
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        await toggleTask(b.dataset.toggle);
        renderTasks(document.getElementById('content'));
      });
    });
    el.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        const t = await DB.get('tasks', b.dataset.edit);
        openTaskForm(t, () => renderTasks(document.getElementById('content')));
      });
    });
    el.querySelectorAll('[data-del]').forEach((b) => {
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm('Delete this task?')) return;
        await DB.remove('tasks', b.dataset.del);
        Notifications.info('Task deleted');
        renderTasks(document.getElementById('content'));
      });
    });
  }

  function taskRow(t) {
    const done = t.completed || t.status === 'done';
    const tags = (t.tags || []).slice(0, 3).map((x) => '<span class="badge">' + Utils.escapeHtml(x) + '</span>').join('');
    return '<div class="task-item">' +
      '<button class="task-check' + (done ? ' done' : '') + '" data-toggle="' + Utils.escapeHtml(t.id) + '" aria-label="Toggle">' +
        (done ? Utils.icon('check-square') : '') +
      '</button>' +
      '<div class="task-body">' +
        '<div class="task-title' + (done ? ' done' : '') + '">' + Utils.escapeHtml(t.title || 'Untitled') + '</div>' +
        (t.description ? '<div class="task-desc">' + Utils.escapeHtml(t.description) + '</div>' : '') +
        '<div class="task-meta">' +
          (t.priority ? '<span class="prio prio-' + t.priority + '"></span>' + t.priority : '') +
          (t.dueDate ? '<span>Due ' + Utils.escapeHtml(Utils.formatDate(t.dueDate)) + '</span>' : '') +
          (t.category ? '<span class="badge">' + Utils.escapeHtml(t.category) + '</span>' : '') +
          tags +
        '</div>' +
      '</div>' +
      '<div class="task-actions">' +
        '<button class="icon-btn" data-edit="' + Utils.escapeHtml(t.id) + '" aria-label="Edit">' + Utils.icon('edit') + '</button>' +
        '<button class="icon-btn" data-del="' + Utils.escapeHtml(t.id) + '" aria-label="Delete">' + Utils.icon('trash') + '</button>' +
      '</div>' +
    '</div>';
  }

  function renderKanban(el, tasks) {
    const cols = [
      { id: 'todo', label: 'To Do' },
      { id: 'doing', label: 'In Progress' },
      { id: 'done', label: 'Done' }
    ];
    const grouped = { todo: [], doing: [], done: [] };
    tasks.forEach((t) => {
      const s = t.status || (t.completed ? 'done' : 'todo');
      (grouped[s] || grouped.todo).push(t);
    });
    el.innerHTML = '<div class="kanban">' + cols.map((c) =>
      '<div class="kanban-col">' +
        '<div class="kanban-col-head"><h3>' + c.label + '</h3><span class="kanban-count">' + grouped[c.id].length + '</span></div>' +
        grouped[c.id].map((t) =>
          '<div class="kanban-card" data-edit="' + Utils.escapeHtml(t.id) + '">' +
            '<div class="kanban-card-title">' + Utils.escapeHtml(t.title || 'Untitled') + '</div>' +
            '<div class="kanban-card-meta">' +
              (t.priority ? '<span class="prio prio-' + t.priority + '"></span>' + t.priority : '') +
              (t.dueDate ? '<span>' + Utils.escapeHtml(Utils.formatDate(t.dueDate)) + '</span>' : '') +
            '</div>' +
          '</div>'
        ).join('') || '<div class="muted" style="font-size:12px;padding:var(--space-3);text-align:center;">Empty</div>' +
      '</div>'
    ).join('') + '</div>';

    el.querySelectorAll('.kanban-card').forEach((card) => {
      card.addEventListener('click', async () => {
        const t = await DB.get('tasks', card.dataset.edit);
        openTaskForm(t, () => renderTasks(document.getElementById('content')));
      });
    });
  }

  async function toggleTask(id) {
    const t = await DB.get('tasks', id);
    if (!t) return;
    const wasDone = t.completed || t.status === 'done';
    if (wasDone) {
      t.completed = false;
      t.status = 'todo';
    } else {
      t.completed = true;
      t.status = 'done';
      t.completedAt = new Date().toISOString();
    }
    await DB.put('tasks', t);
    if (!wasDone && t.recurring) await spawnNextRecurrence(t);
  }

  async function spawnNextRecurrence(t) {
    const r = t.recurring;
    if (!r || !r.type) return;
    const next = Object.assign({}, t, { id: Utils.uid(), completed: false, status: 'todo', completedAt: null });
    const base = t.dueDate ? new Date(t.dueDate) : new Date();
    if (r.type === 'daily') base.setDate(base.getDate() + 1);
    else if (r.type === 'weekly') base.setDate(base.getDate() + 7);
    else if (r.type === 'monthly') base.setMonth(base.getMonth() + 1);
    next.dueDate = base.toISOString().slice(0, 10);
    await DB.put('tasks', next);
  }

  function openTaskForm(existing, onSave) {
    const t = existing || {};
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Title</label><input class="input" id="f-title" value="' + Utils.escapeHtml(t.title || '') + '" required></div>' +
      '<div class="field"><label>Description</label><textarea class="textarea" id="f-desc">' + Utils.escapeHtml(t.description || '') + '</textarea></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
        '<div class="field"><label>Priority</label><select class="select" id="f-prio">' +
          '<option value="">None</option>' + PRIORITIES.map((p) => '<option value="' + p + '"' + (t.priority === p ? ' selected' : '') + '>' + p + '</option>').join('') +
        '</select></div>' +
        '<div class="field"><label>Status</label><select class="select" id="f-status">' +
          ['todo', 'doing', 'done'].map((s) => '<option value="' + s + '"' + ((t.status || 'todo') === s ? ' selected' : '') + '>' + s + '</option>').join('') +
        '</select></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
        '<div class="field"><label>Due date</label><input class="input" type="date" id="f-due" value="' + Utils.escapeHtml(t.dueDate || '') + '"></div>' +
        '<div class="field"><label>Category</label><input class="input" id="f-cat" value="' + Utils.escapeHtml(t.category || '') + '"></div>' +
      '</div>' +
      '<div class="field"><label>Tags (comma separated)</label><input class="input" id="f-tags" value="' + Utils.escapeHtml((t.tags || []).join(', ')) + '"></div>' +
      '<div class="field"><label>Recurring</label><select class="select" id="f-rec">' +
        [['', 'None'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']].map(([v, l]) =>
          '<option value="' + v + '"' + ((t.recurring && t.recurring.type === v) || (!t.recurring && v === '') ? ' selected' : '') + '>' + l + '</option>'
        ).join('') +
      '</select></div>';

    Modal.open({
      title: existing ? 'Edit Task' : 'New Task',
      content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: existing ? 'Save' : 'Create', variant: 'primary', onClick: async (overlay) => {
          const title = overlay.querySelector('#f-title').value.trim();
          if (!title) { Notifications.error('Title required'); return; }
          const status = overlay.querySelector('#f-status').value;
          const recVal = overlay.querySelector('#f-rec').value;
          const item = {
            id: existing ? t.id : Utils.uid(),
            title,
            description: overlay.querySelector('#f-desc').value.trim(),
            priority: overlay.querySelector('#f-prio').value,
            status,
            completed: status === 'done',
            dueDate: overlay.querySelector('#f-due').value || null,
            category: overlay.querySelector('#f-cat').value.trim(),
            tags: overlay.querySelector('#f-tags').value.split(',').map((x) => x.trim()).filter(Boolean),
            recurring: recVal ? { type: recVal } : null,
            createdAt: existing ? t.createdAt : new Date().toISOString(),
            completedAt: status === 'done' ? (existing ? t.completedAt : new Date().toISOString()) : null
          };
          await DB.put('tasks', item);
          Modal.close();
          Notifications.success(existing ? 'Task updated' : 'Task created');
          onSave();
        }}
      ]
    });
  }
})();
