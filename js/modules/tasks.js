(function () {
  Router.register('tasks', {
    title: 'Tasks',
    render(root) {
      Utils.stub(root, 'check-square', 'Task Manager',
        'Full task management arrives in Phase 2 — create, edit, prioritize, kanban, recurring tasks and more.');
    }
  });
})();
