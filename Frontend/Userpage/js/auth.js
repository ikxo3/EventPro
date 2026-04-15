// ==================== AUTH.JS - AUTHENTICATION FUNCTIONS ====================

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    const selectedSection = document.getElementById(sectionId);
    if (selectedSection) {
        selectedSection.classList.add('active');
    }
    
    document.querySelectorAll('.header-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.getAttribute('onclick')?.includes(sectionId)) {
            tab.classList.add('active');
        }
    });
    
    document.querySelectorAll('.bottom-nav-item').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('onclick')?.includes(sectionId)) {
            link.classList.add('active');
        }
    });
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    const dropdown = document.getElementById('notificationsDropdown');
    if (dropdown && dropdown.classList.contains('show')) {
        dropdown.classList.remove('show');
    }
    
    loadSectionData(sectionId);
}

async function loadSectionData(sectionId) {
    switch(sectionId) {
        case 'myEvents':
            if (typeof loadAllEvents === 'function') await loadAllEvents();
            break;
        case 'organisers':
            if (typeof loadOrganisersList === 'function') await loadOrganisersList();
            break;
        case 'forms':
            if (typeof loadForms === 'function') await loadForms();
            break;
        case 'chat':
            if (typeof loadChatRooms === 'function') await loadChatRooms();
            break;
        case 'history':
            if (typeof loadHistory === 'function') await loadHistory();
            break;
        case 'certificates':
            if (typeof loadEventsForSelect === 'function') await loadEventsForSelect();
            if (typeof loadCertificatesGallery === 'function') await loadCertificatesGallery();
            setTimeout(() => {
                if (typeof initCertificateDesigner === 'function') initCertificateDesigner();
            }, 100);
            break;
        case 'newEvent':
            if (typeof loadAvailableOrganisers === 'function') await loadAvailableOrganisers();
            if (typeof initEventTypeSelect === 'function') initEventTypeSelect();
            break;
        case 'settings':
            if (typeof settingsManager !== 'undefined') settingsManager.loadSettings();
            break;
        case 'payments':
            if (typeof loadPaymentData === 'function') await loadPaymentData();
            break;
    }
}

// ==================== MODERN HISTORY FUNCTIONS ====================

async function loadHistory(filter = 'all', searchTerm = '') {
    const container = document.getElementById('historyBody');
    if (!container) return;
    
    await fetchHistory();
    
    // Filter history
    let filteredHistory = [...history];
    
    if (filter !== 'all') {
        filteredHistory = filteredHistory.filter(item => {
            const actionLower = item.action.toLowerCase();
            if (filter === 'event') return actionLower.includes('event') || actionLower.includes('created');
            if (filter === 'payment') return actionLower.includes('payment') || actionLower.includes('coin') || actionLower.includes('fund');
            if (filter === 'form') return actionLower.includes('form');
            if (filter === 'certificate') return actionLower.includes('certificate');
            if (filter === 'success') return item.status === 'Success' || item.status === 'Completed';
            if (filter === 'pending') return item.status === 'Pending';
            return true;
        });
    }
    
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredHistory = filteredHistory.filter(item => 
            item.action.toLowerCase().includes(term) || 
            item.details.toLowerCase().includes(term)
        );
    }
    
    // Calculate stats
    const totalEvents = history.filter(item => item.action.toLowerCase().includes('event')).length;
    const totalPayments = history.filter(item => item.action.toLowerCase().includes('payment') || item.action.toLowerCase().includes('coin')).length;
    const completedCount = history.filter(item => item.status === 'Success' || item.status === 'Completed').length;
    
    // Update stats display
    const historyStats = document.getElementById('historyStats');
    if (historyStats) {
        historyStats.innerHTML = `
            <div class="history-stats-bar">
                <div class="history-stats-item">
                    <span class="history-stats-label">Total Activities</span>
                    <span class="history-stats-value">${filteredHistory.length}</span>
                </div>
                <div class="history-stats-item">
                    <span class="history-stats-label">Events</span>
                    <span class="history-stats-value info">${totalEvents}</span>
                </div>
                <div class="history-stats-item">
                    <span class="history-stats-label">Payments</span>
                    <span class="history-stats-value success">${totalPayments}</span>
                </div>
                <div class="history-stats-item">
                    <span class="history-stats-label">Completed</span>
                    <span class="history-stats-value success">${completedCount}</span>
                </div>
            </div>
        `;
    }
    
    if (filteredHistory.length === 0) {
        container.innerHTML = `
            <div class="history-empty-state">
                <div class="history-empty-animation">
                    <div class="history-empty-circle">
                        <i class="fas fa-history"></i>
                    </div>
                    <div class="history-empty-pulse"></div>
                </div>
                <h3>No Activity History</h3>
                <p>Your activity history will appear here</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="history-timeline">
            ${filteredHistory.map((item, index) => createModernHistoryItem(item, index)).join('')}
        </div>
    `;
}

function createModernHistoryItem(item, index) {
    // Determine icon and color based on action
    const actionLower = item.action.toLowerCase();
    let icon = 'fa-history';
    let iconClass = 'default';
    
    if (actionLower.includes('event')) {
        icon = 'fa-calendar-check';
        iconClass = 'event';
    } else if (actionLower.includes('payment') || actionLower.includes('coin') || actionLower.includes('fund')) {
        icon = 'fa-credit-card';
        iconClass = 'payment';
    } else if (actionLower.includes('form')) {
        icon = 'fa-file-alt';
        iconClass = 'form';
    } else if (actionLower.includes('certificate')) {
        icon = 'fa-certificate';
        iconClass = 'certificate';
    } else if (actionLower.includes('transaction')) {
        icon = 'fa-exchange-alt';
        iconClass = 'transaction';
    }
    
    // Format date nicely
    const date = new Date(item.date);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    let dateDisplay = '';
    if (diffDays === 0) dateDisplay = 'Today';
    else if (diffDays === 1) dateDisplay = 'Yesterday';
    else if (diffDays < 7) dateDisplay = `${diffDays} days ago`;
    else dateDisplay = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    // Determine status class
    let statusClass = 'pending';
    const statusLower = item.status.toLowerCase();
    if (statusLower === 'success' || statusLower === 'completed') statusClass = 'success';
    else if (statusLower === 'pending') statusClass = 'pending';
    else if (statusLower === 'failed' || statusLower === 'error') statusClass = 'failed';
    else if (statusLower === 'active') statusClass = 'active';
    else if (statusLower === 'read') statusClass = 'read';
    else if (statusLower === 'downloaded') statusClass = 'downloaded';
    
    return `
        <div class="history-timeline-item" data-action="${item.action}" data-status="${item.status}">
            <div class="history-timeline-icon ${iconClass}">
                <i class="fas ${icon}"></i>
            </div>
            <div class="history-timeline-content">
                <div class="history-timeline-header">
                    <span class="history-timeline-action">${escapeHtml(item.action)}</span>
                    <span class="history-timeline-date">
                        <i class="far fa-calendar-alt"></i> ${dateDisplay}
                    </span>
                </div>
                <div class="history-timeline-details">
                    ${escapeHtml(item.details)}
                </div>
                <div class="history-timeline-status ${statusClass}">
                    <i class="fas ${statusClass === 'success' ? 'fa-check-circle' : statusClass === 'pending' ? 'fa-clock' : statusClass === 'failed' ? 'fa-times-circle' : 'fa-info-circle'}"></i>
                    ${item.status}
                </div>
            </div>
            <div class="history-timeline-connector"></div>
        </div>
    `;
}

function filterHistory(type) {
    // Update active filter chip
    document.querySelectorAll('.history-filter-chip').forEach(chip => {
        chip.classList.remove('active');
    });
    const activeChip = document.querySelector(`.history-filter-chip[data-filter="${type}"]`);
    if (activeChip) {
        activeChip.classList.add('active');
    }
    
    const searchTerm = document.getElementById('historySearchInput')?.value || '';
    loadHistory(type, searchTerm);
}

function searchHistory() {
    const searchTerm = document.getElementById('historySearchInput')?.value || '';
    const activeFilter = document.querySelector('.history-filter-chip.active')?.getAttribute('data-filter') || 'all';
    loadHistory(activeFilter, searchTerm);
}

function resetHistoryFilters() {
    document.getElementById('historySearchInput').value = '';
    document.querySelectorAll('.history-filter-chip').forEach(chip => {
        chip.classList.remove('active');
        if (chip.getAttribute('data-filter') === 'all') {
            chip.classList.add('active');
        }
    });
    loadHistory('all', '');
}

function getStatusColor(status) {
    const colors = {
        'Completed': '#10b981',
        'Success': '#10b981',
        'Active': '#667eea',
        'Confirmed': '#10b981',
        'Read': '#667eea',
        'Downloaded': '#667eea',
        'Pending': '#f59e0b',
        'Success': '#10b981'
    };
    return colors[status] || '#667eea';
}

function updateWalletDisplay() {
    const walletElement = document.getElementById('walletBalance');
    const walletDisplay = document.getElementById('walletDisplay');
    
    if (walletElement) walletElement.textContent = walletBalance.toLocaleString();
    if (walletDisplay) walletDisplay.textContent = walletBalance.toLocaleString();
}

document.addEventListener('DOMContentLoaded', function() {
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        darkModeToggle.addEventListener('change', function() {
            document.body.classList.toggle('dark-mode');
            if (typeof settingsManager !== 'undefined') {
                settingsManager.settings.preferences.theme = this.checked ? 'dark' : 'light';
            }
            showToast(this.checked ? 'Dark mode enabled' : 'Light mode enabled', 'info');
        });
    }
});

window.onclick = function(event) {
    const modals = [
        'qrModal', 'attendeesModal', 'portfolioModal', 
        'createFormModal', 'certificateModal', 'notificationModal',
        'addFundsModal', 'eventStatusModal', 'searchResultsModal'
    ];
    
    modals.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (event.target === modal) {
            modal.classList.remove('active');
            if (modalId === 'certificateModal') modal.style.display = 'none';
        }
    });
}

document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('searchInput')?.focus();
    }
});

window.showSection = showSection;
window.loadHistory = loadHistory;
window.updateWalletDisplay = updateWalletDisplay;