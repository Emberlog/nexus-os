/* js/components/search.js */
(function () {
  'use strict';

  function run(query) {
    var q = String(query || '').trim().toLowerCase();
    if (q.length < 2) return Promise.resolve([]);

    var specs = [
      { store: 'tasks', type: 'Task', route: 'tasks', icon: 'check-square', field: 'title' },
      { store: 'goals', type: 'Goal', route: 'goals', icon: 'target', field: 'title' },
      { store: 'notes', type: 'Note', route: 'capture', icon: 'zap', field: 'text' },
      { store: 'projects', type: 'Project', route: 'projects', icon: 'folder', field: 'name' },
      { store: 'habits', type: 'Habit', route: 'habits', icon: 'repeat', field: 'name' },
      { store: 'events', type: 'Event', route: 'calendar', icon: 'calendar', field: 'title' }
    ];

    return Promise.all(specs.map(function (s) {
      return DB.getAll(s.store).then(function (items) {
        return items.filter(function (item) {
          var main = String(item[s.field] || '').toLowerCase();
          var desc = String(item.description || '').toLowerCase();
          return main.indexOf(q) !== -1 || desc.indexOf(q) !== -1;
        }).map(function (item) {
          return {
            title: String(item[s.field] || 'Untitled'),
            type: s.type,
            icon: s.icon,
            action: function () { Router.navigate(s.route); }
          };
        });
      }).catch(function () { return []; });
    })).then(function (groups) {
      return groups.reduce(function (acc, g) { return acc.concat(g); }, []);
    });
  }

  window.SearchData = { run: run };
})();
