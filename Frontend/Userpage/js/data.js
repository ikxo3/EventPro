// ==================== DATA.JS - CONNECTED TO BACKEND ====================

// ==================== API CONFIGURATION ====================
const API_BASE_URL = 'http://localhost:8000/api';

// ==================== STATE VARIABLES ====================
let organisers = [];
let events = [];
let forms = [];
let formResponses = {};
let chatRooms = [];
let history = [];
let transactions = [];
let certificates = [];
let walletBalance = 0;
let currentUser = null;
let currentQR = null;
let currentEventName = '';
let selectedOrganisers = [];
let currentChatRoom = null;
let selectedPackage = null;
let autoAssignMode = true;
let fieldCount = 1;
let currentTemplate = 1;
let draggingElement = null;
let dragOffsetX = 0;
let dragOffsetY = 0;

// Payment Packages
let paymentPackages = [
    { id: 1, coins: 100, price: 1000, popular: false, bonus: 0, icon: '🪙' },
    { id: 2, coins: 200, price: 1900, popular: false, bonus: 5, icon: '🌱' },
    { id: 3, coins: 500, price: 4500, popular: true, bonus: 10, icon: '🔥' },
    { id: 4, coins: 1000, price: 8000, popular: false, bonus: 15, icon: '💎' },
    { id: 5, coins: 2000, price: 15000, popular: false, bonus: 20, icon: '👑' }
];

// ==================== API HELPER FUNCTIONS ====================

async function apiRequest(endpoint, method = 'GET', data = null, requiresAuth = true) {
    const url = `${API_BASE_URL}/${endpoint}`;
    const headers = {
        'Content-Type': 'application/json',
    };
    
    if (requiresAuth) {
        let token = localStorage.getItem('access_token');
        if (!token) {
            // No token, redirect to login
            redirectToLogin();
            throw new Error('No authentication token found');
        }
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const options = {
        method: method,
        headers: headers,
    };
    
    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(url, options);
        
        // Handle token expiration (401 Unauthorized)
        if (response.status === 401) {
            // Try to refresh token
            const refreshed = await refreshAccessToken();
            if (refreshed) {
                // Retry with new token
                const newToken = localStorage.getItem('access_token');
                headers['Authorization'] = `Bearer ${newToken}`;
                options.headers = headers;
                const retryResponse = await fetch(url, options);
                const retryData = await retryResponse.json();
                if (!retryResponse.ok) {
                    throw new Error(retryData.error || retryData.message || 'Request failed');
                }
                return retryData;
            } else {
                // Refresh failed, redirect to login
                redirectToLogin();
                throw new Error('Session expired. Please login again.');
            }
        }
        
        const responseData = await response.json();
        
        if (!response.ok) {
            throw new Error(responseData.error || responseData.message || 'Request failed');
        }
        
        return responseData;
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

function redirectToLogin() {
    // Clear storage
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    localStorage.removeItem('user_role');

    // Redirect to login page
    window.location.href = '../Auth page/index.html';
}

function checkAuth() {
    const token = localStorage.getItem('access_token');
    if (!token) {
        redirectToLogin();
        return false;
    }
    return true;
}

// ==================== FETCH FUNCTIONS ====================

async function fetchCurrentUser() {
    try {
        const user = await apiRequest('auth/profile/', 'GET', null, true);
        if (user) {
            currentUser = user;
            localStorage.setItem('user', JSON.stringify(user));
            
            // Update UI with user info
            updateUserDisplay();
            return user;
        }
    } catch (error) {
        console.error('Failed to fetch user:', error);
        if (error.message.includes('No authentication token') || error.message.includes('expired')) {
            redirectToLogin();
        }
    }
    return null;
}

function updateUserDisplay() {
    const user = currentUser || JSON.parse(localStorage.getItem('user') || '{}');
    const userNameEl = document.querySelector('.user-name');
    const userAvatarEl = document.querySelector('.user-avatar-mini');
    
    if (userNameEl) {
        userNameEl.textContent = user.full_name || user.first_name || 'User';
    }
    if (userAvatarEl) {
        userAvatarEl.textContent = (user.full_name || user.first_name || 'U').charAt(0).toUpperCase();
    }
}

async function fetchServices() {
    try {
        const services = await apiRequest('services/', 'GET', null, true);
        return services;
    } catch (error) {
        console.error('Failed to fetch services:', error);
        return [];
    }
}

// ==================== UPDATED fetchOrganisers in data.js ====================

async function fetchOrganisers() {
    try {
        const providers = await apiRequest('providers/', 'GET', null, true);
        console.log('Fetched providers from API:', JSON.stringify(providers, null, 2));
        
        organisers = providers.map(provider => {
            // محاولة استخراج specialty من عدة مصادر محتملة
            let specialty = 'Service Provider';
            let hourlyRate = 50;
            
            // من provider_services
            if (provider.provider_services && provider.provider_services.length > 0) {
                const firstService = provider.provider_services[0];
                specialty = firstService.service_name || 
                           firstService.service?.name || 
                           'Service Provider';
                hourlyRate = parseFloat(firstService.hourly_rate) || 50;
            }
            // من provider_profile
            else if (provider.provider_profile) {
                if (provider.provider_profile.specialty) {
                    specialty = provider.provider_profile.specialty;
                }
                if (provider.provider_profile.hourly_rate) {
                    hourlyRate = parseFloat(provider.provider_profile.hourly_rate);
                }
            }
            // من الحقول المباشرة
            else if (provider.specialty) {
                specialty = provider.specialty;
            }
            if (provider.hourly_rate) {
                hourlyRate = parseFloat(provider.hourly_rate);
            }
            
            // إذا كانت specialty لا تزال 'Service Provider'، حاول استخراجها من service name
            if (specialty === 'Service Provider' && provider.service) {
                specialty = provider.service;
            }
            
            console.log(`Processing provider ${provider.id}:`, {
                name: provider.full_name || `${provider.first_name} ${provider.last_name}`,
                specialty: specialty,
                hourlyRate: hourlyRate,
                rawData: provider
            });
            
            return {
                id: provider.id,
                name: provider.full_name || `${provider.first_name} ${provider.last_name}`,
                specialty: specialty,
                service: specialty,
                rating: provider.rating || provider.provider_profile?.rating || 0,
                events: provider.total_events || provider.provider_profile?.total_events || 0,
                hourlyRate: hourlyRate,
                packageRate: hourlyRate * 8,
                status: 'active',
                bio: provider.bio || provider.provider_profile?.bio || '',
                avatar: provider.avatar?.url || null,
                portfolio: [],
                reviews: [],
                average_rating: provider.rating || provider.provider_profile?.rating || 0,
                total_reviews: provider.provider_profile?.total_reviews || 0
            };
        });
        
        console.log('Processed organisers:', organisers.map(o => ({ 
            id: o.id, 
            name: o.name, 
            specialty: o.specialty, 
            hourlyRate: o.hourlyRate 
        })));
        
        return organisers;
    } catch (error) {
        console.error('Failed to fetch organisers:', error);
        return [];
    }
}

// data.js - تعديل دالة جلب البورتفوليو

async function fetchOrganiserPortfolio(organiserId) {
    try {
        const portfolio = await apiRequest(`providers/${organiserId}/portfolio/`, 'GET', null, true);
        
        // معالجة البيانات لإضافة URLs كاملة للصور
        const processedPortfolio = portfolio.map(item => {
            // معالجة الصور
            let processedImages = [];
            
            if (item.images && item.images.length > 0) {
                processedImages = item.images.map(img => {
                    // إذا كان المسار نسبي، أضف BASE_URL
                    if (img.image_url && !img.image_url.startsWith('http')) {
                        return `${API_BASE_URL.replace('/api', '')}${img.image_url}`;
                    }
                    if (img.image && !img.image.startsWith('http')) {
                        return `${API_BASE_URL.replace('/api', '')}${img.image}`;
                    }
                    return img.image_url || img.image;
                });
            }
            
            // معالجة صورة الغلاف
            let coverImageUrl = null;
            if (item.cover_image_url) {
                coverImageUrl = item.cover_image_url.startsWith('http') 
                    ? item.cover_image_url 
                    : `${API_BASE_URL.replace('/api', '')}${item.cover_image_url}`;
            } else if (processedImages.length > 0) {
                coverImageUrl = processedImages[0];
            }
            
            return {
                ...item,
                images: processedImages,
                cover_image_url: coverImageUrl,
                // إضافة حقل image_url للتوافق
                image_url: coverImageUrl || (processedImages[0] || null)
            };
        });
        
        console.log('Processed portfolio:', processedPortfolio);
        return processedPortfolio;
        
    } catch (error) {
        console.error('Failed to fetch portfolio:', error);
        return [];
    }
}
async function fetchEvents() {
    try {
        const eventsData = await apiRequest('events/', 'GET', null, true);
        
        events = eventsData.map(event => {
            // Get event providers data
            const eventProviders = event.event_providers || [];
            
            // Build organiserDetails from event_providers
            const organiserDetails = eventProviders.map(ep => ({
                id: ep.provider,
                name: ep.provider_name,
                specialty: ep.service_name,
                status: ep.status,
                payment_amount: ep.payment_amount,
                rating: 0, // يمكن جلبها من API منفصل إذا لزم الأمر
                hourlyRate: ep.payment_amount ? ep.payment_amount / 4 : 0,
                events: 0
            }));
            
            // Build invitation status map
            const invitationStatus = {};
            eventProviders.forEach(ep => {
                invitationStatus[ep.provider] = ep.status;
            });
            
            // Calculate totals
            const organisersCost = eventProviders.reduce((sum, ep) => sum + (parseFloat(ep.payment_amount) || 0), 0);
            const platformFee = parseFloat(event.platform_fee) || Math.round(organisersCost * 0.03);
            const totalCost = parseFloat(event.total_cost) || (organisersCost + platformFee);
            
            return {
                id: event.id,
                title: event.title,
                type: event.category,
                date: event.start_date,
                location: event.location,
                status: event.status,
                registered: event.current_attendees || 0,
                organisers: eventProviders.map(ep => ep.provider),
                organiserDetails: organiserDetails,  // ← هذا مهم جداً
                event_providers: eventProviders,
                totalCost: totalCost,
                platformFee: platformFee,
                organisersCost: organisersCost,
                description: event.description,
                requirements: (event.requirements || []).map(req => ({
                    id: req.id,
                    type: req.service_name,
                    hours: req.hours_needed,
                    assigned: req.assigned_provider !== null
                })),
                invitationStatus: invitationStatus,
                acceptedCount: eventProviders.filter(ep => ep.status === 'accepted').length,
                pendingCount: eventProviders.filter(ep => ep.status === 'invited').length,
                rejectedCount: eventProviders.filter(ep => ep.status === 'declined').length
            };
        });
        
        return events;
    } catch (error) {
        console.error('Failed to fetch events:', error);
        return [];
    }
}
async function fetchForms() {
    try {
        const formsData = await apiRequest('forms/', 'GET', null, true);
        
        forms = formsData.map(form => ({
            id: form.id,
            title: form.title,
            event: form.event_title,
            maxResponses: form.max_responses || 'Unlimited',
            fields: form.fields?.length || 0,
            description: form.description,
            createdAt: form.created_at?.split('T')[0],
            fieldsData: form.fields || []
        }));
        
        for (const form of forms) {
            try {
                const responses = await apiRequest(`forms/${form.id}/responses/`, 'GET', null, true);
                formResponses[form.id] = responses.map(r => ({
                    id: r.id,
                    data: r.data?.reduce((acc, d) => {
                        acc[d.field_label] = d.value;
                        return acc;
                    }, {}),
                    submittedAt: r.submitted_at
                }));
            } catch (error) {
                formResponses[form.id] = [];
            }
        }
        
        return forms;
    } catch (error) {
        console.error('Failed to fetch forms:', error);
        return [];
    }
}
async function fetchChatRooms() {
    try {
        const conversations = await apiRequest('conversations/', 'GET', null, true);
        
        chatRooms = conversations.map(conv => ({
            id: conv.id,
            event: conv.event_title || `Chat ${conv.id}`,
            eventId: conv.event,
            participants: conv.participants?.map(p => p.user_id) || [],
            lastMessage: conv.last_message?.content || 'No messages',
            lastMessageTime: conv.last_message?.sent_at || new Date().toISOString(),
            unread: conv.unread_count || 0,
            messages: conv.messages?.map(msg => ({
                id: msg.id,
                sender: msg.sender_name,
                senderId: msg.sender,
                content: msg.content,
                time: new Date(msg.sent_at).toLocaleTimeString(),
                sent: msg.sender === currentUser?.id || msg.sender === JSON.parse(localStorage.getItem('user') || '{}').id
            })) || []
        }));
        
        // ✅ التصحيح: ضع هذا السطر هنا داخل try
        window.chatRoomsData = chatRooms;
        
        return chatRooms;
        
    } catch (error) {
        console.error('Failed to fetch chat rooms:', error);
        window.chatRoomsData = []; // في حالة الخطأ، اجعلها مصفوفة فارغة
        return [];
    }
}
async function fetchWalletInfo() {
    try {
        const wallet = await apiRequest('wallet/info/', 'GET', null, true);
        walletBalance = parseFloat(wallet.balance) || 0;
        updateWalletDisplay();
        return wallet;
    } catch (error) {
        console.error('Failed to fetch wallet:', error);
        return null;
    }
}

async function fetchTransactions() {
    try {
        const walletData = await apiRequest('wallet/transactions/', 'GET', null, true);
        
        transactions = walletData.transactions?.map(t => ({
            id: t.id,
            date: t.created_at?.split('T')[0],
            type: t.type,
            coins: parseFloat(t.amount),
            amount: t.description,
            method: t.metadata?.method || 'Platform',
            status: t.status,
            reference: t.reference_id,
            paymentSlip: t.metadata?.payment_slip,
            verifiedAt: t.metadata?.verified_at
        })) || [];
        
        return transactions;
    } catch (error) {
        console.error('Failed to fetch transactions:', error);
        return [];
    }
}

async function fetchHistory() {
    try {
        const historyData = await apiRequest('history/history_list/', 'GET', null, true);
        
        history = historyData.history?.map(item => ({
            date: item.date,
            action: item.action,
            details: item.details,
            status: item.status
        })) || [];
        
        return history;
    } catch (error) {
        console.error('Failed to fetch history:', error);
        return [];
    }
}

async function fetchCertificates() {
    try {
        const certsData = await apiRequest('certificates/', 'GET', null, true);
        
        certificates = certsData.map(cert => ({
            id: cert.id,
            title: cert.certificate_data?.title || 'Certificate',
            recipient: cert.recipient_name,
            event: cert.event_title,
            date: cert.created_at?.split('T')[0],
            template: cert.template_id || 1,
            imageData: cert.pdf_url || null
        })) || [];
        
        return certificates;
    } catch (error) {
        console.error('Failed to fetch certificates:', error);
        return [];
    }
}

async function fetchDashboardStats() {
    try {
        const stats = await apiRequest('dashboard/stats/', 'GET', null, true);
        return stats;
    } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
        return null;
    }
}

async function fetchPackages() {
    try {
        const packages = await apiRequest('packages/packages_list/', 'GET', null, true);
        if (packages && packages.length) {
            paymentPackages = packages;
        }
        return paymentPackages;
    } catch (error) {
        console.error('Failed to fetch packages:', error);
        return paymentPackages;
    }
}

async function loadAllData() {
    console.log('Loading all data from API...');
    
    try {
        await fetchCurrentUser();
        await fetchOrganisers();
        await fetchEvents();
        await Promise.all([
            fetchForms(),
            fetchChatRooms(),  // تأكد من وجود هذا السطر
            fetchTransactions(),
            fetchWalletInfo(),
            fetchHistory(),
            fetchCertificates(),
            fetchPackages()
        ]);
        
        // Load chat rooms separately to ensure they're displayed
        if (typeof loadChatRooms === 'function') {
            await loadChatRooms();
        }
        
        console.log(`Loaded: ${organisers.length} organisers, ${events.length} events, ${forms.length} forms`);
        
        if (typeof updateNotificationCount === 'function') {
            updateNotificationCount();
        }
        
        return true;
    } catch (error) {
        console.error('Failed to load data:', error);
        showToast('Failed to load some data. Please refresh.', 'error');
        return false;
    }
}

// ==================== HELPER FUNCTIONS ====================

function getRatingStars(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5;
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '★';
    if (halfStar) stars += '½';
    for (let i = stars.length; i < 5; i++) stars += '☆';
    return stars;
}

function getStatusColor(status) {
    const colors = {
        'pending': '#f59e0b',
        'accepted': '#10b981',
        'rejected': '#ef4444',
        'active': '#10b981',
        'finished': '#667eea',
        'cancelled': '#ef4444',
        'draft': '#f59e0b',
        'approved': '#10b981',
        'in_progress': '#667eea',
        'completed': '#10b981',
        'worked': '#10b981',
        'invited': '#f59e0b',
        'declined': '#ef4444'
    };
    return colors[status] || '#667eea';
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(dateTimeStr) {
    const date = new Date(dateTimeStr);
    return date.toLocaleString();
}

function updateWalletDisplay() {
    const walletElement = document.getElementById('walletBalance');
    const walletDisplay = document.getElementById('walletDisplay');
    
    if (walletElement) walletElement.textContent = walletBalance.toLocaleString();
    if (walletDisplay) walletDisplay.textContent = walletBalance.toLocaleString();
}

async function fetchServices() {
    try {
        const services = await apiRequest('services/', 'GET', null, true);
        return services;
    } catch (error) {
        console.error('Failed to fetch services:', error);
        // Return default services if API fails
        return [
            { id: 1, name: 'Photographer', description: 'Professional photography services', icon: '📸' },
            { id: 2, name: 'Videographer', description: 'Video recording and editing', icon: '🎥' },
            { id: 3, name: 'Host', description: 'Event hosting and MC services', icon: '🎤' },
            { id: 4, name: 'Caterer', description: 'Food and beverage services', icon: '🍽️' },
            { id: 5, name: 'Decorator', description: 'Event decoration and setup', icon: '🎈' },
            { id: 6, name: 'Makeup Artist', description: 'Professional makeup services', icon: '💄' },
            { id: 7, name: 'Sound Engineer', description: 'Audio and sound systems', icon: '🎵' }
        ];
    }
}
// Export functions
window.loadAllData = loadAllData;
window.fetchOrganisers = fetchOrganisers;
window.fetchEvents = fetchEvents;
window.fetchForms = fetchForms;
window.fetchChatRooms = fetchChatRooms;
window.fetchWalletInfo = fetchWalletInfo;
window.fetchTransactions = fetchTransactions;
window.fetchHistory = fetchHistory;
window.fetchCertificates = fetchCertificates;
window.fetchDashboardStats = fetchDashboardStats;
window.fetchOrganiserPortfolio = fetchOrganiserPortfolio;
window.fetchServices = fetchServices;
window.fetchPackages = fetchPackages;
window.fetchCurrentUser = fetchCurrentUser;
window.apiRequest = apiRequest;
window.updateWalletDisplay = updateWalletDisplay;
window.getRatingStars = getRatingStars;
window.getStatusColor = getStatusColor;
window.formatDate = formatDate;
window.formatDateTime = formatDateTime;
window.checkAuth = checkAuth;
window.redirectToLogin = redirectToLogin;
window.currentTemplate = currentTemplate;

function validateClientAccess() {
    try {
        const userStr = localStorage.getItem('user');
        if (!userStr) {
            redirectToLogin();
            return false;
        }
        
        const user = JSON.parse(userStr);
        const role = user.role;
        
        // الدور الصحيح للـ Client هو 'client'
        if (role !== 'client') {
            console.error('Access denied: User role is', role, 'but expected client');
            showToast('Access denied: This page is only for clients', 'error');
            
            // إعادة توجيه إلى الصفحة المناسبة حسب الدور
            if (role === 'provider') {
                window.location.href = '../../Organizer page/index.html';
            } else {
                redirectToLogin();
            }
            return false;
        }
        
        return true;
        
    } catch (error) {
        console.error('Role validation error:', error);
        redirectToLogin();
        return false;
    }
}

/**
 * التحقق من أن المستخدم مسجل الدخول ودوره Client
 * تُستخدم في بداية تحميل الصفحة
 */
function requireClientAuth() {
    const token = localStorage.getItem('access_token');
    if (!token) {
        redirectToLogin();
        return false;
    }
    return validateClientAccess();
}

// تصدير الدوال للاستخدام في الملفات الأخرى
window.validateClientAccess = validateClientAccess;
window.requireClientAuth = requireClientAuth;