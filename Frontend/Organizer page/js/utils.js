// ==================== ORGANISER UTILITY FUNCTIONS - API INTEGRATED ====================
// File: Organizer page/js/utils.js

function showToast(message, type = 'info', duration = 4000) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = { success: 'check-circle', error: 'exclamation-circle', warning: 'exclamation-triangle', info: 'info-circle' };
    
    toast.innerHTML = `
        <div class="toast-icon"><i class="fas fa-${icons[type] || 'info-circle'}"></i></div>
        <div class="toast-content">
            <div class="toast-message">${message}</div>
            <div class="toast-progress"></div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>
    `;
    
    document.body.appendChild(toast);
    setTimeout(() => { if (toast.parentElement) toast.remove(); }, duration);
}

function toggleLanguage() {
    const langSpan = document.getElementById('currentLang');
    const currentLang = langSpan.textContent;
    const languages = { 'EN': { next: 'FR', name: 'Français' }, 'FR': { next: 'AR', name: 'العربية' }, 'AR': { next: 'EN', name: 'English' } };
    langSpan.textContent = languages[currentLang].next;
    showToast(`Language changed to ${languages[currentLang].name}`, 'success');
}

function toggleNotificationsDropdown() {
    const dropdown = document.getElementById('notificationsDropdown');
    if (!dropdown) {
        createNotificationsDropdown();
    } else {
        dropdown.classList.toggle('show');
    }
}

function createNotificationsDropdown() {
    const container = document.querySelector('.notification-container');
    const dropdown = document.createElement('div');
    dropdown.id = 'notificationsDropdown';
    dropdown.className = 'notifications-dropdown';
    
    const unread = organiserNotifications.filter(n => !n.read);
    
    dropdown.innerHTML = `
        <div class="dropdown-header">
            <h4>Notifications</h4>
            <button class="btn btn-sm btn-outline" onclick="markAllNotificationsRead()">Mark all as read</button>
        </div>
        <div class="dropdown-content" id="notificationsList">
            ${unread.length > 0 ? unread.slice(0, 5).map(n => `
                <div class="notification-item unread" onclick="handleNotificationClick(${n.id})">
                    <div class="notification-icon" style="background: ${n.color}20; color: ${n.color}"><i class="fas ${n.icon}"></i></div>
                    <div class="notification-content">
                        <div class="notification-title">${escapeHtml(n.title)}</div>
                        <div class="notification-message">${escapeHtml(n.message)}</div>
                        <div class="notification-time">${n.time}</div>
                    </div>
                </div>
            `).join('') : '<div style="text-align: center; padding: 20px;"><p>No new notifications</p></div>'}
        </div>
        <div class="dropdown-footer">
            <button class="btn btn-primary btn-sm" onclick="showAllNotifications()">View All</button>
        </div>
    `;
    
    container.appendChild(dropdown);
    
    setTimeout(() => {
        document.addEventListener('click', function closeDropdown(e) {
            if (!container.contains(e.target)) {
                const dd = document.getElementById('notificationsDropdown');
                if (dd) dd.classList.remove('show');
                document.removeEventListener('click', closeDropdown);
            }
        });
    }, 100);
}

async function handleNotificationClick(id) {
    const notification = organiserNotifications.find(n => n.id === id);
    if (notification) {
        await markNotificationReadAPI(id);
        notification.read = true;
        updateNotificationCount();
        
        switch(notification.type) {
            case 'request': showSection('requests'); break;
            case 'message': showSection('chat'); break;
            case 'payment': showSection('earnings'); break;
            case 'review': showSection('ratings'); break;
            default: showSection('dashboard');
        }
        
        document.getElementById('notificationsDropdown')?.classList.remove('show');
    }
}

async function markAllNotificationsRead() {
    await markAllNotificationsReadAPI();
    organiserNotifications.forEach(n => n.read = true);
    updateNotificationCount();
    document.getElementById('notificationsDropdown')?.remove();
    showToast('All notifications marked as read', 'success');
}

function showAllNotifications() {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <h3 style="margin-bottom: 20px;">All Notifications</h3>
            <div style="max-height: 400px; overflow-y: auto;">
                ${organiserNotifications.map(n => `
                    <div class="notification-item ${n.read ? '' : 'unread'}" onclick="handleNotificationClick(${n.id}); this.closest('.modal').remove();">
                        <div class="notification-icon" style="background: ${n.color}20; color: ${n.color}"><i class="fas ${n.icon}"></i></div>
                        <div class="notification-content">
                            <div class="notification-title">${escapeHtml(n.title)}</div>
                            <div class="notification-message">${escapeHtml(n.message)}</div>
                            <div class="notification-time">${n.time}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div style="text-align: center; margin-top: 20px;">
                <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

function performSearch() {
    const query = document.getElementById('searchInput').value.toLowerCase().trim();
    if (query === '') { showToast('Please enter a search term', 'info'); return; }
    
    const portfolioResults = portfolioItems.filter(item => item.title.toLowerCase().includes(query) || item.description.toLowerCase().includes(query));
    const requestResults = requests.filter(req => req.client.toLowerCase().includes(query) || req.event.toLowerCase().includes(query));
    const eventResults = organiserEvents.filter(event => event.title.toLowerCase().includes(query) || event.client.toLowerCase().includes(query));
    
    showSearchResults(portfolioResults, requestResults, eventResults, query);
}

function showSearchResults(portfolio, requests, events, query) {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    const total = portfolio.length + requests.length + events.length;
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <h3 style="margin-bottom: 20px;">🔍 Search Results for "${escapeHtml(query)}"</h3>
            <p style="color: rgba(255,255,255,0.7); margin-bottom: 15px;">Found ${total} results</p>
            <div style="max-height: 400px; overflow-y: auto;">
                ${renderSearchSection('📸 Portfolio', portfolio, 'portfolio')}
                ${renderSearchSection('📋 Requests', requests, 'requests')}
                ${renderSearchSection('📅 Events', events, 'myEvents')}
                ${total === 0 ? '<p style="text-align: center; padding: 20px;">No results found</p>' : ''}
            </div>
            <div style="text-align: center; margin-top: 20px;">
                <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

function renderSearchSection(title, items, section) {
    if (items.length === 0) return '';
    return `
        <h4 style="color: var(--primary); margin: 10px 0;">${title} (${items.length})</h4>
        ${items.map(item => `
            <div class="search-result-item" onclick="showSection('${section}'); this.closest('.modal').remove();">
                <i class="fas ${section === 'portfolio' ? 'fa-image' : (section === 'requests' ? 'fa-inbox' : 'fa-calendar-check')}"></i>
                <div><strong>${escapeHtml(item.title || item.event)}</strong><br><small>${escapeHtml(item.categoryDisplay || item.client || '')}</small></div>
            </div>
        `).join('')}
    `;
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        showToast('Logged out successfully!', 'success');
        setTimeout(() => { window.location.href = '../Auth page/index.html'; }, 1000);
    }
}

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => section.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    
    document.querySelectorAll('.header-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('onclick')?.includes(sectionId)) tab.classList.add('active');
    });
    
    document.querySelectorAll('.bottom-nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('onclick')?.includes(sectionId)) item.classList.add('active');
    });
    
    switch(sectionId) {
        case 'portfolio': loadPortfolio(); break;
        case 'requests': loadRequests('all'); loadRecentRequests(); break;
        case 'myEvents': loadOrganiserEvents('all'); break;
        case 'earnings': loadEarnings(); loadOrganiserTransactions('all'); break;
        case 'ratings': loadRatings(); loadReviews('all'); break;
        case 'settings': loadSettings(); break;
        case 'chat': loadChatRooms(); document.getElementById('chatRoomsList').style.display = 'grid'; document.getElementById('activeChat').style.display = 'none'; break;
    }
}

window.onclick = function(event) { if (event.target.classList.contains('modal')) event.target.classList.remove('active'); };
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') document.querySelectorAll('.modal.active').forEach(modal => modal.classList.remove('active')); });
document.addEventListener('keydown', function(e) { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); document.getElementById('searchInput')?.focus(); } });