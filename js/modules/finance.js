(function () {
  Router.register('finance', {
    title: 'Finance',
    render(root) {
      Utils.stub(root, 'wallet', 'Finance Tracker',
        'Income, expenses, budgets and charts arrive in Phase 3. All data stays local.');
    }
  });
})();
