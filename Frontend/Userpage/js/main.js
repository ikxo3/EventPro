// ==================== MAIN.JS - INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', async function() {
    console.log('Event Pro platform initializing...');
    
    if (!requireClientAuth()) {
        return; 
    }
    
    const loadingOverlay = document.createElement('div');
    loadingOverlay.id = 'loadingOverlay';
    loadingOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, #034091, #09997a);
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-direction: column;
        transition: opacity 0.5s ease;
    `;
    loadingOverlay.innerHTML = `
        <div class="loader" style="width: 60px; height: 60px; border: 4px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spin 1s linear infinite;"></div>
        <p style="color: white; margin-top: 20px; font-weight: 500;">Loading your dashboard...</p>
    `;
    
    if (!document.getElementById('loaderKeyframes')) {
        const style = document.createElement('style');
        style.id = 'loaderKeyframes';
        style.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(loadingOverlay);
    
    try {
        await loadAllData();
        
        if (typeof loadRecentEvents === 'function') await loadRecentEvents();
        if (typeof loadAllEvents === 'function') await loadAllEvents();
        if (typeof loadOrganisersList === 'function') await loadOrganisersList();
        if (typeof loadForms === 'function') await loadForms();
        if (typeof loadChatRooms === 'function') await loadChatRooms();
        if (typeof loadHistory === 'function') await loadHistory();
        if (typeof loadPaymentData === 'function') await loadPaymentData();
        if (typeof loadEventsForSelect === 'function') await loadEventsForSelect();
        if (typeof loadCertificatesGallery === 'function') await loadCertificatesGallery();
        if (typeof updateWalletDisplay === 'function') updateWalletDisplay();
        if (typeof updateNotificationCount === 'function') updateNotificationCount();
        if (typeof loadReviews === 'function') {
          await loadReviews();
}
        setTimeout(() => {
            if (typeof initCertificateDesigner === 'function') initCertificateDesigner();
        }, 500);
        
        const paymentDate = document.getElementById('paymentDate');
        if (paymentDate) paymentDate.value = new Date().toISOString().split('T')[0];
        
        const certDate = document.getElementById('dateInput');
        if (certDate) certDate.value = new Date().toISOString().split('T')[0];
        
        if (typeof settingsManager !== 'undefined') {
            setTimeout(() => settingsManager.loadSettings(), 100);
        }
        
        if (typeof initEventTypeSelect === 'function') initEventTypeSelect();
        
        console.log('✅ Event Pro platform initialized successfully');
        
    } catch (error) {
        console.error('❌ Failed to initialize platform:', error);
        showToast('Failed to load data. Please check your connection.', 'error');
    } finally {
        setTimeout(() => {
            loadingOverlay.style.opacity = '0';
            setTimeout(() => {
                if (loadingOverlay.parentNode) loadingOverlay.remove();
            }, 500);
        }, 500);
    }
});
function toggleSideMenu() {
    const sideMenu = document.getElementById('sideMenu');
    const overlay = document.getElementById('menuOverlay');
    
    if (sideMenu && overlay) {
        sideMenu.classList.toggle('open');
        overlay.classList.toggle('active');
        
        if (sideMenu.classList.contains('open')) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
    }
}

document.addEventListener('click', function(event) {
    const dropdown = document.getElementById('notificationsDropdown');
    const notificationBadge = document.querySelector('.notification-badge');
    
    if (dropdown && notificationBadge && !dropdown.contains(event.target) && !notificationBadge.contains(event.target)) {
        dropdown.classList.remove('show');
    }
});

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const sideMenu = document.getElementById('sideMenu');
        if (sideMenu && sideMenu.classList.contains('open')) toggleSideMenu();
        
        const dropdown = document.getElementById('notificationsDropdown');
        if (dropdown && dropdown.classList.contains('show')) dropdown.classList.remove('show');
        
        const activeModal = document.querySelector('.modal.active');
        if (activeModal) {
            activeModal.classList.remove('active');
            activeModal.style.display = 'none';
        }
    }
});

window.addEventListener('resize', function() {
    if (window.innerWidth > 768) {
        const sideMenu = document.getElementById('sideMenu');
        const overlay = document.getElementById('menuOverlay');
        if (sideMenu && sideMenu.classList.contains('open')) {
            sideMenu.classList.remove('open');
            if (overlay) overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    }
});

window.toggleSideMenu = toggleSideMenu;
// Fix Add Funds Button
document.addEventListener('DOMContentLoaded', function() {
    // تأكد من ربط زر Add Funds بشكل صحيح
    const addFundsBtn = document.getElementById('addFundsBtn');
    if (addFundsBtn) {
        // إزالة أي مستمعات قديمة
        const newBtn = addFundsBtn.cloneNode(true);
        addFundsBtn.parentNode.replaceChild(newBtn, addFundsBtn);
        
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Add Funds button clicked!');
            
            // تأكد من وجود الدالة showAddFundsModal
            if (typeof showAddFundsModal === 'function') {
                showAddFundsModal();
            } else {
                console.error('showAddFundsModal is not defined');
                showToast('Payment system loading...', 'info');
                // محاولة استدعاء الدالة بعد تأخير بسيط
                setTimeout(() => {
                    if (typeof showAddFundsModal === 'function') {
                        showAddFundsModal();
                    } else {
                        showToast('Please refresh the page', 'error');
                    }
                }, 500);
            }
        });
    }
    
    // أيضًا ربط زر Add Funds في الـ Quick Actions
    const quickActionBtn = document.querySelector('.quick-action-card[onclick="addFunds()"]');
    if (quickActionBtn) {
        quickActionBtn.removeAttribute('onclick');
        quickActionBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Quick action Add Funds clicked!');
            showSection('payments');
            setTimeout(() => {
                if (typeof showAddFundsModal === 'function') {
                    showAddFundsModal();
                } else {
                    console.error('showAddFundsModal is not defined after switching to payments');
                }
            }, 300);
        });
    }
});
// Initialize language selector
if (typeof initLanguageSelector === 'function') {
    initLanguageSelector();
}

// Update active language checkmark
function updateLanguageCheckmarks() {
    const checkEn = document.getElementById('langCheckEn');
    const checkFr = document.getElementById('langCheckFr');
    const checkAr = document.getElementById('langCheckAr');
    
    if (checkEn) checkEn.textContent = currentLanguage === 'en' ? '✓' : '';
    if (checkFr) checkFr.textContent = currentLanguage === 'fr' ? '✓' : '';
    if (checkAr) checkAr.textContent = currentLanguage === 'ar' ? '✓' : '';
}

// Override setLanguage to update checkmarks
const originalSetLanguage = window.setLanguage;
window.setLanguage = function(lang) {
    originalSetLanguage(lang);
    updateLanguageCheckmarks();
};

// Call this after loading
setTimeout(updateLanguageCheckmarks, 100);