(function () {
  Router.register('analytics', {
    title: 'Analytics',
    render(root) {
      Utils.stub(root, 'chart', 'Analytics Center',
        'Real-data reports arrive in Phase 3. No fabricated statistics — empty states until you have data.');
    }
  });
})();
