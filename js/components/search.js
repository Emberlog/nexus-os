(function () {
  // Registers "search data" commands dynamically into Palette when it's opened.
  // We hook via a small extension: Palette.open is called on Ctrl+K.
  // Simpler: add commands on app boot that search all data on demand.

  window.SearchData = {
    async run(query) {
      if (!query || query.length < 2) return [];
      const q = query.toLowerCase();
      const [tasks, goals, notes, projects, habits, events] = await Promise.all([
        DB.getAll('tasks'), DB.getAll('goals'), DB.getAll('notes'),
        DB.getAll('projects'), DB.getAll('habits'), DB.getAll('events')
      ]);
      const out = [];
      tasks.forEach((t) => { if ((t.title || '').toLowerCase().includes(q)) out.push({ label: 'Task: ' + t.title, hint: 'Tasks', run: () => Router.navigate('tasks') }); });
      goals.forEach((g) => { if ((g.title || '').toLowerCase().includes(q)) out.push({ label: 'Goal: ' + g.title, hint: 'Goals', run: () => Router.navigate('goals') }); });
      notes.forEach((n) => { if ((n.text || '').toLowerCase().includes(q)) out.push({ label: 'Note: ' + n.text.slice(0, 60), hint: 'Capture', run: () => Router.navigate('capture') }); });
      projects.forEach((p) => { if ((p.name || '').toLowerCase().includes(q)) out.push({ label: 'Project: ' + p.name, hint: 'Projects', run: () => Router.navigate('projects') }); });
      habits.forEach((h) => { if ((h.name || '').toLowerCase().includes(q)) out.push({ label: 'Habit: ' + h.name, hint: 'Habits', run: () => Router.navigate('habits') }); });
      events.forEach((e) => { if ((e.title || '').toLowerCase().includes(q)) out.push({ label: 'Event: ' + e.title, hint: 'Calendar', run: () => Router.navigate('calendar') }); });
      return out.slice(0, 8);
    }
  };
})();
