// ==================== ORGANISER MAIN INITIALIZATION ====================
// File: Organizer page/js/main.js

document.addEventListener('DOMContentLoaded', async function() {
    console.log('Organiser Dashboard Initialized');
    
    // Check authentication
    const token = localStorage.getItem('access_token');
    if (!token) {
        window.location.href = '../Auth page/index.html';
        return;
    }
    
    // Show loading state
    showToast('Loading your dashboard...', 'info');
    
    try {
        // Load all data from API
        await refreshAllData();
        
        // Render UI
        loadPortfolio();
        loadRequests('all');
        loadRecentRequests();
        loadOrganiserEvents('all');
        loadEarnings();
        loadOrganiserTransactions('all');
        loadRatings();
        loadReviews('all');
        loadSettings();
        loadChatRooms();
        
        updateNotificationCount();
        
        console.log('✅ Dashboard loaded successfully');
        showToast('Dashboard ready!', 'success');
        
    } catch (error) {
        console.error('Failed to load dashboard:', error);
        showToast('Failed to load data. Please refresh.', 'error');
    }
    
    // Set default dates
    const today = new Date().toISOString().split('T')[0];
    const paymentDate = document.getElementById('paymentDate');
    if (paymentDate) paymentDate.value = today;
});

function initCharts() {}

// Global functions for HTML onclick
window.showSection = showSection;
window.loadPortfolio = loadPortfolio;
window.showAddPortfolioModal = showAddPortfolioModal;
window.closeAddPortfolioModal = closeAddPortfolioModal;
window.addPortfolioItem = addPortfolioItem;
window.editPortfolioItem = editPortfolioItem;
window.deletePortfolioItem = deletePortfolioItem;
window.filterPortfolio = filterPortfolio;
window.acceptRequest = acceptRequest;
window.rejectRequest = rejectRequest;
window.viewRequestDetails = viewRequestDetails;
window.closeRequestDetailsModal = closeRequestDetailsModal;
window.contactClient = contactClient;
window.filterRequests = filterRequests;
window.viewOrganiserEventDetails = viewOrganiserEventDetails;
window.contactClientForEvent = contactClientForEvent;
window.markEventCompleted = markEventCompleted;
window.viewEventSummary = viewEventSummary;
window.filterMyEvents = filterMyEvents;
window.showWithdrawModal = showWithdrawModal;
window.closeWithdrawModal = closeWithdrawModal;
window.processWithdraw = processWithdraw;
window.filterTransactions = filterTransactions;
window.markReviewHelpful = markReviewHelpful;
window.reportReview = reportReview;
window.showSettingsTab = showSettingsTab;
window.saveProfile = saveProfile;
window.savePreferences = savePreferences;
window.saveNotifications = saveNotifications;
window.savePrivacy = savePrivacy;
window.removeAvatar = removeAvatar;
window.checkPasswordStrength = checkPasswordStrength;
window.changePassword = changePassword;
window.performSearch = performSearch;
window.toggleNotificationsDropdown = toggleNotificationsDropdown;
window.toggleLanguage = toggleLanguage;
window.logout = logout;
window.markAllNotificationsRead = markAllNotificationsRead;
window.showChat = showChat;
window.openChatRoom = openChatRoom;
window.sendMessage = sendMessage;
window.handleChatKeyPress = handleChatKeyPress;
window.closeChat = closeChat;
window.changeSlide = changeSlide;
window.goToSlide = goToSlide;
