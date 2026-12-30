(function () {
  Router.register('habits', {
    title: 'Habits',
    render(root) {
      Utils.stub(root, 'repeat', 'Habit Tracker',
        'Daily check-ins, streaks and history arrive in Phase 2.');
    }
  });
})();
