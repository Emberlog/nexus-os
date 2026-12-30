(function () {
  Router.register('settings', {
    title: 'Settings',
    render(root) {
      Utils.stub(root, 'settings', 'Settings',
        'Appearance, date/time format, first day of week and notification preferences arrive in Phase 4.');
    }
  });
})();
