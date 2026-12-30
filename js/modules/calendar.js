/* js/modules/calendar.js */
(function () {
  'use strict';

  var now = new Date();
  var viewYear = now.getFullYear();
  var viewMonth = now.getMonth();

  function openEventModal(ev, defaultDate) {
    var isEdit = Boolean(ev);
    var dStr = defaultDate || Utils.todayStr();
    var e = ev || { title: '', description: '', start: dStr + 'T09:00', end: dStr + 'T10:00' };

    var body = '<div class="field"><label for="ev-title">Event Title</label><input class="input" id="ev-title" value="' + Utils.escapeHtml(e.title) + '" placeholder="Team sync, Dentist..."></div>'
      + '<div class="field"><label for="ev-desc">Description</label><textarea class="textarea" id="ev-desc">' + Utils.escapeHtml(e.description || '') + '</textarea></div>'
      + '<div class="grid-2">'
      + '<div class="field"><label for="ev-start">Start</label><input type="datetime-local" class="input" id="ev-start" value="' + Utils.escapeHtml(e.start || '') + '"></div>'
      + '<div class="field"><label for="ev-end">End</label><input type="datetime-local" class="input" id="ev-end" value="' + Utils.escapeHtml(e.end || '') + '"></div>'
      + '</div>';

    var actions = [{ label: 'Cancel', variant: 'ghost', onClick: Modal.close }];
    if (isEdit) {
      actions.unshift({
        label: 'Delete',
        variant: 'danger',
        onClick: function () {
          Modal.confirm('Delete event', 'Delete "' + e.title + '"?', function () {
            DB.remove('events', e.id).then(function () { Notifications.info('Event deleted'); Router.render(); });
          }, 'Delete');
        }
      });
    }
    actions.push({
      label: isEdit ? 'Save Event' : 'Create Event',
      variant: 'primary',
      onClick: function (el, close) {
        var title = el.querySelector('#ev-title').value.trim();
        var start = el.querySelector('#ev-start').value;
        var end = el.querySelector('#ev-end').value;
        if (!title || !start) { Notifications.error('Title and start time are required'); return; }
        DB.put('events', {
          id: isEdit ? e.id : Utils.uid('ev'),
          title: title,
          description: el.querySelector('#ev-desc').value.trim(),
          start: start,
          end: end || start,
          createdAt: isEdit ? e.createdAt : new Date().toISOString()
        }).then(function () {
          close();
          Notifications.success(isEdit ? 'Event updated' : 'Event created');
          Router.render();
        }).catch(function (err) { Notifications.error(err.message); });
      }
    });

    Modal.open({ title: isEdit ? 'Edit Event' : 'New Event', body: body, actions: actions });
  }

  function openDayModal(dateStr, dayEvents) {
    var sorted = dayEvents.slice().sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); });
    var listHtml = sorted.length
      ? '<div class="stack" style="gap:8px">' + sorted.map(function (ev) {
          return '<div class="list-item">'
            + '<div style="min-width:0;flex:1">'
            + '<div style="font-weight:500">' + Utils.escapeHtml(ev.title) + '</div>'
            + '<div class="text-muted" style="font-size:11px">' + Utils.escapeHtml(Utils.formatTime(ev.start)) + (ev.end ? ' — ' + Utils.escapeHtml(Utils.formatTime(ev.end)) : '') + '</div>'
            + (ev.description ? '<div class="muted" style="font-size:12px;margin-top:2px">' + Utils.escapeHtml(ev.description) + '</div>' : '')
            + '</div>'
            + '<button type="button" class="btn btn-sm" data-day-edit="' + Utils.escapeHtml(ev.id) + '">Edit</button>'
            + '</div>';
        }).join('') + '</div>'
      : '<div class="empty-state">' + Utils.icon('calendar') + '<h3>No events</h3><p>Nothing scheduled for this day.</p></div>';

    Modal.open({
      title: Utils.formatDate(dateStr),
      body: listHtml,
      actions: [
        { label: 'Close', variant: 'ghost', onClick: Modal.close },
        { label: 'Add Event', variant: 'primary', onClick: function () { openEventModal(null, dateStr); } }
      ]
    });

    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.querySelectorAll('[data-day-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-day-edit');
          var found = sorted.find(function (x) { return x.id === id; });
          if (found) openEventModal(found, dateStr);
        });
      });
    }
  }

  function render(container) {
    return DB.getAll('events').then(function (events) {
      var today = Utils.todayStr();
      var firstDaySetting = Number(Settings.get('firstDayOfWeek')) || 0;
      var dayNames = firstDaySetting === 1
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

      var firstOfMonth = new Date(viewYear, viewMonth, 1);
      var offset = (firstOfMonth.getDay() - firstDaySetting + 7) % 7;
      var gridStart = new Date(viewYear, viewMonth, 1 - offset);

      var byDate = {};
      events.forEach(function (ev) {
        var d = String(ev.start || '').slice(0, 10);
        if (!d) return;
        if (!byDate[d]) byDate[d] = [];
        byDate[d].push(ev);
      });

      var cells = [];
      for (var i = 0; i < 42; i++) {
        var dt = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
        var dStr = Utils.toDateStr(dt);
        var outside = dt.getMonth() !== viewMonth;
        var list = (byDate[dStr] || []).slice().sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); });
        var pills = list.slice(0, 3).map(function (ev) {
          return '<div class="cal-pill">' + Utils.escapeHtml(ev.title) + '</div>';
        }).join('');
        var more = list.length > 3 ? '<div class="cal-more">+' + (list.length - 3) + ' more</div>' : '';
        cells.push('<button type="button" class="cal-day' + (outside ? ' outside' : '') + (dStr === today ? ' today' : '') + '" data-date="' + dStr + '">'
          + '<span class="cal-day-num">' + dt.getDate() + '</span>' + pills + more + '</button>');
      }

      var monthLabel = firstOfMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head">'
        + '<div><h2>Calendar</h2><p class="page-sub">' + Utils.escapeHtml(monthLabel) + '</p></div>'
        + '<div class="row">'
        + '<button type="button" class="btn btn-sm" id="cal-prev" aria-label="Previous month">' + Utils.icon('chevron-left') + '</button>'
        + '<button type="button" class="btn btn-sm" id="cal-today">Today</button>'
        + '<button type="button" class="btn btn-sm" id="cal-next" aria-label="Next month">' + Utils.icon('chevron-right') + '</button>'
        + '<button type="button" class="btn btn-primary" id="new-ev-btn">' + Utils.icon('plus') + '<span>New Event</span></button>'
        + '</div></div>'
        + '<div class="card">'
        + '<div class="cal-weekdays">' + dayNames.map(function (d) { return '<div class="cal-weekday">' + d + '</div>'; }).join('') + '</div>'
        + '<div class="cal-grid">' + cells.join('') + '</div>'
        + '</div>'
        + '</div>';

      document.getElementById('cal-prev').addEventListener('click', function () {
        viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } Router.render();
      });
      document.getElementById('cal-next').addEventListener('click', function () {
        viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } Router.render();
      });
      document.getElementById('cal-today').addEventListener('click', function () {
        var n = new Date(); viewYear = n.getFullYear(); viewMonth = n.getMonth(); Router.render();
      });
      document.getElementById('new-ev-btn').addEventListener('click', function () { openEventModal(null, today); });
      container.querySelectorAll('.cal-day').forEach(function (cell) {
        cell.addEventListener('click', function () {
          var d = cell.getAttribute('data-date');
          openDayModal(d, byDate[d] || []);
        });
      });
    });
  }

  window.CalendarModule = { openCreate: function () { openEventModal(null, Utils.todayStr()); } };
  Router.register('calendar', { title: 'Calendar', icon: 'calendar', render: render });
})();
