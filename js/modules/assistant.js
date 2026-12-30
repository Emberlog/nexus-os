(function () {
  Router.register('assistant', {
    title: 'AI Assistant',
    render(root) {
      Utils.stub(root, 'bot', 'AI Assistant (Not Configured)',
        'AI features are future-ready and disabled until a secure provider is configured. NEXUS OS works fully without AI.');
    }
  });
})();
