(function () {
  Router.register('goals', {
    title: 'Goals',
    render(root) {
      Utils.stub(root, 'target', 'Goals Manager',
        'Long-term and short-term goals with milestones arrive in Phase 2.');
    }
  });
})();
