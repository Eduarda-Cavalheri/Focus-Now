//dark mode toggle
const themeButton = document.querySelector('.theme-toggle');

themeButton.addEventListener('click', function() {
    document.body.classList.toggle('dark-mode');
});


//Navegação entre abas
const navTriggers = document.querySelectorAll('[data-target]');
const sidebarLinks = document.querySelectorAll('.sidebar-nav a');
const pageSections = document.querySelectorAll('.page-section');

function switchTab(targetId) {
    pageSections.forEach(section => {
        section.classList.toggle('active', section.id === targetId);
    });

    sidebarLinks.forEach(link => {
        link.classList.toggle('active', link.dataset.target === targetId);
    });
}

navTriggers.forEach(trigger => {
    trigger.addEventListener('click', function (event){
        event.preventDefault();
        const targetId = this.dataset.target;
        switchTab(targetId);
    });
});

// Manual sidebar collapse/expand toggle
const sidebar = document.querySelector('.sidebar');
const sidebarToggleBtn = document.getElementById('sidebar-toggle');
const SIDEBAR_STORAGE_KEY = 'focusnow_sidebar_collapsed';

if (sidebar && sidebarToggleBtn) {
    const isSavedCollapsed = localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    if (isSavedCollapsed) {
        sidebar.classList.add('collapsed');
        sidebarToggleBtn.title = 'Expand sidebar';
    }

    sidebarToggleBtn.addEventListener('click', function () {
        const isCollapsed = sidebar.classList.toggle('collapsed');

        sidebarToggleBtn.title = isCollapsed ? 'Expand sidebar' : 'Collapse sidebar';

        localStorage.setItem(SIDEBAR_STORAGE_KEY, isCollapsed);
    })
}
