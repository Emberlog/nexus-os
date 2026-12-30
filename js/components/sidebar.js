/* ============ Sidebar controller ============ */
const Sidebar = (function () {
  const MOBILE_BREAKPOINT = 768;

  function isMobile() {
    return window.innerWidth <= MOBILE_BREAKPOINT;
  }

  function getEls() {
    return {
      sidebar: document.getElementById('sidebar'),
      overlay: document.getElementById('sidebar-overlay'),
      menuBtn: document.getElementById('menu-toggle'),
      closeBtn: document.getElementById('sidebar-close'),
      collapseBtn: document.getElementById('sidebar-collapse')
    };
  }

  function openDrawer() {
    const { sidebar, overlay } = getEls();
    sidebar.classList.add('open');
    overlay.classList.add('show');
  }

  function closeDrawer() {
    const { sidebar, overlay } = getEls();
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
  }

  function toggleCollapse() {
    const { sidebar } = getEls();
    const collapsed = sidebar.classList.toggle('collapsed');
    Settings.set('sidebarCollapsed', collapsed);
  }

  function setActive(name) {
    document.querySelectorAll('.nav-item').forEach((el) => {
      if (el.dataset.route === name) el.classList.add('active');
      else el.classList.remove('active');
    });
  }

  function init() {
    const { sidebar, overlay, menuBtn, closeBtn, collapseBtn } = getEls();

    // Restore collapsed state (desktop only)
    if (!isMobile() && Settings.get('sidebarCollapsed')) {
      sidebar.classList.add('collapsed');
    }

    menuBtn.addEventListener('click', () => {
      if (isMobile()) openDrawer();
      else toggleCollapse();
    });

    closeBtn.addEventListener('click', closeDrawer);
    overlay.addEventListener('click', closeDrawer);

    collapseBtn.addEventListener('click', toggleCollapse);

    // Close drawer after nav click on mobile
    document.querySelectorAll('.nav-item').forEach((el) => {
      el.addEventListener('click', () => {
        if (isMobile()) closeDrawer();
      });
    });

    // Handle resize transitions
    window.addEventListener('resize', () => {
      if (isMobile()) {
        sidebar.classList.remove('collapsed');
        closeDrawer();
      } else {
        closeDrawer();
        if (Settings.get('sidebarCollapsed')) sidebar.classList.add('collapsed');
      }
    });

    // Esc closes drawer
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isMobile()) closeDrawer();
    });
  }

  return { init, setActive, openDrawer, closeDrawer };
})();
