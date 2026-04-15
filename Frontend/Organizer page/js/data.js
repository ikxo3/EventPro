// ==================== ORGANISER DATA - API INTEGRATION ====================
// File: Organizer page/js/data.js

const API_BASE_URL = 'http://localhost:8000/api/provider';

// Current Organiser Info (will be populated from API)
let currentOrganiser = null;

// Data Stores (populated from API)
let portfolioItems = [];
let requests = [];
let organiserEvents = [];
let reviews = [];
let organiserWallet = {
    balance: 0,
    totalEarned: 0,
    pendingEarnings: 0,
    withdrawn: 0
};
let organiserTransactions = [];
let organiserNotifications = [];
let chatRooms = [];
let currentChatRoom = null;

// ==================== API HELPER ====================
async function apiRequest(endpoint, method = 'GET', data = null, isFormData = false) {
    const url = `${API_BASE_URL}/${endpoint}`;
    const headers = {};
    
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }
    
    const token = localStorage.getItem('access_token');
    if (!token) {
        window.location.href = '../Auth page/index.html';
        throw new Error('No authentication token');
    }
    headers['Authorization'] = `Bearer ${token}`;
    
    const options = { method, headers };
    
    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
        options.body = isFormData ? data : JSON.stringify(data);
    }
    
    try {
        const response = await fetch(url, options);
        
        if (response.status === 401) {
            const refreshed = await refreshAccessToken();
            if (refreshed) {
                headers['Authorization'] = `Bearer ${localStorage.getItem('access_token')}`;
                const retryResponse = await fetch(url, { ...options, headers });
                if (!retryResponse.ok) throw new Error(await retryResponse.text());
                return await retryResponse.json();
            } else {
                window.location.href = '../Auth page/index.html';
                throw new Error('Session expired');
            }
        }
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || errorData.message || `HTTP ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

async function refreshAccessToken() {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) return false;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh: refreshToken })
        });
        
        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('access_token', data.access);
            return true;
        }
    } catch (error) {
        console.error('Token refresh failed:', error);
    }
    return false;
}

// ==================== FETCH FUNCTIONS ====================
async function fetchCurrentOrganiser() {
    try {
        const user = await apiRequest('auth/profile/', 'GET');
        const wallet = await apiRequest('earnings/info/', 'GET');
        const stats = await apiRequest('dashboard/stats/', 'GET');
        
        currentOrganiser = {
            id: user.id,
            name: user.full_name || `${user.first_name} ${user.last_name}`,
            email: user.email,
            phone: user.phone || '',
            avatar: user.avatar || user.full_name?.charAt(0) || 'U',
            rating: user.rating || 0,
            reviewsCount: stats.total_reviews || 0,
            profession: user.specialty || 'Service Provider',
            bio: user.bio || ''
        };
        
        // Update wallet
        organiserWallet = {
            balance: wallet.balance || 0,
            totalEarned: wallet.total_earned || 0,
            pendingEarnings: wallet.pending_balance || 0,
            withdrawn: wallet.total_withdrawn || 0
        };
        
        updateUIWithUserData();
        return currentOrganiser;
    } catch (error) {
        console.error('Failed to fetch organiser:', error);
        return null;
    }
}

function updateUIWithUserData() {
    const userNameEl = document.querySelector('.user-name');
    const userAvatarEl = document.querySelector('.user-avatar-mini');
    const userRoleEl = document.querySelector('.user-role');
    const walletBalanceEl = document.getElementById('walletBalance');
    
    if (userNameEl) userNameEl.textContent = currentOrganiser?.name?.split(' ')[0] || 'User';
    if (userAvatarEl) userAvatarEl.textContent = currentOrganiser?.avatar || 'U';
    if (userRoleEl) userRoleEl.innerHTML = `<i class="fas fa-briefcase"></i> ${currentOrganiser?.profession || 'Provider'}`;
    if (walletBalanceEl) walletBalanceEl.textContent = organiserWallet.balance.toLocaleString();
}

// Organizer page/js/data.js

async function fetchPortfolioItems() {
    try {
        const response = await apiRequest('portfolio/', 'GET');
        console.log('Raw portfolio response:', response);
        
        // ========== الإصلاح الأساسي: التعامل مع Pagination ==========
        let items = [];
        if (Array.isArray(response)) {
            // إذا كان الـ API لا يستخدم pagination (نادر)
            items = response;
        } else if (response.results && Array.isArray(response.results)) {
            // إذا كان الـ API يستخدم pagination (وهو الحال هنا)
            items = response.results;
        } else {
            console.error('Unexpected API response format:', response);
            portfolioItems = [];
            return [];
        }
        // ===========================================================

        portfolioItems = items.map(item => ({
            id: item.id,
            title: item.title,
            category: item.category,
            categoryDisplay: getCategoryDisplay(item.category),
            description: item.description,
            
            images: (item.images || []).map(img => {
                return img.image_url || img.image || img;
            }).filter(url => url),
            
            tags: item.tags || [],
            date: item.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
            created_at: item.created_at,
            views: item.views || 0,
            likes: item.likes || 0
        }));
        
        console.log('Processed portfolio items:', portfolioItems);
        return portfolioItems;
    } catch (error) {
        console.error('Failed to fetch portfolio:', error);
        portfolioItems = []; // تأكد من تفريغها عند الخطأ
        return [];
    }
}
function getCategoryDisplay(category) {
    const displays = {
        'wedding': '💒 Wedding',
        'corporate': '🏢 Corporate',
        'conference': '🎯 Conference',
        'party': '🎉 Party',
        'workshop': '🔧 Workshop',
        'photography': '📸 Photography'
    };
    return displays[category] || category;
}


async function fetchRequests() {
    try {
        // هذا الـ endpoint يعيد قائمة بـ EventProvider
        const response = await apiRequest('events/requests/', 'GET');
        console.log('Raw requests response:', response);
        
        // معالجة Pagination (نفس المنطق السابق)
        let requestsData = [];
        if (Array.isArray(response)) {
            requestsData = response;
        } else if (response.results && Array.isArray(response.results)) {
            requestsData = response.results;
        } else {
            console.error('Unexpected requests response format:', response);
            requests = [];
            return [];
        }

        // هنا التغيير الأساسي: قراءة الحقول الصحيحة
        requests = requestsData.map(item => {
            // استخراج اسم العميل من كائن event المضمن
            const clientName = item.event?.client_name || 'Client';
            const clientAvatar = item.event?.client_avatar || 'C';
            
            // استخراج بيانات الفعالية
            const eventTitle = item.event?.title || 'Event';
            const eventDate = item.event?.start_date || new Date().toISOString();
            const eventLocation = item.event?.location || '';
            const eventDescription = item.event?.description || '';

            // حساب المبلغ والمدة
            const budget = parseFloat(item.payment_amount) || 0;
            // يمكنك إضافة منطق لحساب الساعات هنا إذا كان موجوداً في event.requirements
            const hours = 4; // قيمة افتراضية - يمكن تحسينها لاحقاً

            return {
                id: item.id, // هذا هو ID الدعوة (EventProvider ID)
                eventId: item.event?.id,
                clientId: item.event?.client,
                client: clientName,
                clientAvatar: clientAvatar,
                clientRating: 4.5, // تحتاج لإضافتها لاحقاً
                clientEvents: 0, // تحتاج لإضافتها لاحقاً
                event: eventTitle,
                eventType: item.service_name || 'event',
                date: eventDate,
                location: eventLocation,
                budget: budget,
                hours: hours,
                requirements: eventDescription,
                status: item.status, // 'invited', 'accepted', etc.
                createdAt: item.invited_at,
                messages: []
            };
        });
        
        console.log('Processed requests:', requests);
        return requests;
    } catch (error) {
        console.error('Failed to fetch requests:', error);
        requests = [];
        return [];
    }
}

async function fetchOrganiserEvents() {
    try {
        const data = await apiRequest('events/my-events/', 'GET');
        organiserEvents = data.events?.map(event => ({
            id: event.id,
            title: event.title,
            type: event.type,
            typeIcon: event.type_icon || 'fa-calendar-check',
            date: event.date,
            time: event.time,
            location: event.location,
            status: event.status,
            statusColor: event.status_color || getStatusColor(event.status),
            client: event.client,
            clientId: event.client_id,
            clientAvatar: event.client_avatar || 'C',
            payment: event.payment || 0,
            hours: event.hours || 0,
            attendees: event.attendees || 0,
            requirements: event.requirements || '',
            notes: event.notes || ''
        })) || [];
        return organiserEvents;
    } catch (error) {
        console.error('Failed to fetch events:', error);
        return [];
    }
}

async function fetchTransactions() {
    try {
        const data = await apiRequest('earnings/transactions/', 'GET');
        organiserTransactions = data.transactions?.map(t => ({
            id: t.id,
            date: t.date,
            type: t.type,
            typeDisplay: t.type_display,
            amount: t.amount,
            status: t.status,
            event: t.event,
            eventId: t.event_id,
            method: t.method,
            reference: t.reference
        })) || [];
        return organiserTransactions;
    } catch (error) {
        console.error('Failed to fetch transactions:', error);
        return [];
    }
}

async function fetchReviews() {
    try {
        const data = await apiRequest('reviews/', 'GET');
        reviews = data.reviews?.map(r => ({
            id: r.id,
            clientId: r.reviewer,
            client: r.client,
            avatar: r.client_avatar || 'C',
            rating: r.rating,
            date: r.date,
            comment: r.comment,
            event: r.event,
            eventId: r.event_id,
            helpful: r.helpful || 0
        })) || [];
        return reviews;
    } catch (error) {
        console.error('Failed to fetch reviews:', error);
        return [];
    }
}

async function fetchNotifications() {
    try {
        const data = await apiRequest('notifications/', 'GET');
        organiserNotifications = data.map(n => ({
            id: n.id,
            type: n.type,
            title: n.title,
            message: n.content,
            time: getTimeAgo(n.created_at),
            read: n.is_read,
            icon: getIconForType(n.type),
            color: getColorForType(n.type),
            link: n.link,
            metadata: n.metadata
        }));
        return organiserNotifications;
    } catch (error) {
        console.error('Failed to fetch notifications:', error);
        return [];
    }
}

async function fetchChatRooms() {
    try {
        const data = await apiRequest('chat/', 'GET');
        chatRooms = data.map(conv => ({
            id: conv.id,
            clientId: conv.participants?.find(p => p.user !== currentOrganiser?.id)?.user,
            clientName: conv.participants?.find(p => p.user !== currentOrganiser?.id)?.user_name || 'Client',
            clientAvatar: conv.participants?.find(p => p.user !== currentOrganiser?.id)?.user_avatar || 'C',
            eventId: conv.event,
            eventName: conv.event_title || 'Chat',
            lastMessage: conv.last_message?.content || 'No messages',
            lastMessageTime: conv.last_message?.sent_at || new Date().toISOString(),
            unread: conv.unread_count || 0,
            status: 'active',
            messages: conv.messages?.map(msg => ({
                id: msg.id,
                sender: msg.sender === currentOrganiser?.id ? 'organiser' : 'client',
                senderName: msg.sender_name,
                content: msg.content,
                time: msg.sent_at,
                read: msg.is_read
            })) || []
        }));
        return chatRooms;
    } catch (error) {
        console.error('Failed to fetch chat rooms:', error);
        return [];
    }
}

// ==================== ACTION FUNCTIONS ====================
async function acceptRequestAPI(requestId, note = '') {
    try {
        const response = await apiRequest(`events/${requestId}/accept/`, 'POST', { note });
        await refreshAllData();
        showToast('Request accepted successfully!', 'success');
        return response;
    } catch (error) {
        showToast(error.message || 'Failed to accept request', 'error');
        throw error;
    }
}

async function rejectRequestAPI(requestId, reason = '') {
    try {
        const response = await apiRequest(`events/${requestId}/reject/`, 'POST', { reason });
        await refreshAllData();
        showToast('Request rejected', 'info');
        return response;
    } catch (error) {
        showToast(error.message || 'Failed to reject request', 'error');
        throw error;
    }
}

async function createPortfolioItemAPI(formData) {
    try {
        const response = await apiRequest('portfolio/', 'POST', formData, true);
        await fetchPortfolioItems();
        showToast('Portfolio item added!', 'success');
        return response;
    } catch (error) {
        showToast(error.message || 'Failed to add portfolio item', 'error');
        throw error;
    }
}

async function updatePortfolioItemAPI(itemId, formData) {
    try {
        const response = await apiRequest(`portfolio/${itemId}/`, 'PUT', formData, true);
        await fetchPortfolioItems();
        showToast('Portfolio item updated!', 'success');
        return response;
    } catch (error) {
        showToast(error.message || 'Failed to update portfolio item', 'error');
        throw error;
    }
}

async function deletePortfolioItemAPI(itemId) {
    try {
        await apiRequest(`portfolio/${itemId}/`, 'DELETE');
        await fetchPortfolioItems();
        showToast('Portfolio item deleted', 'success');
    } catch (error) {
        showToast(error.message || 'Failed to delete portfolio item', 'error');
        throw error;
    }
}

async function withdrawEarningsAPI(amount, method, details) {
    try {
        const response = await apiRequest('earnings/withdraw/', 'POST', {
            amount: parseFloat(amount),
            method: method,
            account_details: details
        });
        await fetchCurrentOrganiser();
        await fetchTransactions();
        showToast(`Withdrawal of ${amount} Coins requested!`, 'success');
        return response;
    } catch (error) {
        showToast(error.message || 'Withdrawal failed', 'error');
        throw error;
    }
}

async function markEventCompletedAPI(eventId) {
    try {
        const response = await apiRequest(`events/${eventId}/complete/`, 'POST');
        await fetchOrganiserEvents();
        await fetchCurrentOrganiser();
        showToast('Event marked as completed!', 'success');
        return response;
    } catch (error) {
        showToast(error.message || 'Failed to complete event', 'error');
        throw error;
    }
}

async function sendMessageAPI(conversationId, content) {
    try {
        const response = await apiRequest('messages/', 'POST', {
            conversation: conversationId,
            content: content
        });
        return response;
    } catch (error) {
        console.error('Failed to send message:', error);
        throw error;
    }
}

async function markNotificationReadAPI(notificationId) {
    try {
        await apiRequest(`notifications/${notificationId}/mark-read/`, 'POST');
    } catch (error) {
        console.error('Failed to mark notification read:', error);
    }
}

async function markAllNotificationsReadAPI() {
    try {
        await apiRequest('notifications/mark-all-read/', 'POST');
        organiserNotifications.forEach(n => n.read = true);
    } catch (error) {
        console.error('Failed to mark all notifications read:', error);
    }
}

async function updateProfileAPI(profileData) {
    try {
        const response = await apiRequest('settings/profile/', 'PUT', profileData);
        await fetchCurrentOrganiser();
        showToast('Profile updated!', 'success');
        return response;
    } catch (error) {
        showToast(error.message || 'Failed to update profile', 'error');
        throw error;
    }
}

async function updatePricingAPI(hourlyRate) {
    try {
        const response = await apiRequest('settings/pricing/', 'PUT', { hourly_rate: parseFloat(hourlyRate) });
        showToast('Pricing updated!', 'success');
        return response;
    } catch (error) {
        showToast(error.message || 'Failed to update pricing', 'error');
        throw error;
    }
}

async function changePasswordAPI(currentPassword, newPassword, confirmPassword) {
    try {
        const response = await apiRequest('settings/change-password/', 'POST', {
            current_password: currentPassword,
            new_password: newPassword,
            confirm_password: confirmPassword
        });
        showToast('Password changed!', 'success');
        return response;
    } catch (error) {
        showToast(error.message || 'Failed to change password', 'error');
        throw error;
    }
}

// ==================== REFRESH ALL DATA ====================
async function refreshAllData() {
    await Promise.all([
        fetchCurrentOrganiser(),
        fetchPortfolioItems(),
        fetchRequests(),
        fetchOrganiserEvents(),
        fetchTransactions(),
        fetchReviews(),
        fetchNotifications(),
        fetchChatRooms()
    ]);
}

// ==================== HELPER FUNCTIONS ====================
function getStatusColor(status) {
    const colors = {
        'pending': '#f59e0b', 'invited': '#f59e0b',
        'accepted': '#10b981',
        'rejected': '#ef4444', 'declined': '#ef4444',
        'completed': '#667eea', 'worked': '#667eea',
        'upcoming': '#f59e0b',
        'ongoing': '#10b981', 'in_progress': '#10b981',
        'approved': '#10b981',
        'cancelled': '#ef4444'
    };
    return colors[status] || '#667eea';
}

function getStatusText(status) {
    const texts = {
        'pending': '⏳ Pending', 'invited': '⏳ Pending',
        'accepted': '✅ Accepted',
        'rejected': '❌ Rejected', 'declined': '❌ Rejected',
        'completed': '✓ Completed', 'worked': '✓ Completed',
        'upcoming': '📅 Upcoming',
        'ongoing': '🔄 Ongoing', 'in_progress': '🔄 Ongoing'
    };
    return texts[status] || status;
}

function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(dateTimeStr) {
    if (!dateTimeStr) return 'N/A';
    const date = new Date(dateTimeStr);
    return date.toLocaleString();
}

function getRatingStars(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5;
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '★';
    if (halfStar) stars += '½';
    for (let i = stars.length; i < 5; i++) stars += '☆';
    return stars;
}

function getTimeAgo(dateStr) {
    if (!dateStr) return 'Just now';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    return `${Math.floor(diff / 86400)} days ago`;
}

function getIconForType(type) {
    const icons = {
        'event': 'fa-calendar-check',
        'payment': 'fa-coins',
        'chat': 'fa-comment',
        'review': 'fa-star',
        'system': 'fa-bell',
        'request': 'fa-inbox',
        'message': 'fa-comment'
    };
    return icons[type] || 'fa-bell';
}

function getColorForType(type) {
    const colors = {
        'event': '#667eea',
        'payment': '#10b981',
        'chat': '#f59e0b',
        'review': '#fbbf24',
        'system': '#ef4444',
        'request': '#f59e0b',
        'message': '#10b981'
    };
    return colors[type] || '#667eea';
}

function updateNotificationCount() {
    const unreadCount = organiserNotifications.filter(n => !n.read).length;
    const badge = document.getElementById('notificationCount');
    if (badge) {
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? 'flex' : 'none';
    }
    updateChatUnreadCount();
}

function updateChatUnreadCount() {
    const totalUnread = chatRooms.reduce((sum, room) => sum + (room.unread || 0), 0);
    const chatBadge = document.getElementById('chatUnreadBadge');
    const bottomBadge = document.getElementById('bottomChatBadge');
    
    if (chatBadge) {
        chatBadge.textContent = totalUnread;
        chatBadge.style.display = totalUnread > 0 ? 'flex' : 'none';
    }
    if (bottomBadge) {
        bottomBadge.textContent = totalUnread;
        bottomBadge.style.display = totalUnread > 0 ? 'flex' : 'none';
    }
}

function getCategoryIcon(category) {
    const icons = {
        'wedding': 'fa-ring',
        'conference': 'fa-users',
        'party': 'fa-glass-cheers',
        'corporate': 'fa-building',
        'workshop': 'fa-chalkboard-teacher',
        'photography': 'fa-camera'
    };
    return icons[category] || 'fa-image';
}

// Export for other files
window.API_BASE_URL = API_BASE_URL;
window.apiRequest = apiRequest;
window.currentOrganiser = currentOrganiser;
window.portfolioItems = portfolioItems;
window.requests = requests;
window.organiserEvents = organiserEvents;
window.reviews = reviews;
window.organiserWallet = organiserWallet;
window.organiserTransactions = organiserTransactions;
window.organiserNotifications = organiserNotifications;
window.chatRooms = chatRooms;
window.currentChatRoom = currentChatRoom;

window.fetchCurrentOrganiser = fetchCurrentOrganiser;
window.fetchPortfolioItems = fetchPortfolioItems;
window.fetchRequests = fetchRequests;
window.fetchOrganiserEvents = fetchOrganiserEvents;
window.fetchTransactions = fetchTransactions;
window.fetchReviews = fetchReviews;
window.fetchNotifications = fetchNotifications;
window.fetchChatRooms = fetchChatRooms;
window.refreshAllData = refreshAllData;

window.acceptRequestAPI = acceptRequestAPI;
window.rejectRequestAPI = rejectRequestAPI;
window.createPortfolioItemAPI = createPortfolioItemAPI;
window.updatePortfolioItemAPI = updatePortfolioItemAPI;
window.deletePortfolioItemAPI = deletePortfolioItemAPI;
window.withdrawEarningsAPI = withdrawEarningsAPI;
window.markEventCompletedAPI = markEventCompletedAPI;
window.sendMessageAPI = sendMessageAPI;
window.markNotificationReadAPI = markNotificationReadAPI;
window.markAllNotificationsReadAPI = markAllNotificationsReadAPI;
window.updateProfileAPI = updateProfileAPI;
window.updatePricingAPI = updatePricingAPI;
window.changePasswordAPI = changePasswordAPI;

window.getStatusColor = getStatusColor;
window.getStatusText = getStatusText;
window.formatDate = formatDate;
window.formatDateTime = formatDateTime;
window.getRatingStars = getRatingStars;
window.updateNotificationCount = updateNotificationCount;
window.updateChatUnreadCount = updateChatUnreadCount;
window.getCategoryIcon = getCategoryIcon;