/* ============ App bootstrap ============ */
document.addEventListener('DOMContentLoaded', async function () {
  // 1. Open database
  await DB.open();
  if (DB.isFallback()) {
    Notifications.info('Running in fallback storage mode. Data is saved to LocalStorage.');
  }

  // 2. Sidebar
  Sidebar.init();

  // 3. Register command palette commands
  registerCommands();

  // 4. Global shortcuts
  bindShortcuts();

  // 5. Header actions
  bindHeaderActions();

  // 6. Router events
  Router.onChange((name) => {
    Sidebar.setActive(name);
    const route = { dashboard: 'Overview', capture: 'Quick Capture', tasks: 'Tasks',
      habits: 'Habits', goals: 'Goals', calendar: 'Calendar', learning: 'Learning',
      projects: 'Projects', finance: 'Finance', analytics: 'Analytics',
      assistant: 'AI Assistant', settings: 'Settings', backup: 'Data & Backups' }[name];
    const titleEl = document.getElementById('page-title');
    if (titleEl && route) titleEl.textContent = route;
  });

  // 7. Init router
  Router.init();
});

function registerCommands() {
  const nav = [
    ['dashboard', 'Overview', 'home'],
    ['capture', 'Quick Capture', 'zap'],
    ['tasks', 'Tasks', 'check-square'],
    ['calendar', 'Calendar', 'calendar'],
    ['goals', 'Goals', 'target'],
    ['habits', 'Habits', 'repeat'],
    ['learning', 'Learning', 'book'],
    ['projects', 'Projects', 'folder'],
    ['finance', 'Finance', 'wallet'],
    ['analytics', 'Analytics', 'chart'],
    ['assistant', 'AI Assistant', 'bot'],
    ['settings', 'Settings', 'settings'],
    ['backup', 'Data & Backups', 'database']
  ];

  nav.forEach(([name, label]) => {
    Palette.register({
      label: 'Go to ' + label,
      hint: '#/' + name,
      keywords: 'navigate open ' + label,
      run: () => Router.navigate(name)
    });
  });

  Palette.register({
    label: 'Create new note',
    hint: 'Quick Capture',
    keywords: 'note capture idea',
    run: () => Router.navigate('capture')
  });

  Palette.register({
    label: 'Open settings',
    hint: 'Settings',
    keywords: 'preferences config',
    run: () => Router.navigate('settings')
  });
}

function bindShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K → command palette
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      Palette.open();
    }
    // Escape closes palette is handled by Modal
  });
}

function bindHeaderActions() {
  const searchTrigger = document.getElementById('search-trigger');
  const quickAdd = document.getElementById('quick-add');
  const notifBtn = document.getElementById('notif-btn');

  if (searchTrigger) {
    searchTrigger.addEventListener('click', () => Palette.open());
  }

  if (quickAdd) {
    quickAdd.addEventListener('click', () => Router.navigate('capture'));
  }

  if (notifBtn) {
    notifBtn.addEventListener('click', () => {
      Notifications.info('No notifications yet.');
    });
  }
}
