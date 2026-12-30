/* js/modules/learning.js */
(function () {
  'use strict';

  function openSubjectModal(subject) {
    var isEdit = Boolean(subject);
    var s = subject || { name: '', description: '', category: '' };
    var body = '<div class="field"><label for="s-name">Subject Name</label><input class="input" id="s-name" value="' + Utils.escapeHtml(s.name) + '" placeholder="Algorithms, Spanish, Design..."></div>'
      + '<div class="field"><label for="s-desc">Description</label><textarea class="textarea" id="s-desc">' + Utils.escapeHtml(s.description || '') + '</textarea></div>'
      + '<div class="field"><label for="s-cat">Category</label><input class="input" id="s-cat" value="' + Utils.escapeHtml(s.category || '') + '" placeholder="Computer Science, Language..."></div>';

    Modal.open({
      title: isEdit ? 'Edit Subject' : 'New Subject',
      body: body,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: isEdit ? 'Save' : 'Create Subject',
          variant: 'primary',
          onClick: function (el, close) {
            var name = el.querySelector('#s-name').value.trim();
            if (!name) { Notifications.error('Subject name is required'); return; }
            DB.put('subjects', {
              id: isEdit ? s.id : Utils.uid('subj'),
              name: name,
              description: el.querySelector('#s-desc').value.trim(),
              category: el.querySelector('#s-cat').value.trim(),
              createdAt: isEdit ? s.createdAt : new Date().toISOString()
            }).then(function () {
              close();
              Notifications.success(isEdit ? 'Subject updated' : 'Subject created');
              Router.render();
            }).catch(function (err) { Notifications.error(err.message); });
          }
        }
      ]
    });
  }

  function openSessionModal(subjects, defaultSubjectId) {
    if (!subjects.length) {
      Notifications.info('Create a subject before logging a study session');
      return;
    }
    var opts = subjects.map(function (s) {
      return '<option value="' + Utils.escapeHtml(s.id) + '"' + (s.id === defaultSubjectId ? ' selected' : '') + '>' + Utils.escapeHtml(s.name) + '</option>';
    }).join('');
    var body = '<div class="field"><label for="ls-subj">Subject</label><select class="select" id="ls-subj">' + opts + '</select></div>'
      + '<div class="grid-2">'
      + '<div class="field"><label for="ls-min">Duration (minutes)</label><input type="number" min="1" class="input" id="ls-min" value="45"></div>'
      + '<div class="field"><label for="ls-date">Date</label><input type="date" class="input" id="ls-date" value="' + Utils.todayStr() + '"></div>'
      + '</div>'
      + '<div class="field"><label for="ls-notes">Session Notes</label><textarea class="textarea" id="ls-notes" placeholder="Topics covered, takeaways..."></textarea></div>';

    Modal.open({
      title: 'Log Study Session',
      body: body,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: 'Log Session',
          variant: 'primary',
          onClick: function (el, close) {
            var subjectId = el.querySelector('#ls-subj').value;
            var minutes = Number(el.querySelector('#ls-min').value);
            var date = el.querySelector('#ls-date').value || Utils.todayStr();
            if (!minutes || minutes <= 0) { Notifications.error('Enter a valid duration in minutes'); return; }
            DB.put('sessions', {
              id: Utils.uid('sess'),
              subjectId: subjectId,
              duration: Math.round(minutes),
              date: date,
              notes: el.querySelector('#ls-notes').value.trim(),
              createdAt: new Date().toISOString()
            }).then(function () {
              close();
              Notifications.success('Study session logged');
              Router.render();
            }).catch(function (err) { Notifications.error(err.message); });
          }
        }
      ]
    });
  }

  function render(container) {
    return Promise.all([DB.getAll('subjects'), DB.getAll('sessions')]).then(function (res) {
      var subjects = res[0];
      var sessions = res[1].sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
      var byId = {};
      subjects.forEach(function (s) { byId[s.id] = s; });

      var sessBySubj = {};
      sessions.forEach(function (se) {
        if (!sessBySubj[se.subjectId]) sessBySubj[se.subjectId] = [];
        sessBySubj[se.subjectId].push(se);
      });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head">'
        + '<div><h2>Learning Center</h2><p class="page-sub">Track subjects and log focused study sessions.</p></div>'
        + '<div class="row">'
        + '<button type="button" class="btn" id="log-session-btn">' + Utils.icon('plus') + '<span>Log Session</span></button>'
        + '<button type="button" class="btn btn-primary" id="new-subject-btn">' + Utils.icon('plus') + '<span>New Subject</span></button>'
        + '</div></div>'
        + (subjects.length
          ? '<div class="grid-2">' + subjects.map(function (s) {
              var list = sessBySubj[s.id] || [];
              var totalMins = list.reduce(function (sum, x) { return sum + (Number(x.duration) || 0); }, 0);
              return '<div class="card">'
                + '<div class="row-between">'
                + '<div><div style="font-weight:600;font-size:15px">' + Utils.escapeHtml(s.name) + '</div>'
                + (s.category ? '<span class="badge" style="margin-top:4px">' + Utils.escapeHtml(s.category) + '</span>' : '')
                + '</div>'
                + '<div class="row">'
                + '<button type="button" class="btn btn-sm" data-log="' + Utils.escapeHtml(s.id) + '">Log</button>'
                + '<button type="button" class="icon-btn" data-edit="' + Utils.escapeHtml(s.id) + '" aria-label="Edit subject">' + Utils.icon('edit') + '</button>'
                + '<button type="button" class="icon-btn" data-del="' + Utils.escapeHtml(s.id) + '" aria-label="Delete subject">' + Utils.icon('trash') + '</button>'
                + '</div></div>'
                + (s.description ? '<p class="muted" style="font-size:12px;margin-top:8px">' + Utils.escapeHtml(s.description) + '</p>' : '')
                + '<div class="row" style="margin-top:12px;gap:16px;font-size:12px">'
                + '<span><strong>' + list.length + '</strong> <span class="muted">sessions</span></span>'
                + '<span><strong>' + Utils.escapeHtml(Utils.formatDuration(totalMins)) + '</strong> <span class="muted">total time</span></span>'
                + '</div>'
                + (list.length
                  ? '<div class="stack" style="gap:6px;margin-top:12px">' + list.slice(0, 3).map(function (se) {
                      return '<div class="list-item" style="padding:7px 10px">'
                        + '<div style="min-width:0;flex:1"><span style="font-size:12px">' + Utils.escapeHtml(Utils.formatDate(se.date)) + ' · ' + Utils.escapeHtml(Utils.formatDuration(se.duration)) + '</span>'
                        + (se.notes ? '<div class="muted" style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + Utils.escapeHtml(se.notes) + '</div>' : '')
                        + '</div>'
                        + '<button type="button" class="icon-btn" data-del-sess="' + Utils.escapeHtml(se.id) + '" aria-label="Delete session">' + Utils.icon('trash') + '</button>'
                        + '</div>';
                    }).join('') + '</div>'
                  : '')
                + '</div>';
            }).join('') + '</div>'
          : '<div class="card"><div class="empty-state">' + Utils.icon('book') + '<h3>No subjects yet</h3><p>Add a subject you are studying and log your sessions to track hours.</p></div></div>')
        + '</div>';

      document.getElementById('new-subject-btn').addEventListener('click', function () { openSubjectModal(null); });
      document.getElementById('log-session-btn').addEventListener('click', function () { openSessionModal(subjects, subjects[0] && subjects[0].id); });

      container.querySelectorAll('[data-log]').forEach(function (btn) {
        btn.addEventListener('click', function () { openSessionModal(subjects, btn.getAttribute('data-log')); });
      });
      container.querySelectorAll('[data-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () { openSubjectModal(byId[btn.getAttribute('data-edit')]); });
      });
      container.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var s = byId[btn.getAttribute('data-del')];
          if (!s) return;
          Modal.confirm('Delete subject', 'Delete "' + s.name + '" and all of its study sessions?', function () {
            var rel = sessBySubj[s.id] || [];
            Promise.all([DB.remove('subjects', s.id)].concat(rel.map(function (se) { return DB.remove('sessions', se.id); })))
              .then(function () { Notifications.info('Subject and sessions deleted'); Router.render(); })
              .catch(function (err) { Notifications.error(err.message); });
          }, 'Delete');
        });
      });
      container.querySelectorAll('[data-del-sess]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-del-sess');
          Modal.confirm('Delete session', 'Delete this study session?', function () {
            DB.remove('sessions', id).then(function () { Notifications.info('Session deleted'); Router.render(); });
          }, 'Delete');
        });
      });
    });
  }

  Router.register('learning', { title: 'Learning', icon: 'book', render: render });
})();
