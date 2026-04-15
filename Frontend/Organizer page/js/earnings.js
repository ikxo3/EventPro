// ==================== ORGANISER EARNINGS FUNCTIONS - API INTEGRATED ====================
// File: Organizer page/js/earnings.js

function loadEarnings() {
    document.getElementById('availableBalance').textContent = organiserWallet.balance.toLocaleString();
    document.getElementById('totalEarned').textContent = organiserWallet.totalEarned.toLocaleString();
    document.getElementById('pendingEarnings').textContent = organiserWallet.pendingEarnings.toLocaleString();
    document.getElementById('withdrawn').textContent = organiserWallet.withdrawn.toLocaleString();
    document.getElementById('walletBalance').textContent = organiserWallet.balance.toLocaleString();
    
    showOrganiserPricing();
}

function loadOrganiserTransactions(filter = 'all') {
    const container = document.getElementById('organiserTransactions');
    if (!container) return;

    let filtered = organiserTransactions;
    if (filter !== 'all') {
        filtered = organiserTransactions.filter(t => t.type === filter);
    }
 
    if (filtered.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: rgba(255,255,255,0.6);">
                <i class="fas fa-exchange-alt" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                <p>No transactions found</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(t => createTransactionCard(t)).join('');
}

function createTransactionCard(t) {
    const isPositive = t.amount > 0;
    
    return `
        <div class="transaction-item" style="background: rgba(255,255,255,0.05); border-radius: 12px; padding: 1rem; margin-bottom: 0.5rem; border: 1px solid var(--glass-border);">
            <div style="display: flex; gap: 15px;">
                <div style="width: 40px; height: 40px; background: ${isPositive ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                    <i class="fas ${isPositive ? 'fa-arrow-down' : 'fa-arrow-up'}" style="color: ${isPositive ? '#10b981' : '#f59e0b'};"></i>
                </div>
                
                <div style="flex: 1;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                        <h4 style="color: white; margin: 0; font-size: 1rem;">${t.event || t.typeDisplay}</h4>
                        <span style="color: ${isPositive ? '#10b981' : '#f59e0b'}; font-weight: bold; font-size: 1.1rem;">
                            ${isPositive ? '+' : ''}${t.amount} Coins
                        </span>
                    </div>
                    
                    <div style="display: flex; gap: 15px; margin-bottom: 8px;">
                        <span style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">
                            <i class="far fa-calendar"></i> ${formatDate(t.date)}
                        </span>
                        <span style="color: rgba(255,255,255,0.3);">|</span>
                        <span style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">
                            <i class="fas fa-hashtag"></i> ${t.reference}
                        </span>
                    </div>
                    
                    <div style="display: flex; gap: 10px; align-items: center;">
                        <span style="background: ${t.status === 'completed' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}; color: ${t.status === 'completed' ? '#10b981' : '#f59e0b'}; padding: 0.2rem 0.8rem; border-radius: 20px; font-size: 0.75rem;">
                            ${t.status === 'completed' ? '✓ Completed' : '⏳ Pending'}
                        </span>
                        <span style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">
                            <i class="fas fa-credit-card"></i> ${t.method}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function showWithdrawModal() {
    const modal = document.getElementById('withdrawModal');
    document.getElementById('withdrawAmount').max = organiserWallet.balance;
    document.getElementById('withdrawAmount').placeholder = `Max: ${organiserWallet.balance}`;
    modal.classList.add('active');
}

function closeWithdrawModal() {
    document.getElementById('withdrawModal').classList.remove('active');
    document.getElementById('withdrawForm')?.reset();
}

async function processWithdraw(event) {
    event.preventDefault();
    
    const amount = parseInt(document.getElementById('withdrawAmount').value);
    const method = document.getElementById('withdrawMethod').value;
    const details = document.getElementById('withdrawDetails').value;
    
    if (!amount || amount < 100) {
        showToast('Minimum withdrawal is 100 Coins', 'error');
        return;
    }
    
    if (amount > organiserWallet.balance) {
        showToast('Insufficient balance', 'error');
        return;
    }
    
    if (!method) {
        showToast('Please select a payment method', 'error');
        return;
    }
    
    if (!details) {
        showToast('Please enter your account details', 'error');
        return;
    }
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    
    try {
        await withdrawEarningsAPI(amount, method, details);
        
        loadEarnings();
        loadOrganiserTransactions();
        closeWithdrawModal();
        updateNotificationCount();
        
    } catch (error) {
        console.error('Withdrawal error:', error);
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

function filterTransactions(type) {
    const filter = document.getElementById('transactionFilter')?.value || 'all';
    loadOrganiserTransactions(filter);
}

function showOrganiserPricing() {
    const pricingContainer = document.getElementById('organiserPricing');
    if (!pricingContainer) return;
    
    const hourlyRate = currentOrganiser?.hourlyRate || 50;
    
    pricingContainer.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr; gap: 20px; margin-bottom: 30px;">
            <div style="background: rgba(16,185,129,0.1); padding: 1.5rem; border-radius: 15px; border: 1px solid rgba(16,185,129,0.3);">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                    <i class="fas fa-clock" style="color: var(--success); font-size: 1.5rem;"></i>
                    <h4 style="color: white; margin: 0;">Hourly Rate</h4>
                </div>
                <p style="color: rgba(255,255,255,0.8); margin-bottom: 5px;">Your current rate per hour</p>
                <h2 style="color: var(--success); font-size: 2rem;">${hourlyRate} <span style="font-size: 1rem;">Coins/hour</span></h2>
                <button class="btn btn-outline btn-sm" style="margin-top: 10px;" onclick="showSection('settings')">
                    <i class="fas fa-edit"></i> Edit Rate
                </button>
            </div>
        </div>
    `;
}