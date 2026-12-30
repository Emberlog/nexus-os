(function () {
  Router.register('backup', {
    title: 'Data & Backups',
    render(root) {
      Utils.stub(root, 'database', 'Data & Backups',
        'JSON export, import, validation and restore arrive in Phase 4.');
    }
  });
})();
