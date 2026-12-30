(function () {
  Router.register('projects', { title: 'Projects', render: renderProjects });

  const STATUSES = ['planned', 'active', 'paused', 'completed'];

  async function renderProjects(root) {
    const projects = await DB.getAll('projects');
    projects.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>Projects</h2><p>Manage ongoing projects with milestones.</p></div>' +
        '<button class="btn btn-primary" id="new-proj-btn">' + Utils.icon('plus') + 'New Project</button>' +
      '</div>' +
      (projects.length
        ? '<div class="grid grid-auto">' + projects.map(projCard).join('') + '</div>'
        : '<div class="empty-state"><div class="empty-icon">' + Utils.icon('folder') + '</div>' +
          '<h2>No projects yet</h2><p>Start a project to organize your work.</p></div>');

    document.getElementById('new-proj-btn').addEventListener('click', () => openForm(null, () => renderProjects(root)));
    root.querySelectorAll('[data-edit-p]').forEach((b) => b.addEventListener('click', async () => {
      const p = await DB.get('projects', b.dataset.editP);
      openForm(p, () => renderProjects(root));
    }));
    root.querySelectorAll('[data-del-p]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this project?')) return;
      await DB.remove('projects', b.dataset.delP);
      Notifications.info('Project deleted');
      renderProjects(root);
    }));
    root.querySelectorAll('[data-ms-p]').forEach((cb) => cb.addEventListener('change', async () => {
      const [pid, msid] = cb.dataset.msP.split('|');
      const p = await DB.get('projects', pid);
      if (!p) return;
      const ms = (p.milestones || []).find((m) => m.id === msid);
      if (ms) ms.done = cb.checked;
      p.progress = computeProgress(p);
      await DB.put('projects', p);
      renderProjects(root);
    }));
  }

  function computeProgress(p) {
    const ms = p.milestones || [];
    if (!ms.length) return p.progress || 0;
    return Math.round((ms.filter((m) => m.done).length / ms.length) * 100);
  }

  function projCard(p) {
    const progress = computeProgress(p);
    const ms = p.milestones || [];
    return '<div class="item-card">' +
      '<div class="item-card-head">' +
        '<h3>' + Utils.escapeHtml(p.name) + '</h3>' +
        '<span class="badge">' + Utils.escapeHtml(p.status || 'planned') + '</span>' +
      '</div>' +
      (p.description ? '<div class="item-card-desc">' + Utils.escapeHtml(p.description) + '</div>' : '') +
      '<div class="progress-bar"><div class="progress-fill" style="width:' + progress + '%"></div></div>' +
      '<div class="item-card-meta">' +
        '<span>' + progress + '%</span>' +
        (p.dueDate ? '<span>Due ' + Utils.escapeHtml(Utils.formatDate(p.dueDate)) + '</span>' : '') +
        (p.githubUrl ? '<a href="' + Utils.escapeHtml(p.githubUrl) + '" target="_blank" rel="noopener" class="badge">GitHub ↗</a>' : '') +
      '</div>' +
      (ms.length ? '<div>' + ms.map((m) =>
        '<label class="milestone"><input type="checkbox" data-ms-p="' + Utils.escapeHtml(p.id) + '|' + Utils.escapeHtml(m.id) + '"' + (m.done ? ' checked' : '') + '>' +
        '<span class="' + (m.done ? 'done' : '') + '">' + Utils.escapeHtml(m.text) + '</span></label>'
      ).join('') + '</div>' : '') +
      '<div class="item-card-actions">' +
        '<button class="btn btn-ghost btn-sm" data-edit-p="' + Utils.escapeHtml(p.id) + '">' + Utils.icon('edit') + 'Edit</button>' +
        '<button class="btn btn-danger btn-sm" data-del-p="' + Utils.escapeHtml(p.id) + '">' + Utils.icon('trash') + 'Delete</button>' +
      '</div>' +
    '</div>';
  }

  function openForm(existing, onSave) {
    const p = existing || {};
    const msLines = (p.milestones || []).map((m) => m.text).join('\n');
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Project name</label><input class="input" id="pf-name" value="' + Utils.escapeHtml(p.name || '') + '" required></div>' +
      '<div class="field"><label>Description</label><textarea class="textarea" id="pf-desc">' + Utils.escapeHtml(p.description || '') + '</textarea></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
        '<div class="field"><label>Status</label><select class="select" id="pf-status">' +
          STATUSES.map((s) => '<option value="' + s + '"' + ((p.status || 'planned') === s ? ' selected' : '') + '>' + s + '</option>').join('') +
        '</select></div>' +
        '<div class="field"><label>Due date</label><input class="input" type="date" id="pf-due" value="' + Utils.escapeHtml(p.dueDate || '') + '"></div>' +
      '</div>' +
      '<div class="field"><label>GitHub repository URL</label><input class="input" id="pf-gh" placeholder="https://github.com/user/repo" value="' + Utils.escapeHtml(p.githubUrl || '') + '"></div>' +
      '<div class="field"><label>Milestones (one per line)</label><textarea class="textarea" id="pf-ms">' + Utils.escapeHtml(msLines) + '</textarea></div>';

    Modal.open({
      title: existing ? 'Edit Project' : 'New Project',
      content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: existing ? 'Save' : 'Create', variant: 'primary', onClick: async (o) => {
          const name = o.querySelector('#pf-name').value.trim();
          if (!name) { Notifications.error('Name required'); return; }
          const lines = o.querySelector('#pf-ms').value.split('\n').map((x) => x.trim()).filter(Boolean);
          const oldMs = p.milestones || [];
          const milestones = lines.map((text) => {
            const old = oldMs.find((m) => m.text === text);
            return old ? old : { id: Utils.uid(), text, done: false };
          });
          const item = {
            id: existing ? p.id : Utils.uid(), name,
            description: o.querySelector('#pf-desc').value.trim(),
            status: o.querySelector('#pf-status').value,
            dueDate: o.querySelector('#pf-due').value || null,
            githubUrl: o.querySelector('#pf-gh').value.trim(),
            milestones,
            createdAt: existing ? p.createdAt : new Date().toISOString()
          };
          item.progress = computeProgress(item);
          await DB.put('projects', item);
          Modal.close(); Notifications.success('Saved'); onSave();
        }}
      ]
    });
  }
})();
