(function () {
  Router.register('calendar', { title: 'Calendar', render: renderCalendar });

  let viewDate = new Date();

  async function renderCalendar(root) {
    const events = await DB.getAll('events');
    const y = viewDate.getFullYear(), m = viewDate.getMonth();
    const first = new Date(y, m, 1);
    const startDay = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const monthName = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const todayStr = Utils.todayStr();

    const cells = [];
    for (let i = 0; i < startDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);

    const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>Calendar</h2><p>Plan your events and see what\'s ahead.</p></div>' +
        '<button class="btn btn-primary" id="new-event-btn">' + Utils.icon('plus') + 'New Event</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="cal-header">' +
          '<div class="cal-nav">' +
            '<button class="icon-btn" id="cal-prev">' + Utils.icon('chevron-left') + '</button>' +
            '<div class="cal-title">' + Utils.escapeHtml(monthName) + '</div>' +
            '<button class="icon-btn" id="cal-next">' + Utils.icon('chevron-right') + '</button>' +
          '</div>' +
          '<button class="btn btn-ghost btn-sm" id="cal-today">Today</button>' +
        '</div>' +
        '<div class="cal-grid">' +
          dow.map((d) => '<div class="cal-dow">' + d + '</div>').join('') +
          cells.map((d) => {
            if (!d) return '<div class="cal-day other-month"></div>';
            const dateStr = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            const dayEvents = events.filter((e) => (e.start || '').slice(0, 10) === dateStr);
            return '<div class="cal-day' + (dateStr === todayStr ? ' today' : '') + '" data-date="' + dateStr + '">' +
              '<div class="cal-day-num">' + d + '</div>' +
              dayEvents.slice(0, 3).map((e) => '<div class="cal-event">' + Utils.escapeHtml(e.title) + '</div>').join('') +
              (dayEvents.length > 3 ? '<div class="cal-event muted">+' + (dayEvents.length - 3) + ' more</div>' : '') +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';

    document.getElementById('cal-prev').addEventListener('click', () => { viewDate.setMonth(viewDate.getMonth() - 1); renderCalendar(root); });
    document.getElementById('cal-next').addEventListener('click', () => { viewDate.setMonth(viewDate.getMonth() + 1); renderCalendar(root); });
    document.getElementById('cal-today').addEventListener('click', () => { viewDate = new Date(); renderCalendar(root); });
    document.getElementById('new-event-btn').addEventListener('click', () => openEventForm(null, () => renderCalendar(root)));
    root.querySelectorAll('[data-date]').forEach((d) => {
      d.addEventListener('click', () => openDayView(d.dataset.date, root));
    });
  }

  async function openDayView(date, root) {
    const events = (await DB.getAll('events')).filter((e) => (e.start || '').slice(0, 10) === date);
    const html =
      '<div style="margin-bottom:12px;"><strong>' + Utils.escapeHtml(Utils.formatDate(date)) + '</strong></div>' +
      (events.length
        ? '<div class="list">' + events.map((e) =>
            '<div class="list-item">' +
              Utils.icon('calendar') +
              '<span class="list-item-text">' + Utils.escapeHtml(e.title) + '</span>' +
              '<span class="list-item-meta">' + (e.start ? Utils.escapeHtml(Utils.formatTime(e.start)) : '') + '</span>' +
              '<button class="icon-btn" data-edit-e="' + Utils.escapeHtml(e.id) + '">' + Utils.icon('edit') + '</button>' +
              '<button class="icon-btn" data-del-e="' + Utils.escapeHtml(e.id) + '">' + Utils.icon('trash') + '</button>' +
            '</div>'
          ).join('') + '</div>'
        : '<div class="muted" style="padding:12px 0;font-size:13px;">No events on this day.</div>');

    Modal.open({
      title: Utils.formatDate(date),
      content: html,
      actions: [{ label: 'Add Event', variant: 'primary', onClick: () => { Modal.close(); openEventForm({ start: date + 'T09:00' }, () => renderCalendar(root)); } }]
    });

    document.querySelectorAll('[data-edit-e]').forEach((b) => {
      b.addEventListener('click', async () => {
        const e = await DB.get('events', b.dataset.editE);
        Modal.close();
        openEventForm(e, () => renderCalendar(root));
      });
    });
    document.querySelectorAll('[data-del-e]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Delete this event?')) return;
        await DB.remove('events', b.dataset.delE);
        Notifications.info('Event deleted');
        Modal.close();
        renderCalendar(root);
      });
    });
  }

  function openEventForm(existing, onSave) {
    const e = existing || {};
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Title</label><input class="input" id="ef-title" value="' + Utils.escapeHtml(e.title || '') + '" required></div>' +
      '<div class="field"><label>Description</label><textarea class="textarea" id="ef-desc">' + Utils.escapeHtml(e.description || '') + '</textarea></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
        '<div class="field"><label>Start</label><input class="input" type="datetime-local" id="ef-start" value="' + Utils.escapeHtml((e.start || '').slice(0, 16)) + '"></div>' +
        '<div class="field"><label>End</label><input class="input" type="datetime-local" id="ef-end" value="' + Utils.escapeHtml((e.end || '').slice(0, 16)) + '"></div>' +
      '</div>';

    Modal.open({
      title: existing ? 'Edit Event' : 'New Event',
      content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: existing ? 'Save' : 'Create', variant: 'primary', onClick: async (overlay) => {
          const title = overlay.querySelector('#ef-title').value.trim();
          if (!title) { Notifications.error('Title required'); return; }
          await DB.put('events', {
            id: existing ? e.id : Utils.uid(),
            title,
            description: overlay.querySelector('#ef-desc').value.trim(),
            start: overlay.querySelector('#ef-start').value,
            end: overlay.querySelector('#ef-end').value,
            createdAt: existing ? e.createdAt : new Date().toISOString()
          });
          Modal.close();
          Notifications.success(existing ? 'Event updated' : 'Event created');
          onSave();
        }}
      ]
    });
  }
})();
