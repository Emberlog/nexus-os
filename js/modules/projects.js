(function () {
  Router.register('projects', {
    title: 'Projects',
    render(root) {
      Utils.stub(root, 'folder', 'Project Manager',
        'Projects, milestones, linked tasks and GitHub links arrive in Phase 3.');
    }
  });
})();
