(function () {
  Router.register('learning', { title: 'Learning', render: renderLearning });

  async function renderLearning(root) {
    const [subjects, sessions] = await Promise.all([DB.getAll('subjects'), DB.getAll('sessions')]);

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>Learning Center</h2><p>Track subjects, resources and study sessions.</p></div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button class="btn btn-ghost" id="new-session-btn">' + Utils.icon('plus') + 'Log Session</button>' +
          '<button class="btn btn-primary" id="new-subject-btn">' + Utils.icon('plus') + 'New Subject</button>' +
        '</div>' +
      '</div>' +
      (subjects.length
        ? '<div class="grid grid-auto">' + subjects.map((s) => subjectCard(s, sessions)).join('') + '</div>'
        : '<div class="empty-state"><div class="empty-icon">' + Utils.icon('book') + '</div>' +
          '<h2>No subjects yet</h2><p>Add a subject and start tracking your learning.</p></div>');

    document.getElementById('new-subject-btn').addEventListener('click', () => openSubjectForm(null, () => renderLearning(root)));
    document.getElementById('new-session-btn').addEventListener('click', () => openSessionForm(subjects, () => renderLearning(root)));
    root.querySelectorAll('[data-edit-s]').forEach((b) => b.addEventListener('click', async () => {
      const s = await DB.get('subjects', b.dataset.editS);
      openSubjectForm(s, () => renderLearning(root));
    }));
    root.querySelectorAll('[data-del-s]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this subject and its sessions?')) return;
      await DB.remove('subjects', b.dataset.delS);
      const all = await DB.getAll('sessions');
      for (const x of all) if (x.subjectId === b.dataset.delS) await DB.remove('sessions', x.id);
      Notifications.info('Subject deleted');
      renderLearning(root);
    }));
  }

  function subjectCard(s, sessions) {
    const my = sessions.filter((x) => x.subjectId === s.id);
    const totalMin = my.reduce((sum, x) => sum + (x.duration || 0), 0);
    return '<div class="item-card">' +
      '<div class="item-card-head">' +
        '<h3>' + Utils.escapeHtml(s.name) + '</h3>' +
        '<span class="badge">' + Utils.escapeHtml(s.category || 'General') + '</span>' +
      '</div>' +
      (s.description ? '<div class="item-card-desc">' + Utils.escapeHtml(s.description) + '</div>' : '') +
      '<div class="item-card-meta">' +
        '<span>' + my.length + ' sessions</span>' +
        '<span>' + Math.round(totalMin / 60) + 'h ' + (totalMin % 60) + 'm total</span>' +
      '</div>' +
      '<div class="item-card-actions">' +
        '<button class="btn btn-ghost btn-sm" data-edit-s="' + Utils.escapeHtml(s.id) + '">' + Utils.icon('edit') + 'Edit</button>' +
        '<button class="btn btn-danger btn-sm" data-del-s="' + Utils.escapeHtml(s.id) + '">' + Utils.icon('trash') + 'Delete</button>' +
      '</div>' +
    '</div>';
  }

  function openSubjectForm(existing, onSave) {
    const s = existing || {};
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Subject name</label><input class="input" id="sf-name" value="' + Utils.escapeHtml(s.name || '') + '" required></div>' +
      '<div class="field"><label>Description</label><textarea class="textarea" id="sf-desc">' + Utils.escapeHtml(s.description || '') + '</textarea></div>' +
      '<div class="field"><label>Category</label><input class="input" id="sf-cat" value="' + Utils.escapeHtml(s.category || '') + '"></div>';
    Modal.open({
      title: existing ? 'Edit Subject' : 'New Subject',
      content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: existing ? 'Save' : 'Create', variant: 'primary', onClick: async (o) => {
          const name = o.querySelector('#sf-name').value.trim();
          if (!name) { Notifications.error('Name required'); return; }
          await DB.put('subjects', {
            id: existing ? s.id : Utils.uid(), name,
            description: o.querySelector('#sf-desc').value.trim(),
            category: o.querySelector('#sf-cat').value.trim(),
            createdAt: existing ? s.createdAt : new Date().toISOString()
          });
          Modal.close(); Notifications.success('Saved'); onSave();
        }}
      ]
    });
  }

  function openSessionForm(subjects, onSave) {
    if (!subjects.length) { Notifications.error('Add a subject first'); return; }
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Subject</label><select class="select" id="sess-sub">' +
        subjects.map((s) => '<option value="' + Utils.escapeHtml(s.id) + '">' + Utils.escapeHtml(s.name) + '</option>').join('') +
      '</select></div>' +
      '<div class="field"><label>Duration (minutes)</label><input class="input" type="number" id="sess-dur" min="1" value="30"></div>' +
      '<div class="field"><label>Date</label><input class="input" type="date" id="sess-date" value="' + Utils.todayStr() + '"></div>' +
      '<div class="field"><label>Notes</label><textarea class="textarea" id="sess-notes"></textarea></div>';
    Modal.open({
      title: 'Log Study Session',
      content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: 'Save', variant: 'primary', onClick: async (o) => {
          const dur = parseInt(o.querySelector('#sess-dur').value, 10);
          if (!dur || dur < 1) { Notifications.error('Duration required'); return; }
          await DB.put('sessions', {
            id: Utils.uid(),
            subjectId: o.querySelector('#sess-sub').value,
            duration: dur,
            date: o.querySelector('#sess-date').value,
            notes: o.querySelector('#sess-notes').value.trim(),
            createdAt: new Date().toISOString()
          });
          Modal.close(); Notifications.success('Session logged'); onSave();
        }}
      ]
    });
  }
})();
