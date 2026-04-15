// payments.js - نسخة كاملة ومحسنة

// ==================== SIMPLE PAYMENT SYSTEM ====================

// Load payment data on section show
function loadPaymentData() {
    loadWalletOverview();
    loadTransactionHistory();
    loadPaymentStats();
    updateWalletDisplay();
}

// Load wallet overview
function loadWalletOverview() {
    const totalPurchased = transactions
        .filter(t => t.type === 'purchase' && t.status === 'completed')
        .reduce((sum, t) => sum + t.coins, 0);
    
    const totalSpent = transactions
        .filter(t => (t.type === 'event_payment') && t.status === 'completed')
        .reduce((sum, t) => sum + Math.abs(t.coins), 0);
    
    const pendingTransactions = transactions.filter(t => t.status === 'pending').length;
    
    const totalPurchasedEl = document.getElementById('totalPurchased');
    const totalSpentEl = document.getElementById('totalSpent');
    const walletDisplayEl = document.getElementById('walletDisplay');
    
    if (totalPurchasedEl) totalPurchasedEl.textContent = totalPurchased.toLocaleString();
    if (totalSpentEl) totalSpentEl.textContent = totalSpent.toLocaleString();
    if (walletDisplayEl) walletDisplayEl.textContent = walletBalance.toLocaleString();
    
    // Add pending badge if any
    const walletOverview = document.querySelector('.wallet-overview');
    if (pendingTransactions > 0 && walletOverview) {
        let pendingElement = walletOverview.querySelector('.pending-badge');
        if (!pendingElement) {
            pendingElement = document.createElement('span');
            pendingElement.className = 'pending-badge';
            pendingElement.style.cssText = 'background: #f59e0b; color: white; padding: 0.2rem 0.8rem; border-radius: 20px; font-size: 0.8rem; margin-left: 10px;';
            pendingElement.textContent = `${pendingTransactions} pending`;
            const titleEl = walletOverview.querySelector('h3');
            if (titleEl) titleEl.appendChild(pendingElement);
        } else {
            pendingElement.textContent = `${pendingTransactions} pending`;
        }
    }
}

// Load payment stats
function loadPaymentStats() {
    const totalTransactionsEl = document.getElementById('totalTransactionsCount');
    const purchasesCountEl = document.getElementById('purchasesCount');
    const eventPaymentsCountEl = document.getElementById('eventPaymentsCount');
    
    if (totalTransactionsEl) totalTransactionsEl.textContent = transactions.length;
    if (purchasesCountEl) purchasesCountEl.textContent = transactions.filter(t => t.type === 'purchase').length;
    if (eventPaymentsCountEl) eventPaymentsCountEl.textContent = transactions.filter(t => t.type === 'event_payment').length;
}

// Load transaction history
function loadTransactionHistory(filter = 'all') {
    const container = document.getElementById('transactionHistory');
    if (!container) return;
    
    let filtered = transactions;
    if (filter !== 'all') {
        filtered = transactions.filter(t => t.type === filter);
    }
    
    if (filtered.length === 0) {
        container.innerHTML = createEmptyStateHTML();
        return;
    }
    
    // Create modern timeline view
    container.innerHTML = `
        <div class="transaction-modern-view">
            <div class="transaction-stats-bar">
                <div class="stats-item">
                    <span class="stats-label">Total</span>
                    <span class="stats-value">${filtered.length}</span>
                </div>
                <div class="stats-item">
                    <span class="stats-label">Completed</span>
                    <span class="stats-value success">${filtered.filter(t => t.status === 'completed').length}</span>
                </div>
                <div class="stats-item">
                    <span class="stats-label">Pending</span>
                    <span class="stats-value warning">${filtered.filter(t => t.status === 'pending').length}</span>
                </div>
            </div>
            <div class="transaction-timeline-modern">
                ${filtered.map(t => createModernTransactionCard(t)).join('')}
            </div>
        </div>
    `;
}

function createModernTransactionCard(t) {
    const config = getTransactionConfig(t);
    const date = new Date(t.date);
    const isToday = isSameDay(date, new Date());
    const isYesterday = isSameDay(date, new Date(Date.now() - 86400000));
    
    let dateDisplay = '';
    if (isToday) dateDisplay = 'Today';
    else if (isYesterday) dateDisplay = 'Yesterday';
    else dateDisplay = formatRelativeDate(date);
    
    return `
        <div class="transaction-modern-card ${t.status}" data-type="${t.type}" onclick="showTransactionDetail(${JSON.stringify(t).replace(/"/g, '&quot;')})">
            <div class="transaction-modern-icon" style="background: ${config.bg}; color: ${config.color};">
                <i class="fas ${config.icon}"></i>
            </div>
            <div class="transaction-modern-info">
                <div class="transaction-modern-header">
                    <h4>${config.title}</h4>
                    <div class="transaction-modern-amount ${t.coins > 0 ? 'positive' : 'negative'}">
                        ${t.coins > 0 ? '+' : ''}${t.coins.toLocaleString()} <span>Coins</span>
                    </div>
                </div>
                <div class="transaction-modern-meta">
                    <span class="meta-date">
                        <i class="fas fa-calendar-alt"></i> ${dateDisplay}
                    </span>
                    <span class="meta-time">
                        <i class="fas fa-clock"></i> ${formatTime(date)}
                    </span>
                    <span class="meta-ref">
                        <i class="fas fa-hashtag"></i> ${t.reference?.slice(-8) || 'N/A'}
                    </span>
                </div>
                <div class="transaction-modern-footer">
                    <div class="transaction-type-badge" style="background: ${config.bg}; color: ${config.color};">
                        <i class="fas ${config.icon}"></i> ${config.label}
                    </div>
                    ${createStatusBadge(t.status)}
                    ${t.paymentSlip ? `<button class="receipt-btn" onclick="event.stopPropagation(); viewReceipt('${t.paymentSlip}')"><i class="fas fa-receipt"></i> Receipt</button>` : ''}
                </div>
            </div>
            <div class="transaction-modern-arrow">
                <i class="fas fa-chevron-right"></i>
            </div>
        </div>
    `;
}
function createStatusBadge(status) {
    const badges = {
        completed: '<span class="status-badge-modern completed"><i class="fas fa-check-circle"></i> Completed</span>',
        pending: '<span class="status-badge-modern pending"><i class="fas fa-clock"></i> Pending</span>',
        failed: '<span class="status-badge-modern failed"><i class="fas fa-times-circle"></i> Failed</span>'
    };
    return badges[status] || badges.pending;
}

// Get transaction title
function getTransactionConfig(t) {
    const configs = {
        purchase: { icon: 'fa-shopping-cart', color: '#10b981', bg: '#10b98115', title: 'Coin Purchase', label: 'Purchase' },
        event_payment: { icon: 'fa-calendar-check', color: '#8b5cf6', bg: '#8b5cf615', title: 'Event Payment', label: 'Event' },
        refund: { icon: 'fa-undo-alt', color: '#f59e0b', bg: '#f59e0b15', title: 'Refund', label: 'Refund' },
        deposit: { icon: 'fa-plus-circle', color: '#10b981', bg: '#10b98115', title: 'Deposit', label: 'Deposit' },
        withdrawal: { icon: 'fa-minus-circle', color: '#ef4444', bg: '#ef444415', title: 'Withdrawal', label: 'Withdrawal' },
        platform_fee: { icon: 'fa-percent', color: '#ec4899', bg: '#ec489915', title: 'Platform Fee', label: 'Fee' }
    };
    return configs[t.type] || configs.purchase;
}

// Helper functions for status colors
function getStatusBgColor(status) {
    const colors = {
        completed: '#10b98120',
        pending: '#f59e0b20',
        failed: '#ef444420'
    };
    return colors[status] || '#667eea20';
}
function createEmptyStateHTML() {
    return `
        <div class="transaction-empty-modern">
            <div class="empty-animation">
                <div class="empty-circle">
                    <i class="fas fa-receipt"></i>
                </div>
                <div class="empty-pulse"></div>
            </div>
            <h3>No Transactions Yet</h3>
            <p>Your transaction history will appear here</p>
            <button class="btn-gradient" onclick="showAddFundsModal()">
                <i class="fas fa-plus-circle"></i> Add Funds
            </button>
        </div>
    `;
}

function getStatusColor(status) {
    const colors = {
        completed: '#10b981',
        pending: '#f59e0b',
        failed: '#ef4444'
    };
    return colors[status] || '#667eea';
}
function isSameDay(date1, date2) {
    return date1.getDate() === date2.getDate() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getFullYear() === date2.getFullYear();
}
function getStatusText(status) {
    const texts = {
        completed: '✅ Completed',
        pending: '⏳ Pending',
        failed: '❌ Failed'
    };
    return texts[status] || status;
}
function formatRelativeDate(date) {
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(date) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(dateTimeStr) {
    if (!dateTimeStr) return '';
    const date = new Date(dateTimeStr);
    return date.toLocaleString();
}

// Show add funds modal with packages only (no payment methods)
function showAddFundsModal() {
    const modal = document.getElementById('addFundsModal');
    if (!modal) {
        console.error('addFundsModal not found');
        showToast('Payment system error. Please refresh.', 'error');
        return;
    }
    
    // Reset form
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) paymentForm.reset();
    
    const bonusInfo = document.getElementById('bonusInfo');
    if (bonusInfo) bonusInfo.innerHTML = '';
    
    const selectedPackageInput = document.getElementById('selectedPackage');
    if (selectedPackageInput) selectedPackageInput.value = '';
    
    const paymentReceipt = document.getElementById('paymentReceipt');
    if (paymentReceipt) paymentReceipt.value = '';
    
    // Load packages
    loadPaymentPackages();
    
    // Set today's date
    const paymentDate = document.getElementById('paymentDate');
    if (paymentDate) paymentDate.value = new Date().toISOString().split('T')[0];
    
    // Show modal
    modal.classList.add('active');
    modal.style.display = 'flex';
    
    console.log('Add Funds Modal opened');
}
// Show transaction detail modal
function showTransactionDetail(transaction) {
    const t = transaction;
    const config = getTransactionConfig(t);
    const date = new Date(t.date);
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content transaction-detail-modal">
            <div class="detail-header" style="border-left-color: ${config.color};">
                <div class="detail-icon" style="background: ${config.bg}; color: ${config.color};">
                    <i class="fas ${config.icon}"></i>
                </div>
                <div class="detail-title">
                    <h3>${config.title}</h3>
                    <p>${config.label} Transaction</p>
                </div>
                <button class="detail-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="detail-body">
                <div class="detail-amount ${t.coins > 0 ? 'positive' : 'negative'}">
                    <span class="amount-label">Amount</span>
                    <span class="amount-value">${t.coins > 0 ? '+' : ''}${t.coins.toLocaleString()} Coins</span>
                </div>
                <div class="detail-info-grid">
                    <div class="detail-item">
                        <i class="fas fa-calendar"></i>
                        <div>
                            <label>Date & Time</label>
                            <span>${date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                            <small>${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</small>
                        </div>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-hashtag"></i>
                        <div>
                            <label>Reference ID</label>
                            <span>${t.reference || 'N/A'}</span>
                        </div>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-credit-card"></i>
                        <div>
                            <label>Payment Method</label>
                            <span>${t.method || 'Platform Transfer'}</span>
                        </div>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-chart-line"></i>
                        <div>
                            <label>Status</label>
                            <span class="status-detail ${t.status}">${t.status.toUpperCase()}</span>
                        </div>
                    </div>
                </div>
                ${t.paymentSlip ? `
                    <div class="detail-receipt">
                        <i class="fas fa-receipt"></i>
                        <div>
                            <label>Payment Receipt</label>
                            <a href="#" onclick="viewReceipt('${t.paymentSlip}'); return false;">View Receipt <i class="fas fa-external-link-alt"></i></a>
                        </div>
                    </div>
                ` : ''}
            </div>
            <div class="detail-footer">
                <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// Keep existing functions...
function viewReceipt(receiptName) {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content receipt-modal-modern">
            <div class="receipt-header">
                <i class="fas fa-receipt"></i>
                <h3>Payment Receipt</h3>
                <button class="receipt-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="receipt-body">
                <div class="receipt-icon">
                    <i class="fas fa-file-invoice-dollar"></i>
                </div>
                <p class="receipt-name">${receiptName}</p>
                <p class="receipt-status">Awaiting Verification</p>
                <div class="receipt-actions">
                    <button class="btn btn-primary" onclick="showToast('Receipt verification in progress', 'info')">
                        <i class="fas fa-check-circle"></i> Verify
                    </button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// Load payment packages with improved styling
function loadPaymentPackages() {
    const container = document.getElementById('paymentPackages');
    if (!container) return;
    
    // Make sure paymentPackages is defined
    if (!window.paymentPackages || window.paymentPackages.length === 0) {
        console.warn('paymentPackages not defined, using defaults');
        window.paymentPackages = [
            { id: 1, coins: 100, price: 1000, popular: false, bonus: 0, icon: '🪙', name: 'Starter' },
            { id: 2, coins: 200, price: 1900, popular: false, bonus: 5, icon: '🌱', name: 'Basic' },
            { id: 3, coins: 500, price: 4500, popular: true, bonus: 10, icon: '🔥', name: 'Popular' },
            { id: 4, coins: 1000, price: 8000, popular: false, bonus: 15, icon: '💎', name: 'Premium' },
            { id: 5, coins: 2000, price: 15000, popular: false, bonus: 20, icon: '👑', name: 'Ultimate' }
        ];
    }
    
    container.innerHTML = window.paymentPackages.map(pkg => {
        const totalCoins = pkg.coins + (pkg.bonus || 0);
        const packageName = pkg.name || `${pkg.coins} Coins`;
        
        return `
            <div class="package-card-modern ${pkg.popular ? 'popular' : ''}" onclick="selectPackage(${pkg.id})" data-package-id="${pkg.id}">
                ${pkg.popular ? '<div class="popular-badge-modern">🔥 Most Popular</div>' : ''}
                <div class="package-icon-modern">${pkg.icon || '🪙'}</div>
                <div class="package-content">
                    <h3 class="package-name">${packageName}</h3>
                    <div class="package-coins-modern">${pkg.coins.toLocaleString()} Coins</div>
                    <div class="package-price-modern">${pkg.price.toLocaleString()} DZD</div>
                    ${pkg.bonus > 0 ? `<div class="package-bonus-modern">🎁 +${pkg.bonus} Free</div>` : ''}
                    <div class="package-total">Total: ${totalCoins.toLocaleString()} Coins</div>
                </div>
                <button class="select-package-btn-modern">Select Package</button>
            </div>
        `;
    }).join('');
}

// Select package - improved version
function selectPackage(packageId) {
    // Convert packageId to number if it's string
    const pkgId = parseInt(packageId);
    const pkg = window.paymentPackages.find(p => p.id === pkgId);
    
    if (!pkg) {
        console.error('Package not found:', packageId);
        showToast('Package not found', 'error');
        return;
    }
    
    window.selectedPackage = pkg;
    const totalCoins = pkg.coins + (pkg.bonus || 0);
    const packageName = pkg.name || `${pkg.coins} Coins`;
    
    const selectedPackageInput = document.getElementById('selectedPackage');
    if (selectedPackageInput) {
        selectedPackageInput.value = `${packageName} - ${totalCoins} Coins (${pkg.coins} + ${pkg.bonus || 0} free) - ${pkg.price.toLocaleString()} DZD`;
    }
    
    const paymentCoins = document.getElementById('paymentCoins');
    if (paymentCoins) paymentCoins.value = totalCoins;
    
    const paymentAmount = document.getElementById('paymentAmount');
    if (paymentAmount) paymentAmount.value = pkg.price;
    
    // Show bonus info
    const bonusInfo = document.getElementById('bonusInfo');
    if (bonusInfo) {
        if (pkg.bonus > 0) {
            bonusInfo.innerHTML = `
                <div class="bonus-badge-modern">
                    <i class="fas fa-gift"></i> 
                    🎉 You get ${pkg.bonus} bonus coins! Total: ${totalCoins.toLocaleString()} Coins
                </div>
            `;
        } else {
            bonusInfo.innerHTML = '';
        }
    }
    
    // Highlight selected package
    document.querySelectorAll('.package-card-modern').forEach((card, index) => {
        const cardPackageId = parseInt(card.getAttribute('data-package-id'));
        if (cardPackageId === pkgId) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });
    
    showToast(`${packageName} selected!`, 'success');
}

// Submit payment with receipt - CONNECTED TO BACKEND
async function submitPayment(event) {
    if (event) event.preventDefault();
    
    const name = document.getElementById('paymentFullName')?.value;
    const receipt = document.getElementById('paymentReceipt')?.files[0];
    
    if (!name) {
        showToast('Please enter your full name', 'error');
        return;
    }
    
    if (!window.selectedPackage) {
        showToast('Please select a package first', 'error');
        return;
    }
    
    if (!receipt) {
        showToast('Please upload payment receipt', 'error');
        return;
    }
    
    // Validate file
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!validTypes.includes(receipt.type)) {
        showToast('Please upload an image or PDF file', 'error');
        return;
    }
    
    if (receipt.size > 5 * 1024 * 1024) {
        showToast('File size must be less than 5MB', 'error');
        return;
    }
    
    const submitBtn = event?.target?.querySelector('button[type="submit"]');
    const originalText = submitBtn?.innerHTML;
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    }
    
    showToast('Submitting payment request...', 'info');
    
    try {
        // Create FormData for file upload
        const formData = new FormData();
        formData.append('amount', window.selectedPackage.price);
        formData.append('proof', receipt);
        formData.append('full_name', name);
        formData.append('package_id', window.selectedPackage.id);
        formData.append('coins', window.selectedPackage.coins + (window.selectedPackage.bonus || 0));
        
        // Send to backend
        const response = await fetch(`${API_BASE_URL}/wallet/add_funds/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            },
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Create pending transaction locally
            const totalCoins = window.selectedPackage.coins + (window.selectedPackage.bonus || 0);
            const newTransaction = {
                id: Date.now(),
                date: new Date().toISOString().split('T')[0],
                type: 'purchase',
                coins: totalCoins,
                amount: window.selectedPackage.price.toLocaleString() + ' DZD',
                method: 'Receipt Upload',
                status: 'pending',
                reference: result.reference_id || 'TRX-' + Date.now().toString().slice(-6),
                details: `Purchase of ${totalCoins} Coins (${window.selectedPackage.coins} + ${window.selectedPackage.bonus || 0} bonus)`,
                paymentSlip: receipt.name,
                submittedAt: new Date().toISOString(),
                userName: name
            };
            
            // Add to transactions array
            if (typeof transactions !== 'undefined') {
                transactions.unshift(newTransaction);
            } else {
                window.transactions = [newTransaction];
            }
            
            // Update displays
            if (typeof loadTransactionHistory === 'function') loadTransactionHistory();
            if (typeof loadWalletOverview === 'function') loadWalletOverview();
            if (typeof loadPaymentStats === 'function') loadPaymentStats();
            
            // Add to history
            if (typeof history !== 'undefined') {
                history.unshift({
                    date: new Date().toISOString().split('T')[0],
                    action: 'Coins Purchase Submitted',
                    details: `${totalCoins} Coins - Receipt Upload`,
                    status: 'Pending'
                });
                if (typeof loadHistory === 'function') loadHistory();
            }
            
            showToast(result.message || '✅ Payment submitted! Awaiting verification.', 'success');
            
            // Close modal
            closeAddFundsModal();
            
            // Reset selected package
            window.selectedPackage = null;
            
        } else {
            throw new Error(result.error || 'Failed to submit payment');
        }
        
    } catch (error) {
        console.error('Payment submission error:', error);
        showToast(error.message || 'Failed to submit payment. Please try again.', 'error');
        
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    }
}

// Filter transactions
function filterTransactions(type) {
    const filter = document.getElementById('transactionFilter')?.value;
    if (typeof loadTransactionHistory === 'function') {
        loadTransactionHistory(filter);
    }
}

// Close add funds modal
function closeAddFundsModal() {
    const modal = document.getElementById('addFundsModal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
    }
}

// Add funds quick action
function addFunds() {
    if (typeof showSection === 'function') {
        showSection('payments');
    }
    setTimeout(() => {
        if (typeof showAddFundsModal === 'function') {
            showAddFundsModal();
        }
    }, 500);
}

// Make sure paymentPackages is globally available
window.paymentPackages = paymentPackages || [
    { id: 1, coins: 100, price: 1000, popular: false, bonus: 0, icon: '🪙', name: 'Starter' },
    { id: 2, coins: 200, price: 1900, popular: false, bonus: 5, icon: '🌱', name: 'Basic' },
    { id: 3, coins: 500, price: 4500, popular: true, bonus: 10, icon: '🔥', name: 'Popular' },
    { id: 4, coins: 1000, price: 8000, popular: false, bonus: 15, icon: '💎', name: 'Premium' },
    { id: 5, coins: 2000, price: 15000, popular: false, bonus: 20, icon: '👑', name: 'Ultimate' }
];

// Export functions
window.loadPaymentData = loadPaymentData;
window.showAddFundsModal = showAddFundsModal;
window.closeAddFundsModal = closeAddFundsModal;
window.selectPackage = selectPackage;
window.submitPayment = submitPayment;
window.filterTransactions = filterTransactions;
window.addFunds = addFunds;
window.loadPaymentPackages = loadPaymentPackages;
window.loadTransactionHistory = loadTransactionHistory;
window.showTransactionDetail = showTransactionDetail;
window.viewReceipt = viewReceipt;