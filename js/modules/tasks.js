/* js/modules/tasks.js */
(function () {
  'use strict';

  var state = { view: 'all', search: '', priority: 'all' };
  var PRIO_RANK = { high: 0, medium: 1, low: 2 };

  function nextDueDate(dueDate, recurring) {
    var base = dueDate || Utils.todayStr();
    var parts = base.split('-').map(Number);
    var dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
    if (recurring === 'daily') dt.setDate(dt.getDate() + 1);
    else if (recurring === 'weekly') dt.setDate(dt.getDate() + 7);
    else if (recurring === 'monthly') dt.setMonth(dt.getMonth() + 1);
    return Utils.toDateStr(dt);
  }

  function sortTasks(list) {
    return list.slice().sort(function (a, b) {
      var pa = PRIO_RANK[a.priority] !== undefined ? PRIO_RANK[a.priority] : 1;
      var pb = PRIO_RANK[b.priority] !== undefined ? PRIO_RANK[b.priority] : 1;
      if (pa !== pb) return pa - pb;
      var da = a.dueDate || '9999-12-31';
      var db = b.dueDate || '9999-12-31';
      if (da !== db) return da.localeCompare(db);
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }

  function openTaskModal(task) {
    var isEdit = Boolean(task);
    var t = task || {
      title: '', description: '', priority: 'medium', dueDate: '',
      category: '', tags: [], status: 'todo', recurring: 'none'
    };

    var body = '<div class="field"><label for="t-title">Title</label><input class="input" id="t-title" value="' + Utils.escapeHtml(t.title) + '" placeholder="Task title"></div>'
      + '<div class="field"><label for="t-desc">Description</label><textarea class="textarea" id="t-desc" placeholder="Details...">' + Utils.escapeHtml(t.description || '') + '</textarea></div>'
      + '<div class="grid-2">'
      + '<div class="field"><label for="t-prio">Priority</label><select class="select" id="t-prio">'
      + '<option value="low"' + (t.priority === 'low' ? ' selected' : '') + '>Low</option>'
      + '<option value="medium"' + (t.priority === 'medium' ? ' selected' : '') + '>Medium</option>'
      + '<option value="high"' + (t.priority === 'high' ? ' selected' : '') + '>High</option>'
      + '</select></div>'
      + '<div class="field"><label for="t-status">Status</label><select class="select" id="t-status">'
      + '<option value="todo"' + (t.status === 'todo' ? ' selected' : '') + '>To Do</option>'
      + '<option value="doing"' + (t.status === 'doing' ? ' selected' : '') + '>In Progress</option>'
      + '<option value="done"' + (t.status === 'done' ? ' selected' : '') + '>Done</option>'
      + '</select></div>'
      + '</div>'
      + '<div class="grid-2">'
      + '<div class="field"><label for="t-due">Due Date</label><input type="date" class="input" id="t-due" value="' + Utils.escapeHtml(t.dueDate || '') + '"></div>'
      + '<div class="field"><label for="t-rec">Recurring</label><select class="select" id="t-rec">'
      + '<option value="none"' + (t.recurring === 'none' ? ' selected' : '') + '>None</option>'
      + '<option value="daily"' + (t.recurring === 'daily' ? ' selected' : '') + '>Daily</option>'
      + '<option value="weekly"' + (t.recurring === 'weekly' ? ' selected' : '') + '>Weekly</option>'
      + '<option value="monthly"' + (t.recurring === 'monthly' ? ' selected' : '') + '>Monthly</option>'
      + '</select></div>'
      + '</div>'
      + '<div class="grid-2">'
      + '<div class="field"><label for="t-cat">Category</label><input class="input" id="t-cat" value="' + Utils.escapeHtml(t.category || '') + '" placeholder="Work, Personal..."></div>'
      + '<div class="field"><label for="t-tags">Tags (comma separated)</label><input class="input" id="t-tags" value="' + Utils.escapeHtml((t.tags || []).join(', ')) + '" placeholder="focus, urgent"></div>'
      + '</div>';

    var actions = [{ label: 'Cancel', variant: 'ghost', onClick: Modal.close }];
    if (isEdit) {
      actions.unshift({
        label: 'Delete',
        variant: 'danger',
        onClick: function () {
          Modal.confirm('Delete task', 'Delete "' + t.title + '"?', function () {
            DB.remove('tasks', t.id).then(function () { Notifications.info('Task deleted'); Router.render(); });
          }, 'Delete');
        }
      });
    }
    actions.push({
      label: isEdit ? 'Save Changes' : 'Create Task',
      variant: 'primary',
      onClick: function (el, close) {
        var title = el.querySelector('#t-title').value.trim();
        if (!title) { Notifications.error('Title is required'); return; }
        var status = el.querySelector('#t-status').value;
        var recurring = el.querySelector('#t-rec').value;
        var wasDone = isEdit && t.status === 'done';
        var tags = el.querySelector('#t-tags').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        var updated = {
          id: isEdit ? t.id : Utils.uid('task'),
          title: title,
          description: el.querySelector('#t-desc').value.trim(),
          priority: el.querySelector('#t-prio').value,
          status: status,
          dueDate: el.querySelector('#t-due').value,
          recurring: recurring,
          category: el.querySelector('#t-cat').value.trim(),
          tags: tags,
          createdAt: isEdit ? t.createdAt : new Date().toISOString(),
          completedAt: status === 'done' ? (t.completedAt || new Date().toISOString()) : null
        };

        var p = DB.put('tasks', updated);
        if (!wasDone && status === 'done' && recurring !== 'none') {
          p = p.then(function () {
            var next = Object.assign({}, updated, {
              id: Utils.uid('task'),
              status: 'todo',
              dueDate: nextDueDate(updated.dueDate, recurring),
              createdAt: new Date().toISOString(),
              completedAt: null
            });
            return DB.put('tasks', next).then(function () {
              Notifications.info('Next ' + recurring + ' occurrence scheduled for ' + next.dueDate);
            });
          });
        }
        p.then(function () {
          close();
          Notifications.success(isEdit ? 'Task updated' : 'Task created');
          Router.render();
        }).catch(function (err) { Notifications.error(err.message); });
      }
    });

    Modal.open({ title: isEdit ? 'Edit Task' : 'New Task', body: body, actions: actions });
  }

  function toggleComplete(task) {
    var markingDone = task.status !== 'done';
    var updated = Object.assign({}, task, {
      status: markingDone ? 'done' : 'todo',
      completedAt: markingDone ? new Date().toISOString() : null
    });
    var p = DB.put('tasks', updated);
    if (markingDone && task.recurring && task.recurring !== 'none') {
      p = p.then(function () {
        var next = Object.assign({}, task, {
          id: Utils.uid('task'),
          status: 'todo',
          dueDate: nextDueDate(task.dueDate, task.recurring),
          createdAt: new Date().toISOString(),
          completedAt: null
        });
        return DB.put('tasks', next).then(function () {
          Notifications.info('Spawned next ' + task.recurring + ' task (' + next.dueDate + ')');
        });
      });
    }
    p.then(function () {
      Notifications.success(markingDone ? 'Task completed' : 'Task reopened');
      Router.render();
    }).catch(function (err) { Notifications.error(err.message); });
  }

  function filterTasks(tasks) {
    return sortTasks(tasks.filter(function (t) {
      if (state.view === 'pending' && t.status === 'done') return false;
      if (state.view === 'completed' && t.status !== 'done') return false;
      if (state.priority !== 'all' && t.priority !== state.priority) return false;
      if (state.search) {
        var q = state.search.toLowerCase();
        var hay = (t.title + ' ' + (t.description || '') + ' ' + (t.category || '') + ' ' + (t.tags || []).join(' ')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }));
  }

  function renderTaskRow(t) {
    var done = t.status === 'done';
    var tagsHtml = (t.tags || []).map(function (tg) { return '<span class="badge">#' + Utils.escapeHtml(tg) + '</span>'; }).join('');
    return '<div class="list-item">'
      + '<div class="row" style="flex:1;min-width:0;align-items:flex-start">'
      + '<button type="button" class="checkbox' + (done ? ' checked' : '') + '" data-toggle="' + Utils.escapeHtml(t.id) + '" aria-label="Toggle task">'
      + (done ? Utils.icon('check') : '') + '</button>'
      + '<div style="min-width:0;flex:1">'
      + '<div class="' + (done ? 'task-done-title' : '') + '" style="font-weight:500">' + Utils.escapeHtml(t.title) + '</div>'
      + (t.description ? '<div class="muted" style="font-size:12px;margin-top:2px">' + Utils.escapeHtml(t.description) + '</div>' : '')
      + '<div class="row" style="margin-top:6px;gap:6px">'
      + '<span class="badge badge-' + Utils.escapeHtml(t.priority || 'medium') + '">' + Utils.escapeHtml(t.priority || 'medium') + '</span>'
      + (t.dueDate ? '<span class="badge">' + Utils.escapeHtml(Utils.formatDate(t.dueDate)) + '</span>' : '')
      + (t.category ? '<span class="badge">' + Utils.escapeHtml(t.category) + '</span>' : '')
      + (t.recurring && t.recurring !== 'none' ? '<span class="badge">' + Utils.escapeHtml(t.recurring) + '</span>' : '')
      + tagsHtml
      + '</div></div></div>'
      + '<div class="row">'
      + '<button type="button" class="icon-btn" data-edit="' + Utils.escapeHtml(t.id) + '" aria-label="Edit task">' + Utils.icon('edit') + '</button>'
      + '<button type="button" class="icon-btn" data-del="' + Utils.escapeHtml(t.id) + '" aria-label="Delete task">' + Utils.icon('trash') + '</button>'
      + '</div></div>';
  }

  function renderKanban(tasks) {
    var cols = [
      { key: 'todo', label: 'To Do' },
      { key: 'doing', label: 'In Progress' },
      { key: 'done', label: 'Done' }
    ];
    return '<div class="kanban">' + cols.map(function (col) {
      var list = tasks.filter(function (t) { return (t.status || 'todo') === col.key; });
      return '<div class="kanban-col">'
        + '<div class="kanban-col-head"><span>' + col.label + '</span><span>' + list.length + '</span></div>'
        + (list.length ? list.map(function (t) {
            return '<div class="kanban-card" data-edit="' + Utils.escapeHtml(t.id) + '">'
              + '<div style="font-weight:500">' + Utils.escapeHtml(t.title) + '</div>'
              + '<div class="row" style="gap:6px">'
              + '<span class="badge badge-' + Utils.escapeHtml(t.priority || 'medium') + '">' + Utils.escapeHtml(t.priority || 'medium') + '</span>'
              + (t.dueDate ? '<span class="text-muted" style="font-size:11px">' + Utils.escapeHtml(Utils.formatDate(t.dueDate)) + '</span>' : '')
              + '</div></div>';
          }).join('') : '<p class="text-muted" style="font-size:12px;padding:8px 2px">No tasks</p>')
        + '</div>';
    }).join('') + '</div>';
  }

  function render(container) {
    return DB.getAll('tasks').then(function (allTasks) {
      var filtered = filterTasks(allTasks);
      var byId = {};
      allTasks.forEach(function (t) { byId[t.id] = t; });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head">'
        + '<div><h2>Tasks</h2><p class="page-sub">Prioritize, schedule, and track recurring work.</p></div>'
        + '<button type="button" class="btn btn-primary" id="new-task-btn">' + Utils.icon('plus') + '<span>New Task</span></button>'
        + '</div>'
        + '<div class="row-between">'
        + '<div class="tabs" id="task-tabs">'
        + ['all', 'pending', 'completed', 'kanban'].map(function (v) {
            var lbl = v.charAt(0).toUpperCase() + v.slice(1);
            return '<button type="button" class="tab' + (state.view === v ? ' active' : '') + '" data-view="' + v + '">' + lbl + '</button>';
          }).join('')
        + '</div>'
        + '<div class="row">'
        + '<input type="search" class="input" id="task-search" style="width:200px" placeholder="Search tasks..." value="' + Utils.escapeHtml(state.search) + '">'
        + '<select class="select" id="task-prio-filter" style="width:135px">'
        + '<option value="all"' + (state.priority === 'all' ? ' selected' : '') + '>All Priorities</option>'
        + '<option value="high"' + (state.priority === 'high' ? ' selected' : '') + '>High</option>'
        + '<option value="medium"' + (state.priority === 'medium' ? ' selected' : '') + '>Medium</option>'
        + '<option value="low"' + (state.priority === 'low' ? ' selected' : '') + '>Low</option>'
        + '</select>'
        + '</div></div>'
        + (state.view === 'kanban'
          ? renderKanban(filtered)
          : (filtered.length
            ? '<div class="card"><div class="stack" style="gap:8px">' + filtered.map(renderTaskRow).join('') + '</div></div>'
            : '<div class="card"><div class="empty-state">' + Utils.icon('check-square') + '<h3>No tasks match</h3><p>Create a task or adjust your filters to see items here.</p></div></div>'))
        + '</div>';

      document.getElementById('new-task-btn').addEventListener('click', function () { openTaskModal(null); });
      container.querySelectorAll('#task-tabs .tab').forEach(function (btn) {
        btn.addEventListener('click', function () { state.view = btn.getAttribute('data-view'); Router.render(); });
      });

      var searchEl = document.getElementById('task-search');
      searchEl.addEventListener('input', Utils.debounce(function () {
        state.search = searchEl.value.trim();
        Router.render();
      }, 200));

      document.getElementById('task-prio-filter').addEventListener('change', function (e) {
        state.priority = e.target.value;
        Router.render();
      });

      container.querySelectorAll('[data-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var t = byId[btn.getAttribute('data-toggle')];
          if (t) toggleComplete(t);
        });
      });
      container.querySelectorAll('[data-edit]').forEach(function (el) {
        el.addEventListener('click', function () {
          var t = byId[el.getAttribute('data-edit')];
          if (t) openTaskModal(t);
        });
      });
      container.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var t = byId[btn.getAttribute('data-del')];
          if (!t) return;
          Modal.confirm('Delete task', 'Delete "' + t.title + '"?', function () {
            DB.remove('tasks', t.id).then(function () { Notifications.info('Task deleted'); Router.render(); });
          }, 'Delete');
        });
      });
    });
  }

  window.TasksModule = { openCreate: function () { openTaskModal(null); } };
  Router.register('tasks', { title: 'Tasks', icon: 'check-square', render: render });
})();
