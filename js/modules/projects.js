/* js/modules/projects.js */
(function () {
  'use strict';

  function projectProgress(p) {
    var ms = Array.isArray(p.milestones) ? p.milestones : [];
    if (!ms.length) return p.status === 'completed' ? 100 : 0;
    var done = ms.filter(function (m) { return m.done; }).length;
    return Math.round((done / ms.length) * 100);
  }

  function safeUrl(url) {
    var u = String(url || '').trim();
    if (/^https?:\/\//i.test(u)) return u;
    return '';
  }

  function openProjectModal(proj) {
    var isEdit = Boolean(proj);
    var p = proj || { name: '', description: '', status: 'active', dueDate: '', repoUrl: '', milestones: [] };
    var msLines = (p.milestones || []).map(function (m) { return m.title; }).join('\n');

    var body = '<div class="field"><label for="p-name">Project Name</label><input class="input" id="p-name" value="' + Utils.escapeHtml(p.name) + '" placeholder="NEXUS OS, Portfolio..."></div>'
      + '<div class="field"><label for="p-desc">Description</label><textarea class="textarea" id="p-desc">' + Utils.escapeHtml(p.description || '') + '</textarea></div>'
      + '<div class="grid-2">'
      + '<div class="field"><label for="p-status">Status</label><select class="select" id="p-status">'
      + ['planned', 'active', 'paused', 'completed'].map(function (s) {
          return '<option value="' + s + '"' + (p.status === s ? ' selected' : '') + '>' + s.charAt(0).toUpperCase() + s.slice(1) + '</option>';
        }).join('')
      + '</select></div>'
      + '<div class="field"><label for="p-due">Due Date</label><input type="date" class="input" id="p-due" value="' + Utils.escapeHtml(p.dueDate || '') + '"></div>'
      + '</div>'
      + '<div class="field"><label for="p-repo">GitHub Repository URL</label><input type="url" class="input" id="p-repo" value="' + Utils.escapeHtml(p.repoUrl || '') + '" placeholder="https://github.com/username/repo"></div>'
      + '<div class="field"><label for="p-ms">Milestones (one per line)</label><textarea class="textarea" id="p-ms">' + Utils.escapeHtml(msLines) + '</textarea></div>';

    Modal.open({
      title: isEdit ? 'Edit Project' : 'New Project',
      body: body,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: isEdit ? 'Save' : 'Create Project',
          variant: 'primary',
          onClick: function (el, close) {
            var name = el.querySelector('#p-name').value.trim();
            if (!name) { Notifications.error('Project name is required'); return; }
            var oldDone = {};
            (p.milestones || []).forEach(function (m) { oldDone[m.title] = Boolean(m.done); });
            var milestones = el.querySelector('#p-ms').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (line) {
              return { id: Utils.uid('pms'), title: line, done: Boolean(oldDone[line]) };
            });

            DB.put('projects', {
              id: isEdit ? p.id : Utils.uid('proj'),
              name: name,
              description: el.querySelector('#p-desc').value.trim(),
              status: el.querySelector('#p-status').value,
              dueDate: el.querySelector('#p-due').value,
              repoUrl: el.querySelector('#p-repo').value.trim(),
              milestones: milestones,
              createdAt: isEdit ? p.createdAt : new Date().toISOString()
            }).then(function () {
              close();
              Notifications.success(isEdit ? 'Project updated' : 'Project created');
              Router.render();
            }).catch(function (err) { Notifications.error(err.message); });
          }
        }
      ]
    });
  }

  function render(container) {
    return DB.getAll('projects').then(function (projects) {
      projects.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      var byId = {};
      projects.forEach(function (p) { byId[p.id] = p; });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head">'
        + '<div><h2>Projects</h2><p class="page-sub">Manage builds, milestones, and repository links.</p></div>'
        + '<button type="button" class="btn btn-primary" id="new-proj-btn">' + Utils.icon('plus') + '<span>New Project</span></button>'
        + '</div>'
        + (projects.length
          ? '<div class="grid-2">' + projects.map(function (p) {
              var pct = projectProgress(p);
              var repo = safeUrl(p.repoUrl);
              var msHtml = (p.milestones || []).map(function (m, idx) {
                return '<button type="button" class="list-item" style="width:100%;text-align:left;padding:7px 10px" data-proj="' + Utils.escapeHtml(p.id) + '" data-pms="' + idx + '">'
                  + '<span class="row" style="gap:8px">'
                  + '<span class="checkbox' + (m.done ? ' checked' : '') + '">' + (m.done ? Utils.icon('check') : '') + '</span>'
                  + '<span class="' + (m.done ? 'task-done-title' : '') + '">' + Utils.escapeHtml(m.title) + '</span>'
                  + '</span></button>';
              }).join('');
              return '<div class="card">'
                + '<div class="row-between">'
                + '<div><div style="font-weight:600;font-size:15px">' + Utils.escapeHtml(p.name) + '</div>'
                + '<div class="row" style="margin-top:4px;gap:6px">'
                + '<span class="badge">' + Utils.escapeHtml(p.status || 'active') + '</span>'
                + (p.dueDate ? '<span class="text-muted" style="font-size:11px">Due ' + Utils.escapeHtml(Utils.formatDate(p.dueDate)) + '</span>' : '')
                + (repo ? '<a class="badge" href="' + Utils.escapeHtml(repo) + '" target="_blank" rel="noopener noreferrer">GitHub ' + Utils.icon('external') + '</a>' : '')
                + '</div></div>'
                + '<div class="row">'
                + '<button type="button" class="icon-btn" data-edit="' + Utils.escapeHtml(p.id) + '" aria-label="Edit project">' + Utils.icon('edit') + '</button>'
                + '<button type="button" class="icon-btn" data-del="' + Utils.escapeHtml(p.id) + '" aria-label="Delete project">' + Utils.icon('trash') + '</button>'
                + '</div></div>'
                + (p.description ? '<p class="muted" style="font-size:12px;margin-top:8px">' + Utils.escapeHtml(p.description) + '</p>' : '')
                + '<div style="margin-top:12px">'
                + '<div class="row-between" style="font-size:12px;margin-bottom:6px"><span class="muted">Completion</span><strong>' + pct + '%</strong></div>'
                + '<div class="progress"><div class="progress-bar' + (pct === 100 ? ' success' : '') + '" style="width:' + pct + '%"></div></div>'
                + '</div>'
                + (msHtml ? '<div class="stack" style="gap:6px;margin-top:12px">' + msHtml + '</div>' : '')
                + '</div>';
            }).join('') + '</div>'
          : '<div class="card"><div class="empty-state">' + Utils.icon('folder') + '<h3>No projects yet</h3><p>Create a project to organize deliverables, deadlines, and GitHub links.</p></div></div>')
        + '</div>';

      document.getElementById('new-proj-btn').addEventListener('click', function () { openProjectModal(null); });
      container.querySelectorAll('[data-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () { openProjectModal(byId[btn.getAttribute('data-edit')]); });
      });
      container.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = byId[btn.getAttribute('data-del')];
          if (!p) return;
          Modal.confirm('Delete project', 'Delete "' + p.name + '"?', function () {
            DB.remove('projects', p.id).then(function () { Notifications.info('Project deleted'); Router.render(); });
          }, 'Delete');
        });
      });
      container.querySelectorAll('[data-pms]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = byId[btn.getAttribute('data-proj')];
          var idx = Number(btn.getAttribute('data-pms'));
          if (!p || !p.milestones || !p.milestones[idx]) return;
          p.milestones[idx].done = !p.milestones[idx].done;
          DB.put('projects', p).then(function () { Router.render(); }).catch(function (err) { Notifications.error(err.message); });
        });
      });
    });
  }

  window.ProjectsModule = { progress: projectProgress };
  Router.register('projects', { title: 'Projects', icon: 'folder', render: render });
})();
