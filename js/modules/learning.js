(function () {
  Router.register('learning', {
    title: 'Learning',
    render(root) {
      Utils.stub(root, 'book', 'Learning Center',
        'Subjects, resources, study sessions and progress arrive in Phase 3.');
    }
  });
})();
