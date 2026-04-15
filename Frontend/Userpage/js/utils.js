// ==================== UTILS.JS - CONNECTED TO BACKEND ====================

function showToast(message, type = 'info', duration = 4000) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    
    toast.innerHTML = `
        <div class="toast-icon">
            <i class="fas fa-${icons[type] || 'info-circle'}"></i>
        </div>
        <div class="toast-content">
            <div class="toast-message">${message}</div>
            <div class="toast-progress"></div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentElement) toast.remove();
    }, duration);
}

class NotificationCenter {
    constructor() {
        this.notifications = [];
        this.loadNotifications();
    }
    
    async loadNotifications() {
        try {
            const data = await apiRequest('notifications/', 'GET', null, true);
            this.notifications = data.map(n => ({
                id: n.id,
                type: n.type,
                title: n.title,
                message: n.content,
                time: this.getTimeAgo(n.created_at),
                read: n.is_read,
                icon: this.getIconForType(n.type),
                color: this.getColorForType(n.type),
                link: n.link,
                metadata: n.metadata
            }));
            this.updateBadge();
        } catch (error) {
            console.error('Failed to load notifications:', error);
        }
    }
    
    getTimeAgo(dateStr) {
        const date = new Date(dateStr);
        const now = new Date();
        const diff = Math.floor((now - date) / 1000);
        
        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
        return `${Math.floor(diff / 86400)} days ago`;
    }
    
    getIconForType(type) {
        const icons = {
            'event': 'calendar-check',
            'payment': 'credit-card',
            'chat': 'comment',
            'review': 'star',
            'system': 'bell'
        };
        return icons[type] || 'bell';
    }
    
    getColorForType(type) {
        const colors = {
            'event': '#667eea',
            'payment': '#10b981',
            'chat': '#f59e0b',
            'review': '#fbbf24',
            'system': '#ef4444'
        };
        return colors[type] || '#667eea';
    }
    
    getUnreadCount() {
        return this.notifications.filter(n => !n.read).length;
    }
    
    async markAsRead(id) {
        try {
            await apiRequest(`notifications/${id}/mark_read/`, 'POST', {}, true);
            const notification = this.notifications.find(n => n.id === id);
            if (notification) {
                notification.read = true;
                this.updateBadge();
            }
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    }
    
    async markAllAsRead() {
        try {
            await apiRequest('notifications/mark_all_read/', 'POST', {}, true);
            this.notifications.forEach(n => n.read = true);
            this.updateBadge();
            this.showNotificationCenter();
            showToast('All notifications marked as read', 'success');
        } catch (error) {
            console.error('Failed to mark all as read:', error);
        }
    }
    
    updateBadge() {
        const count = this.getUnreadCount();
        const badge = document.getElementById('notificationCount');
        if (badge) {
            badge.textContent = count || 0;
            badge.style.display = count > 0 ? 'flex' : 'none';
        }
    }
    
    showNotificationCenter() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'notificationModal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin: 0;">Notifications</h3>
                    <button class="btn btn-outline btn-sm" onclick="notificationCenter.markAllAsRead(); this.closest('.modal').remove();">
                        Mark all as read
                    </button>
                </div>
                <div style="max-height: 400px; overflow-y: auto;">
                    ${this.notifications.length === 0 ? 
                        '<p style="text-align: center; padding: 40px;">No notifications</p>' :
                        this.notifications.map(n => `
                            <div class="notification-item ${n.read ? '' : 'unread'}" onclick="notificationCenter.handleClick(${n.id})">
                                <div class="notification-icon" style="background: ${n.color}20; color: ${n.color};">
                                    <i class="fas fa-${n.icon}"></i>
                                </div>
                                <div class="notification-content">
                                    <div class="notification-title">${n.title}</div>
                                    <div class="notification-message">${n.message}</div>
                                    <div class="notification-time">${n.time}</div>
                                </div>
                                ${!n.read ? '<span class="notification-badge-dot"></span>' : ''}
                            </div>
                        `).join('')
                    }
                </div>
                <div style="margin-top: 20px; text-align: center;">
                    <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    }
    
    async handleClick(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (!notification) return;
        
        await this.markAsRead(id);
        
        if (notification.link) {
            const section = notification.link.split('/').pop();
            showSection(section);
        } else {
            switch(notification.type) {
                case 'payment': showSection('payments'); break;
                case 'event': showSection('myEvents'); break;
                case 'chat': showSection('chat'); break;
                case 'review': showSection('ratings'); break;
                default: showSection('dashboard');
            }
        }
        
        const modal = document.getElementById('notificationModal');
        if (modal) modal.remove();
    }
}

const notificationCenter = new NotificationCenter();

function updateNotificationCount() {
    const totalUnread = notificationCenter.getUnreadCount() + 
                       chatRooms.reduce((sum, room) => sum + (room.unread || 0), 0);
    document.getElementById('notificationCount').textContent = totalUnread || 0;
}

function toggleLanguage() {
    const langSpan = document.getElementById('currentLang');
    const currentLang = langSpan.textContent;
    const languages = {
        'EN': { next: 'FR', name: 'Français' },
        'FR': { next: 'AR', name: 'العربية' },
        'AR': { next: 'EN', name: 'English' }
    };
    
    langSpan.textContent = languages[currentLang].next;
    showToast(`Language changed to ${languages[currentLang].name}`, 'success');
}

async function performSearch() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    
    if (searchTerm === '') {
        showToast('Please enter a search term', 'info');
        return;
    }
    
    try {
        const results = await apiRequest('search/search/', 'POST', { query: searchTerm }, true);
        displaySearchResults(results, searchTerm);
    } catch (error) {
        console.error('Search error:', error);
        showToast('Search failed. Please try again.', 'error');
    }
}

function displaySearchResults(results, term) {
    const existingModal = document.getElementById('searchResultsModal');
    if (existingModal) existingModal.remove();
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.id = 'searchResultsModal';
    
    const totalResults = (results.events?.length || 0) + (results.providers?.length || 0) + (results.forms?.length || 0);
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px; max-height: 80vh; overflow-y: auto;">
            <div style="position: sticky; top: 0; background: #034091; padding: 0 0 15px 0; border-bottom: 1px solid rgba(255,255,255,0.2); display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; color: white;">🔍 Search Results for "${term}"</h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 15px 0;">
                <p style="color: rgba(255,255,255,0.7); margin-bottom: 15px;">Found ${totalResults} results</p>
                
                ${renderSearchResults(results)}
            </div>
            
            <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; padding-top: 15px; border-top: 1px solid rgba(255,255,255,0.2);">
                <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function renderSearchResults(results) {
    let html = '';
    
    if (results.events && results.events.length > 0) {
        html += `<h4 style="margin: 15px 0 10px; color: #10b981;">📅 Events (${results.events.length})</h4>`;
        results.events.forEach(e => {
            html += `
                <div class="search-result-item" onclick="showSection('myEvents'); this.closest('.modal').remove(); viewEventDetails(${e.id})">
                    <i class="fas fa-calendar-check"></i>
                    <div>
                        <strong>${e.title}</strong><br>
                        <small>${e.category} - ${new Date(e.start_date).toLocaleDateString()}</small>
                    </div>
                </div>
            `;
        });
    }
    
    if (results.providers && results.providers.length > 0) {
        html += `<h4 style="margin: 15px 0 10px; color: #10b981;">👥 Organisers (${results.providers.length})</h4>`;
        results.providers.forEach(p => {
            html += `
                <div class="search-result-item" onclick="openPortfolioModal(${p.id}); this.closest('.modal').remove();">
                    <i class="fas fa-user-tie"></i>
                    <div>
                        <strong>${p.full_name || p.first_name + ' ' + p.last_name}</strong><br>
                        <small>⭐ ${p.provider_profile?.rating || 0} rating</small>
                    </div>
                </div>
            `;
        });
    }
    
    if (results.forms && results.forms.length > 0) {
        html += `<h4 style="margin: 15px 0 10px; color: #10b981;">📝 Forms (${results.forms.length})</h4>`;
        results.forms.forEach(f => {
            html += `
                <div class="search-result-item" onclick="showSection('forms'); this.closest('.modal').remove(); viewFormResponses(${f.id})">
                    <i class="fas fa-file-alt"></i>
                    <div>
                        <strong>${f.title}</strong><br>
                        <small>${f.event_title}</small>
                    </div>
                </div>
            `;
        });
    }
    
    if (html === '') {
        html = '<p style="text-align: center; padding: 40px;">No results found</p>';
    }
    
    return html;
}

document.getElementById('searchInput')?.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') performSearch();
});

// Settings Manager
class SettingsManager {
    constructor() {
        this.settings = {
            profile: {
                fullName: '',
                email: '',
                phone: '',
                bio: '',
                avatar: ''
            },
            preferences: {
                language: 'en',
                theme: 'light',
                currency: 'DZD'
            },
            notifications: {
                email: true,
                push: true,
                events: true,
                payments: true,
                chat: true
            }
        };
    }
    
    async loadSettings() {
        try {
            const user = await apiRequest('auth/profile/', 'GET', null, true);
            if (user) {
                this.settings.profile.fullName = user.full_name || '';
                this.settings.profile.email = user.email || '';
                this.settings.profile.phone = user.phone || '';
                this.settings.profile.bio = user.bio || '';
                
                document.getElementById('profileFullName').value = this.settings.profile.fullName;
                document.getElementById('profileEmail').value = this.settings.profile.email;
                document.getElementById('profilePhone').value = this.settings.profile.phone;
                document.getElementById('profileBio').value = this.settings.profile.bio;
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    }
    
    async saveProfile() {
        try {
            const data = {
                first_name: document.getElementById('profileFullName').value.split(' ')[0],
                last_name: document.getElementById('profileFullName').value.split(' ').slice(1).join(' '),
                phone: document.getElementById('profilePhone').value
            };
            
            await apiRequest('auth/update_profile/', 'PATCH', data, true);
            showToast('Profile updated successfully!', 'success');
        } catch (error) {
            showToast(error.message || 'Failed to update profile', 'error');
        }
    }
    
    async changePassword() {
        const current = document.getElementById('currentPassword').value;
        const newPass = document.getElementById('newPassword').value;
        const confirm = document.getElementById('confirmPassword').value;
        
        if (!current || !newPass || !confirm) {
            showToast('Please fill all password fields', 'warning');
            return;
        }
        
        if (newPass !== confirm) {
            showToast('New passwords do not match', 'error');
            return;
        }
        
        if (newPass.length < 8) {
            showToast('Password must be at least 8 characters', 'error');
            return;
        }
        
        try {
            await apiRequest('auth/change_password/', 'POST', {
                current_password: current,
                new_password: newPass,
                confirm_password: confirm
            }, true);
            
            showToast('Password changed successfully!', 'success');
            
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';
            document.getElementById('strengthBar').style.width = '0%';
            document.getElementById('strengthText').textContent = '';
            
        } catch (error) {
            showToast(error.message || 'Failed to change password', 'error');
        }
    }
}

const settingsManager = new SettingsManager();

function saveProfile() { settingsManager.saveProfile(); }
function changePassword() { settingsManager.changePassword(); }
function showSettingsTab(tabName) {
    document.querySelectorAll('.settings-panel').forEach(panel => panel.classList.remove('active'));
    document.querySelectorAll('.settings-tab').forEach(tab => tab.classList.remove('active'));
    
    document.getElementById(`${tabName}-panel`).classList.add('active');
    event.currentTarget.classList.add('active');
}

function checkPasswordStrength() {
    const password = document.getElementById('newPassword').value;
    const bar = document.getElementById('strengthBar');
    const text = document.getElementById('strengthText');
    
    if (!bar || !text) return;
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.match(/[a-z]+/)) strength++;
    if (password.match(/[A-Z]+/)) strength++;
    if (password.match(/[0-9]+/)) strength++;
    if (password.match(/[$@#&!]+/)) strength++;
    
    const strengths = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['#ef4444', '#f59e0b', '#fbbf24', '#10b981', '#059669'];
    
    bar.style.width = (strength * 20) + '%';
    bar.style.backgroundColor = colors[strength - 1] || '#e0e0e0';
    text.textContent = strengths[strength - 1] || 'Too weak';
    text.style.color = colors[strength - 1] || '#999';
}

function removeAvatar() {
    document.getElementById('avatarPreview').textContent = 'JD';
    showToast('Avatar removed', 'info');
}

function showNotifications() {
    notificationCenter.showNotificationCenter();
}

function toggleNotificationsDropdown() {
    const dropdown = document.getElementById('notificationsDropdown');
    dropdown.classList.toggle('show');
    if (dropdown.classList.contains('show')) {
        loadNotificationsDropdown();
    }
}

function loadNotificationsDropdown() {
    const container = document.getElementById('notificationsList');
    if (!container) return;
    
    const notifications = notificationCenter.notifications.slice(0, 5);
    
    if (notifications.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 20px;">No notifications</p>';
        return;
    }
    
    container.innerHTML = notifications.map(n => `
        <div class="notification-item ${n.read ? '' : 'unread'}" onclick="notificationCenter.handleClick(${n.id})">
            <div class="notification-icon" style="background: ${n.color}20; color: ${n.color};">
                <i class="fas fa-${n.icon}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-title">${n.title}</div>
                <div class="notification-message">${n.message}</div>
                <div class="notification-time">${n.time}</div>
            </div>
            ${!n.read ? '<span class="notification-badge-dot"></span>' : ''}
        </div>
    `).join('');
}

function markAllNotificationsRead() {
    notificationCenter.markAllAsRead();
    loadNotificationsDropdown();
}

function saveSettings() {
    showToast('Settings saved successfully!', 'success');
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        showToast('Logged out successfully!', 'success');
        setTimeout(() => {
            window.location.href = '../Auth page/index.html';
        }, 1500);
    }
}

window.showToast = showToast;
window.notificationCenter = notificationCenter;
window.updateNotificationCount = updateNotificationCount;
window.toggleLanguage = toggleLanguage;
window.performSearch = performSearch;
window.settingsManager = settingsManager;
window.saveProfile = saveProfile;
window.changePassword = changePassword;
window.checkPasswordStrength = checkPasswordStrength;
window.removeAvatar = removeAvatar;
window.showSettingsTab = showSettingsTab;
window.showNotifications = showNotifications;
window.toggleNotificationsDropdown = toggleNotificationsDropdown;
window.markAllNotificationsRead = markAllNotificationsRead;
window.saveSettings = saveSettings;
window.logout = logout;
// ==================== TRANSLATION SYSTEM ====================

const translations = {
    en: {
        // General
        app_name: 'Event Pro',
        dashboard: 'Dashboard',
        new_event: 'New Event',
        my_events: 'My Events',
        organisers: 'Organisers',
        forms: 'Forms',
        payments: 'Payments',
        certificates: 'Certificates',
        chat: 'Chat',
        history: 'History',
        settings: 'Settings',
        logout: 'Logout',
        login: 'Login',
        register: 'Register',
        
        // Dashboard
        dashboard_overview: 'Dashboard Overview',
        total_events: 'Total Events',
        active_events: 'Active Events',
        available_organisers: 'Available Organisers',
        coins_balance: 'Coins Balance',
        recent_events: 'Recent Events',
        view_all_events: 'View All Events',
        quick_actions: 'Quick Actions',
        new_event_btn: 'New Event',
        create_form: 'Create Form',
        buy_coins: 'Buy Coins',
        certificate_btn: 'Certificate',
        
        // Events
        event_title: 'Event Title',
        event_type: 'Event Type',
        date_time: 'Date & Time',
        location: 'Location',
        description: 'Description',
        create_event: 'Create Event',
        organisers_required: 'Organiser Requirements',
        specify_organisers: 'Specify what organisers you need and for how many hours:',
        add_requirement: 'Add Organiser Requirement',
        auto_assign: 'Automatically assign best matching organisers',
        manual_select: 'Select Organisers Manually',
        suggested_organisers: 'Suggested Organisers (Auto-assigned)',
        cost_breakdown: 'Cost Breakdown',
        organisers_total: 'Organisers Total',
        platform_fee: 'Platform Fee (3%)',
        total: 'Total',
        required_role: 'Required Role',
        hours_needed: 'Number of Hours',
        select_role: 'Select role',
        estimated_cost: 'Estimated cost',
        
        // Organisers
        available_organisers_title: 'Available Organisers',
        hourly_rate: 'Hourly Rate',
        default_hours: 'Default Hours',
        est_total: 'Est. Total',
        select_organiser: 'Select Organiser',
        selected: 'Selected',
        portfolio: 'Portfolio',
        reviews: 'Reviews',
        rating: 'Rating',
        projects: 'Projects',
        hire: 'Hire',
        contact: 'Contact',
        
        // Forms
        registration_forms: 'Registration Forms',
        new_form: 'New Form',
        form_title: 'Form Title',
        event: 'Event',
        max_responses: 'Maximum Responses',
        form_fields: 'Form Fields',
        add_field: 'Add Field',
        field_label: 'Field Label',
        field_type: 'Field Type',
        required: 'Required',
        options: 'Options',
        short_text: 'Short Text',
        email: 'Email',
        number: 'Number',
        phone: 'Phone',
        date: 'Date',
        dropdown: 'Dropdown',
        checkbox: 'Checkbox',
        radio: 'Radio',
        paragraph: 'Paragraph',
        create_form_btn: 'Create Form',
        update_form_btn: 'Update Form',
        responses: 'Responses',
        edit: 'Edit',
        get_link: 'Get Link',
        export: 'Export',
        delete: 'Delete',
        no_forms: 'No forms yet. Create your first form!',
        no_responses: 'No responses yet',
        
        // Payments
        payments_coins: 'Payments & Coins',
        your_wallet: 'Your Wallet',
        current_balance: 'Current Balance',
        total_purchased: 'Total Purchased',
        total_spent: 'Total Spent',
        add_funds: 'Add Funds',
        total_transactions: 'Total Transactions',
        purchases: 'Purchases',
        event_payments: 'Event Payments',
        transaction_history: 'Transaction History',
        all_transactions: 'All Transactions',
        coin_purchase: 'Coin Purchase',
        event_payment: 'Event Payment',
        refund: 'Refund',
        deposit: 'Deposit',
        withdrawal: 'Withdrawal',
        platform_fee_label: 'Platform Fee',
        select_package: 'Select Package',
        upload_receipt: 'Upload Payment Receipt',
        full_name: 'Full Name',
        selected_package: 'Selected Package',
        submit_payment: 'Submit Payment',
        coins: 'Coins',
        free: 'Free',
        most_popular: 'Most Popular',
        no_transactions: 'No Transactions Yet',
        pending_verification: 'Pending Verification',
        
        // Chat
        chat_rooms: 'Chat Rooms',
        no_conversations: 'No active conversations',
        participants: 'participants',
        last_message: 'Last',
        type_message: 'Type your message...',
        back_to_rooms: 'Back to Rooms',
        no_messages: 'No messages yet. Start the conversation!',
        
        // Certificates
        certificate_designer: 'Certificate Designer',
        templates: 'Templates',
        text_elements: 'Text Elements',
        title: 'Title',
        recipient_name: 'Recipient Name',
        event_name: 'Event Name',
        date_label: 'Date',
        predefined_messages: 'Predefined Messages',
        download_certificate: 'Download Certificate (PNG)',
        save_to_gallery: 'Save to My Certificates',
        reset_positions: 'Reset Text Positions',
        my_certificates: 'My Certificates',
        no_certificates: 'No certificates yet',
        certificate_of_achievement: 'Certificate of Achievement',
        
        // History
        activity_history: 'Activity History',
        reset_filters: 'Reset Filters',
        total_activities: 'Total Activities',
        events_activity: 'Events',
        payments_activity: 'Payments',
        completed_activity: 'Completed',
        search_placeholder: 'Search by action or details...',
        all: 'All',
        event_filter: 'Events',
        payment_filter: 'Payments',
        form_filter: 'Forms',
        certificate_filter: 'Certificates',
        success_filter: 'Success',
        pending_filter: 'Pending',
        no_activity: 'No Activity History',
        
        // Settings
        profile: 'Profile',
        notifications: 'Notifications',
        security: 'Security',
        profile_information: 'Profile Information',
        upload_avatar: 'Upload',
        remove_avatar: 'Remove',
        full_name_label: 'Full Name',
        email_label: 'Email',
        phone_label: 'Phone',
        save_changes: 'Save Changes',
        notification_settings: 'Notification Settings',
        email_notifications: 'Email Notifications',
        push_notifications: 'Push Notifications',
        new_request_alerts: 'New Request Alerts',
        payment_updates: 'Payment Updates',
        login_alerts: 'Login Alerts',
        change_password: 'Change Password',
        current_password: 'Current Password',
        new_password: 'New Password',
        confirm_password: 'Confirm New Password',
        password_strength: 'Password Strength',
        very_weak: 'Very Weak',
        weak: 'Weak',
        fair: 'Fair',
        good: 'Good',
        strong: 'Strong',
        too_weak: 'Too weak',
        
        // Common
        cancel: 'Cancel',
        close: 'Close',
        save: 'Save',
        confirm: 'Confirm',
        yes: 'Yes',
        no: 'No',
        loading: 'Loading...',
        success: 'Success',
        error: 'Error',
        warning: 'Warning',
        info: 'Info',
        search: 'Search...',
        language: 'Language',
        english: 'English',
        french: 'Français',
        arabic: 'العربية'
    },
    fr: {
        // General
        app_name: 'Event Pro',
        dashboard: 'Tableau de bord',
        new_event: 'Nouvel événement',
        my_events: 'Mes événements',
        organisers: 'Organisateurs',
        forms: 'Formulaires',
        payments: 'Paiements',
        certificates: 'Certificats',
        chat: 'Discussion',
        history: 'Historique',
        settings: 'Paramètres',
        logout: 'Déconnexion',
        login: 'Connexion',
        register: 'Inscription',
        
        // Dashboard
        dashboard_overview: 'Aperçu du tableau de bord',
        total_events: 'Total événements',
        active_events: 'Événements actifs',
        available_organisers: 'Organisateurs disponibles',
        coins_balance: 'Solde en pièces',
        recent_events: 'Événements récents',
        view_all_events: 'Voir tous les événements',
        quick_actions: 'Actions rapides',
        new_event_btn: 'Nouvel événement',
        create_form: 'Créer formulaire',
        buy_coins: 'Acheter des pièces',
        certificate_btn: 'Certificat',
        
        // Events
        event_title: 'Titre de l\'événement',
        event_type: 'Type d\'événement',
        date_time: 'Date et heure',
        location: 'Lieu',
        description: 'Description',
        create_event: 'Créer l\'événement',
        organisers_required: 'Besoins en organisateurs',
        specify_organisers: 'Spécifiez les organisateurs dont vous avez besoin et pour combien d\'heures:',
        add_requirement: 'Ajouter un besoin',
        auto_assign: 'Attribuer automatiquement les meilleurs organisateurs',
        manual_select: 'Sélectionner manuellement les organisateurs',
        suggested_organisers: 'Organisateurs suggérés',
        cost_breakdown: 'Détail des coûts',
        organisers_total: 'Total organisateurs',
        platform_fee: 'Frais de plateforme (3%)',
        total: 'Total',
        required_role: 'Rôle requis',
        hours_needed: 'Nombre d\'heures',
        select_role: 'Sélectionner un rôle',
        estimated_cost: 'Coût estimé',
        
        // Organisers
        available_organisers_title: 'Organisateurs disponibles',
        hourly_rate: 'Tarif horaire',
        default_hours: 'Heures par défaut',
        est_total: 'Total estimé',
        select_organiser: 'Sélectionner',
        selected: 'Sélectionné',
        portfolio: 'Portfolio',
        reviews: 'Avis',
        rating: 'Note',
        projects: 'Projets',
        hire: 'Engager',
        contact: 'Contacter',
        
        // Forms
        registration_forms: 'Formulaires d\'inscription',
        new_form: 'Nouveau formulaire',
        form_title: 'Titre du formulaire',
        event: 'Événement',
        max_responses: 'Réponses maximum',
        form_fields: 'Champs du formulaire',
        add_field: 'Ajouter un champ',
        field_label: 'Libellé du champ',
        field_type: 'Type de champ',
        required: 'Obligatoire',
        options: 'Options',
        short_text: 'Texte court',
        email: 'E-mail',
        number: 'Nombre',
        phone: 'Téléphone',
        date: 'Date',
        dropdown: 'Liste déroulante',
        checkbox: 'Case à cocher',
        radio: 'Bouton radio',
        paragraph: 'Paragraphe',
        create_form_btn: 'Créer le formulaire',
        update_form_btn: 'Mettre à jour',
        responses: 'Réponses',
        edit: 'Modifier',
        get_link: 'Obtenir le lien',
        export: 'Exporter',
        delete: 'Supprimer',
        no_forms: 'Aucun formulaire. Créez votre premier formulaire!',
        no_responses: 'Aucune réponse pour le moment',
        
        // Payments
        payments_coins: 'Paiements & Pièces',
        your_wallet: 'Votre portefeuille',
        current_balance: 'Solde actuel',
        total_purchased: 'Total acheté',
        total_spent: 'Total dépensé',
        add_funds: 'Ajouter des fonds',
        total_transactions: 'Total transactions',
        purchases: 'Achats',
        event_payments: 'Paiements d\'événements',
        transaction_history: 'Historique des transactions',
        all_transactions: 'Toutes les transactions',
        coin_purchase: 'Achat de pièces',
        event_payment: 'Paiement d\'événement',
        refund: 'Remboursement',
        deposit: 'Dépôt',
        withdrawal: 'Retrait',
        platform_fee_label: 'Frais de plateforme',
        select_package: 'Choisissez un forfait',
        upload_receipt: 'Télécharger le reçu',
        full_name: 'Nom complet',
        selected_package: 'Forfait sélectionné',
        submit_payment: 'Soumettre le paiement',
        coins: 'Pièces',
        free: 'Gratuit',
        most_popular: 'Le plus populaire',
        no_transactions: 'Aucune transaction',
        pending_verification: 'En attente de vérification',
        
        // Chat
        chat_rooms: 'Salons de discussion',
        no_conversations: 'Aucune conversation active',
        participants: 'participants',
        last_message: 'Dernier',
        type_message: 'Tapez votre message...',
        back_to_rooms: 'Retour aux salons',
        no_messages: 'Aucun message. Commencez la conversation!',
        
        // Certificates
        certificate_designer: 'Créateur de certificats',
        templates: 'Modèles',
        text_elements: 'Éléments de texte',
        title: 'Titre',
        recipient_name: 'Nom du destinataire',
        event_name: 'Nom de l\'événement',
        date_label: 'Date',
        predefined_messages: 'Messages prédéfinis',
        download_certificate: 'Télécharger le certificat (PNG)',
        save_to_gallery: 'Enregistrer dans mes certificats',
        reset_positions: 'Réinitialiser les positions',
        my_certificates: 'Mes certificats',
        no_certificates: 'Aucun certificat',
        certificate_of_achievement: 'Certificat de réussite',
        
        // History
        activity_history: 'Historique des activités',
        reset_filters: 'Réinitialiser les filtres',
        total_activities: 'Total activités',
        events_activity: 'Événements',
        payments_activity: 'Paiements',
        completed_activity: 'Terminés',
        search_placeholder: 'Rechercher par action ou détails...',
        all: 'Tous',
        event_filter: 'Événements',
        payment_filter: 'Paiements',
        form_filter: 'Formulaires',
        certificate_filter: 'Certificats',
        success_filter: 'Succès',
        pending_filter: 'En attente',
        no_activity: 'Aucune activité',
        
        // Settings
        profile: 'Profil',
        notifications: 'Notifications',
        security: 'Sécurité',
        profile_information: 'Informations du profil',
        upload_avatar: 'Télécharger',
        remove_avatar: 'Supprimer',
        full_name_label: 'Nom complet',
        email_label: 'E-mail',
        phone_label: 'Téléphone',
        save_changes: 'Enregistrer',
        notification_settings: 'Paramètres de notification',
        email_notifications: 'Notifications par e-mail',
        push_notifications: 'Notifications push',
        new_request_alerts: 'Alertes de nouvelles demandes',
        payment_updates: 'Mises à jour des paiements',
        login_alerts: 'Alertes de connexion',
        change_password: 'Changer le mot de passe',
        current_password: 'Mot de passe actuel',
        new_password: 'Nouveau mot de passe',
        confirm_password: 'Confirmer le mot de passe',
        password_strength: 'Force du mot de passe',
        very_weak: 'Très faible',
        weak: 'Faible',
        fair: 'Moyen',
        good: 'Bon',
        strong: 'Fort',
        too_weak: 'Trop faible',
        
        // Common
        cancel: 'Annuler',
        close: 'Fermer',
        save: 'Enregistrer',
        confirm: 'Confirmer',
        yes: 'Oui',
        no: 'Non',
        loading: 'Chargement...',
        success: 'Succès',
        error: 'Erreur',
        warning: 'Attention',
        info: 'Info',
        search: 'Rechercher...',
        language: 'Langue',
        english: 'Anglais',
        french: 'Français',
        arabic: 'Arabe'
    },
    ar: {
        // General
        app_name: 'إيفنت برو',
        dashboard: 'لوحة التحكم',
        new_event: 'حدث جديد',
        my_events: 'فعالياتي',
        organisers: 'المنظمون',
        forms: 'النماذج',
        payments: 'المدفوعات',
        certificates: 'الشهادات',
        chat: 'الدردشة',
        history: 'السجل',
        settings: 'الإعدادات',
        logout: 'تسجيل خروج',
        login: 'تسجيل دخول',
        register: 'إنشاء حساب',
        
        // Dashboard
        dashboard_overview: 'نظرة عامة',
        total_events: 'إجمالي الفعاليات',
        active_events: 'الفعاليات النشطة',
        available_organisers: 'المنظمون المتاحون',
        coins_balance: 'رصيد العملات',
        recent_events: 'الفعاليات الأخيرة',
        view_all_events: 'عرض جميع الفعاليات',
        quick_actions: 'إجراءات سريعة',
        new_event_btn: 'حدث جديد',
        create_form: 'إنشاء نموذج',
        buy_coins: 'شراء عملات',
        certificate_btn: 'شهادة',
        
        // Events
        event_title: 'عنوان الفعالية',
        event_type: 'نوع الفعالية',
        date_time: 'التاريخ والوقت',
        location: 'الموقع',
        description: 'الوصف',
        create_event: 'إنشاء الفعالية',
        organisers_required: 'متطلبات المنظمين',
        specify_organisers: 'حدد المنظمين الذين تحتاجهم وعدد الساعات:',
        add_requirement: 'إضافة متطلب',
        auto_assign: 'تعيين المنظمين المناسبين تلقائياً',
        manual_select: 'اختيار المنظمين يدوياً',
        suggested_organisers: 'المنظمون المقترحون',
        cost_breakdown: 'تفاصيل التكلفة',
        organisers_total: 'إجمالي المنظمين',
        platform_fee: 'رسوم المنصة (3%)',
        total: 'الإجمالي',
        required_role: 'الدور المطلوب',
        hours_needed: 'عدد الساعات',
        select_role: 'اختر الدور',
        estimated_cost: 'التكلفة التقديرية',
        
        // Organisers
        available_organisers_title: 'المنظمون المتاحون',
        hourly_rate: 'السعر للساعة',
        default_hours: 'الساعات الافتراضية',
        est_total: 'الإجمالي التقديري',
        select_organiser: 'اختيار',
        selected: 'تم الاختيار',
        portfolio: 'المعرض',
        reviews: 'التقييمات',
        rating: 'التقييم',
        projects: 'المشاريع',
        hire: 'توظيف',
        contact: 'اتصال',
        
        // Forms
        registration_forms: 'نماذج التسجيل',
        new_form: 'نموذج جديد',
        form_title: 'عنوان النموذج',
        event: 'الفعالية',
        max_responses: 'الحد الأقصى للردود',
        form_fields: 'حقول النموذج',
        add_field: 'إضافة حقل',
        field_label: 'تسمية الحقل',
        field_type: 'نوع الحقل',
        required: 'إجباري',
        options: 'خيارات',
        short_text: 'نص قصير',
        email: 'البريد الإلكتروني',
        number: 'رقم',
        phone: 'هاتف',
        date: 'تاريخ',
        dropdown: 'قائمة منسدلة',
        checkbox: 'مربع اختيار',
        radio: 'زر اختيار',
        paragraph: 'فقرة',
        create_form_btn: 'إنشاء النموذج',
        update_form_btn: 'تحديث النموذج',
        responses: 'الردود',
        edit: 'تعديل',
        get_link: 'الحصول على الرابط',
        export: 'تصدير',
        delete: 'حذف',
        no_forms: 'لا توجد نماذج. قم بإنشاء أول نموذج لك!',
        no_responses: 'لا توجد ردود حتى الآن',
        
        // Payments
        payments_coins: 'المدفوعات والعملات',
        your_wallet: 'محفظتك',
        current_balance: 'الرصيد الحالي',
        total_purchased: 'إجمالي المشتريات',
        total_spent: 'إجمالي المصروفات',
        add_funds: 'إضافة رصيد',
        total_transactions: 'إجمالي المعاملات',
        purchases: 'المشتريات',
        event_payments: 'مدفوعات الفعاليات',
        transaction_history: 'سجل المعاملات',
        all_transactions: 'جميع المعاملات',
        coin_purchase: 'شراء عملات',
        event_payment: 'دفع الفعالية',
        refund: 'استرداد',
        deposit: 'إيداع',
        withdrawal: 'سحب',
        platform_fee_label: 'رسوم المنصة',
        select_package: 'اختر الباقة',
        upload_receipt: 'رفع إيصال الدفع',
        full_name: 'الاسم الكامل',
        selected_package: 'الباقة المختارة',
        submit_payment: 'إرسال الدفع',
        coins: 'عملات',
        free: 'مجاني',
        most_popular: 'الأكثر شهرة',
        no_transactions: 'لا توجد معاملات بعد',
        pending_verification: 'قيد التحقق',
        
        // Chat
        chat_rooms: 'غرف الدردشة',
        no_conversations: 'لا توجد محادثات نشطة',
        participants: 'مشارك',
        last_message: 'آخر رسالة',
        type_message: 'اكتب رسالتك...',
        back_to_rooms: 'العودة للغرف',
        no_messages: 'لا توجد رسائل بعد. ابدأ المحادثة!',
        
        // Certificates
        certificate_designer: 'مصمم الشهادات',
        templates: 'قوالب',
        text_elements: 'عناصر النص',
        title: 'العنوان',
        recipient_name: 'اسم المستلم',
        event_name: 'اسم الفعالية',
        date_label: 'التاريخ',
        predefined_messages: 'رسائل محددة مسبقاً',
        download_certificate: 'تحميل الشهادة (PNG)',
        save_to_gallery: 'حفظ في شهاداتي',
        reset_positions: 'إعادة تعيين المواقع',
        my_certificates: 'شهاداتي',
        no_certificates: 'لا توجد شهادات بعد',
        certificate_of_achievement: 'شهادة إنجاز',
        
        // History
        activity_history: 'سجل النشاطات',
        reset_filters: 'إعادة تعيين الفلاتر',
        total_activities: 'إجمالي النشاطات',
        events_activity: 'الفعاليات',
        payments_activity: 'المدفوعات',
        completed_activity: 'المكتملة',
        search_placeholder: 'البحث حسب الإجراء أو التفاصيل...',
        all: 'الكل',
        event_filter: 'فعاليات',
        payment_filter: 'مدفوعات',
        form_filter: 'نماذج',
        certificate_filter: 'شهادات',
        success_filter: 'ناجح',
        pending_filter: 'قيد الانتظار',
        no_activity: 'لا توجد نشاطات',
        
        // Settings
        profile: 'الملف الشخصي',
        notifications: 'الإشعارات',
        security: 'الأمان',
        profile_information: 'معلومات الملف الشخصي',
        upload_avatar: 'رفع صورة',
        remove_avatar: 'إزالة الصورة',
        full_name_label: 'الاسم الكامل',
        email_label: 'البريد الإلكتروني',
        phone_label: 'الهاتف',
        save_changes: 'حفظ التغييرات',
        notification_settings: 'إعدادات الإشعارات',
        email_notifications: 'إشعارات البريد الإلكتروني',
        push_notifications: 'إشعارات التطبيق',
        new_request_alerts: 'تنبيهات الطلبات الجديدة',
        payment_updates: 'تحديثات الدفع',
        login_alerts: 'تنبيهات تسجيل الدخول',
        change_password: 'تغيير كلمة المرور',
        current_password: 'كلمة المرور الحالية',
        new_password: 'كلمة المرور الجديدة',
        confirm_password: 'تأكيد كلمة المرور الجديدة',
        password_strength: 'قوة كلمة المرور',
        very_weak: 'ضعيفة جداً',
        weak: 'ضعيفة',
        fair: 'متوسطة',
        good: 'جيدة',
        strong: 'قوية',
        too_weak: 'ضعيفة جداً',
        
        // Common
        cancel: 'إلغاء',
        close: 'إغلاق',
        save: 'حفظ',
        confirm: 'تأكيد',
        yes: 'نعم',
        no: 'لا',
        loading: 'جاري التحميل...',
        success: 'تم بنجاح',
        error: 'خطأ',
        warning: 'تحذير',
        info: 'معلومات',
        search: 'بحث...',
        language: 'اللغة',
        english: 'الإنجليزية',
        french: 'الفرنسية',
        arabic: 'العربية'
    }
};

let currentLanguage = 'en';

function t(key) {
    return translations[currentLanguage][key] || translations['en'][key] || key;
}

function setLanguage(lang) {
    if (!translations[lang]) return;
    currentLanguage = lang;
    localStorage.setItem('preferred_language', lang);
    updateUILanguage();
}

function updateUILanguage() {
    // Update text elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        const translation = t(key);
        if (translation) {
            if (element.tagName === 'INPUT' && element.type === 'text') {
                element.placeholder = translation;
            } else {
                element.textContent = translation;
            }
        }
    });
    
    // Update HTML dir attribute for RTL support
    if (currentLanguage === 'ar') {
        document.documentElement.dir = 'rtl';
        document.body.classList.add('rtl');
    } else {
        document.documentElement.dir = 'ltr';
        document.body.classList.remove('rtl');
    }
    
    // Update current language display
    const currentLangSpan = document.getElementById('currentLang');
    if (currentLangSpan) {
        const langMap = { en: 'EN', fr: 'FR', ar: 'AR' };
        currentLangSpan.textContent = langMap[currentLanguage];
    }
    
    showToast(`Language changed to ${currentLanguage === 'en' ? 'English' : currentLanguage === 'fr' ? 'Français' : 'العربية'}`, 'success');
}

function toggleLanguageDropdown() {
    const dropdown = document.getElementById('languageDropdown');
    if (dropdown) {
        dropdown.classList.toggle('show');
    }
}

function initLanguageSelector() {
    // Load saved language
    const savedLang = localStorage.getItem('preferred_language');
    if (savedLang && translations[savedLang]) {
        currentLanguage = savedLang;
        updateUILanguage();
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
        const dropdown = document.getElementById('languageDropdown');
        const selector = document.querySelector('.language-selector-modern');
        if (dropdown && selector && !selector.contains(e.target)) {
            dropdown.classList.remove('show');
        }
    });
}

// Replace old toggleLanguage function
const oldToggleLanguage = toggleLanguage;
window.toggleLanguage = function() {
    toggleLanguageDropdown();
};

// Export functions
window.t = t;
window.setLanguage = setLanguage;
window.updateUILanguage = updateUILanguage;
window.initLanguageSelector = initLanguageSelector;
window.toggleLanguageDropdown = toggleLanguageDropdown;