// ==================== ORGANISER REQUESTS FUNCTIONS - API INTEGRATED ====================
// File: Organizer page/js/requests.js

function loadRequests(filter = 'all') {
    const container = document.getElementById('allRequests');
    if (!container) {
        console.error('Container #allRequests not found');
        return;
    }

    console.log(`Loading requests with filter: ${filter}`);
    console.log(`Total requests available: ${requests.length}`);

    let filteredRequests = requests;
    if (filter !== 'all') {
        filteredRequests = requests.filter(r => r.status === filter);
    }

    console.log(`Filtered requests count: ${filteredRequests.length}`);

    if (filteredRequests.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>No ${filter === 'all' ? '' : filter} requests found</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredRequests.map(req => createRequestCard(req)).join('');
}
function loadRecentRequests() {
    const container = document.getElementById('recentRequests');
    if (!container) return;

    const recent = requests.filter(r => r.status === 'pending' || r.status === 'invited').slice(0, 3);
    
    if (recent.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <i class="fas fa-check-circle"></i>
                <p>No pending requests</p>
            </div>
        `;
        return;
    }

    container.innerHTML = recent.map(req => createRequestCard(req, true)).join('');
}
function createRequestCard(req, isSimple = false) {
    // نفس هيكل عرض My Events
    return `
        <div class="request-card">
            <div class="request-header">
                <span><i class="fas ${req.typeIcon || 'fa-calendar-check'}"></i> ${escapeHtml(req.eventType || 'Event')}</span>
                <span class="request-status ${req.status}" style="background: ${req.statusColor || getStatusColor(req.status)}20; color: ${req.statusColor || getStatusColor(req.status)};">
                    ${getStatusText(req.status)}
                </span>
            </div>
            
            <div class="request-info">
                <h3>${escapeHtml(req.event)}</h3>
                <div class="event-meta">
                    <span><i class="fas fa-calendar"></i> ${formatDate(req.date)}</span>
                    ${req.time ? `<span><i class="fas fa-clock"></i> ${req.time}</span>` : ''}
                    <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(req.location)}</span>
                </div>
            </div>

            ${!isSimple ? `
                <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 12px; margin: 1rem 0;">
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                        <div class="user-avatar-mini" style="width: 35px; height: 35px;">${req.clientAvatar}</div>
                        <div>
                            <p style="color: white; font-weight: 600;">${escapeHtml(req.client)}</p>
                            <div style="display: flex; gap: 10px;">
                                <span style="color: #fbbf24; font-size: 0.8rem;"><i class="fas fa-star"></i> ${req.clientRating}</span>
                                <span style="color: rgba(255,255,255,0.6); font-size: 0.8rem;">${req.clientEvents} events</span>
                            </div>
                        </div>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                        <p style="color: white;"><i class="fas fa-users"></i> ${req.attendees} attendees</p>
                        <p style="color: white;"><i class="fas fa-clock"></i> ${req.hours} hours</p>
                        <p style="color: var(--success); font-weight: 600;"><i class="fas fa-coins"></i> ${req.budget} Coins</p>
                    </div>
                </div>

                <p style="color: rgba(255,255,255,0.9); margin-bottom: 1rem; font-size: 0.9rem; background: rgba(255,255,255,0.03); padding: 1rem; border-radius: 10px;">
                    <i class="fas fa-quote-right" style="color: var(--secondary); margin-right: 5px;"></i>
                    ${escapeHtml(req.requirements)}
                </p>
            ` : `
                <p style="color: var(--success); font-weight: 600; margin: 0.5rem 0;">💰 ${req.budget} Coins</p>
            `}

            <div class="request-actions">
                ${req.status === 'pending' || req.status === 'invited' ? `
                    <button class="btn btn-success" onclick="acceptRequest(${req.id})">
                        <i class="fas fa-check"></i> Accept
                    </button>
                    <button class="btn btn-danger" onclick="rejectRequest(${req.id})">
                        <i class="fas fa-times"></i> Reject
                    </button>
                    <button class="btn btn-outline" onclick="viewRequestDetails(${req.id})">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                ` : req.status === 'accepted' ? `
                    <button class="btn btn-primary" onclick="contactClient(${req.id})">
                        <i class="fas fa-comments"></i> Chat
                    </button>
                    <button class="btn btn-outline" onclick="viewRequestDetails(${req.id})">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                ` : `
                    <button class="btn btn-outline" onclick="viewRequestDetails(${req.id})">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                `}
            </div>
        </div>
    `;
}

function acceptRequest(requestId) {
    const request = requests.find(r => r.id === requestId);
    if (!request) return;
    
    const earnings = request.budget - Math.round(request.budget * 0.03);
    const fee = Math.round(request.budget * 0.03);
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 450px;">
            <div style="position: sticky; top: 0; background: transparent; padding: 0 0 15px 0; border-bottom: 1px solid var(--glass-border); display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; color: var(--success);">✅ Accept Request</h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 20px 0;">
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 20px; background: rgba(255,255,255,0.05); padding: 15px; border-radius: 12px;">
                    <div class="user-avatar-mini" style="width: 50px; height: 50px; font-size: 1.2rem;">${request.clientAvatar}</div>
                    <div>
                        <p style="color: white; font-weight: 600; margin-bottom: 5px;">${escapeHtml(request.client)}</p>
                        <p style="color: rgba(255,255,255,0.7); font-size: 0.9rem;">${escapeHtml(request.event)} • ${formatDate(request.date)}</p>
                    </div>
                </div>
                
                <div style="background: rgba(16,185,129,0.1); padding: 15px; border-radius: 12px; margin-bottom: 20px; border-left: 3px solid var(--success);">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                        <span style="color: rgba(255,255,255,0.8);">Budget:</span>
                        <span style="color: white; font-weight: 600;">${request.budget} Coins</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                        <span style="color: rgba(255,255,255,0.8);">Platform Fee (3%):</span>
                        <span style="color: #f59e0b;">-${fee} Coins</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding-top: 8px; border-top: 1px dashed rgba(255,255,255,0.2);">
                        <span style="color: white; font-weight: 600;">You will earn:</span>
                        <span style="color: var(--success); font-weight: 700; font-size: 1.2rem;">${earnings} Coins</span>
                    </div>
                </div>
                
                <p style="color: white; margin-bottom: 15px;">Are you sure you want to accept this request?</p>
                
                <div class="form-group" style="margin-bottom: 20px;">
                    <label style="color: white; display: flex; align-items: center; gap: 5px;">
                        <i class="fas fa-comment"></i> Add a note (optional)
                    </label>
                    <textarea 
                        class="form-control" 
                        id="acceptNote_${requestId}" 
                        rows="2" 
                        placeholder="Send a message to the client..."
                        style="background: rgba(255,255,255,0.05); border-radius: 12px;"
                    ></textarea>
                </div>
                
                <div style="display: flex; gap: 10px;">
                    <button class="btn btn-success" style="flex: 1;" onclick="confirmAcceptRequest(${requestId})">
                        <i class="fas fa-check"></i> Accept Request
                    </button>
                    <button class="btn btn-outline" style="flex: 1;" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Organizer page/js/requests.js

async function confirmAcceptRequest(requestId) {
    const noteInput = document.getElementById(`acceptNote_${requestId}`);
    const note = noteInput ? noteInput.value.trim() : '';
    
    const modal = document.querySelector('.modal.active');
    const confirmBtn = modal?.querySelector('.btn-success');
    
    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    }
    
    try {
        // استخدام الـ API الصحيح لـ Provider
        await apiRequest(`events/${requestId}/accept/`, 'POST', { note });
        
        // إغلاق جميع النوافذ المنبثقة
        document.querySelectorAll('.modal.active').forEach(m => m.remove());
        
        // إعادة تحميل البيانات من السيرفر
        await refreshAllData();
        
        // تحديث واجهة المستخدم
        loadRequests();
        loadRecentRequests();
        loadOrganiserEvents('all');
        updateNotificationCount();
        
        // عرض رسالة نجاح
        showToast('Request accepted successfully!', 'success');
        
    } catch (error) {
        console.error('Accept error:', error);
        
        // إعادة تفعيل الزر في حالة الفشل
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-check"></i> Accept Request';
        }
        
        // عرض رسالة الخطأ من السيرفر
        showToast(error.message || 'Failed to accept request', 'error');
    }
}

function rejectRequest(requestId) {
    const request = requests.find(r => r.id === requestId);
    if (!request) return;
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 450px;">
            <div style="position: sticky; top: 0; background: transparent; padding: 0 0 15px 0; border-bottom: 1px solid var(--glass-border); display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; color: var(--error);">❌ Reject Request</h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 20px 0;">
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 20px; background: rgba(255,255,255,0.05); padding: 15px; border-radius: 12px;">
                    <div class="user-avatar-mini" style="width: 50px; height: 50px; font-size: 1.2rem;">${request.clientAvatar}</div>
                    <div>
                        <p style="color: white; font-weight: 600; margin-bottom: 5px;">${escapeHtml(request.client)}</p>
                        <p style="color: rgba(255,255,255,0.7); font-size: 0.9rem;">${escapeHtml(request.event)} • ${formatDate(request.date)}</p>
                    </div>
                </div>
                
                <p style="color: white; margin-bottom: 15px;">Are you sure you want to reject this request?</p>
                
                <div style="background: rgba(239,68,68,0.1); padding: 15px; border-radius: 12px; margin-bottom: 20px; border-left: 3px solid var(--error);">
                    <p style="color: var(--error); margin-bottom: 10px;"><i class="fas fa-exclamation-triangle"></i> This action cannot be undone</p>
                    <p style="color: rgba(255,255,255,0.7); font-size: 0.9rem;">The client will be notified of your decision.</p>
                </div>
                
                <div class="form-group" style="margin-bottom: 20px;">
                    <label style="color: white; display: flex; align-items: center; gap: 5px;">
                        <i class="fas fa-comment"></i> Reason for rejection (optional)
                    </label>
                    <textarea 
                        class="form-control" 
                        id="rejectReason_${requestId}" 
                        rows="3" 
                        placeholder="Let the client know why you're rejecting this request..."
                        style="background: rgba(255,255,255,0.05); border-radius: 12px;"
                    ></textarea>
                </div>
                
                <div style="display: flex; gap: 10px;">
                    <button class="btn btn-danger" style="flex: 1;" onclick="confirmRejectRequest(${requestId})">
                        <i class="fas fa-times"></i> Reject Request
                    </button>
                    <button class="btn btn-outline" style="flex: 1;" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-undo"></i> Cancel
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Organizer page/js/requests.js

async function confirmRejectRequest(requestId) {
    const reasonInput = document.getElementById(`rejectReason_${requestId}`);
    const reason = reasonInput ? reasonInput.value.trim() : '';
    
    const modal = document.querySelector('.modal.active');
    const confirmBtn = modal?.querySelector('.btn-danger');
    
    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    }
    
    try {
        // استخدام الـ API الصحيح لـ Provider
        await apiRequest(`events/${requestId}/reject/`, 'POST', { reason });
        
        // إغلاق جميع النوافذ المنبثقة
        document.querySelectorAll('.modal.active').forEach(m => m.remove());
        
        // إعادة تحميل البيانات من السيرفر
        await refreshAllData();
        
        // تحديث واجهة المستخدم
        loadRequests();
        loadRecentRequests();
        updateNotificationCount();
        
        // عرض رسالة نجاح
        showToast('Request rejected', 'info');
        
    } catch (error) {
        console.error('Reject error:', error);
        
        // إعادة تفعيل الزر في حالة الفشل
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-times"></i> Reject Request';
        }
        
        // عرض رسالة الخطأ من السيرفر
        showToast(error.message || 'Failed to reject request', 'error');
    }
}

function viewRequestDetails(requestId) {
    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    const earnings = request.budget 

    const content = document.getElementById('requestDetailsContent');
    content.innerHTML = `
        <div style="margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h4 style="color: white;">${escapeHtml(request.event)}</h4>
                <span class="request-status ${request.status}" style="background: ${getStatusColor(request.status)}20; color: ${getStatusColor(request.status)};">
                    ${getStatusText(request.status)}
                </span>
            </div>
            
            <div style="display: grid; gap: 15px;">
                <div style="display: flex; align-items: center; gap: 15px; background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 12px;">
                    <div class="user-avatar-mini" style="width: 50px; height: 50px; font-size: 1.2rem;">${request.clientAvatar}</div>
                    <div>
                        <p style="color: white; font-weight: 600; margin-bottom: 5px;">${escapeHtml(request.client)}</p>
                        <div style="display: flex; gap: 15px;">
                            <span style="color: #fbbf24;"><i class="fas fa-star"></i> ${request.clientRating}</span>
                            <span style="color: rgba(255,255,255,0.7);"><i class="fas fa-calendar-check"></i> ${request.clientEvents} events</span>
                        </div>
                    </div>
                </div>

                <div style="background: rgba(255,255,255,0.03); padding: 1.5rem; border-radius: 12px;">
                    <h5 style="color: white; margin-bottom: 1rem;">Event Details</h5>
                    <div style="display: grid; gap: 10px;">
                        <p style="color: rgba(255,255,255,0.9);"><i class="fas fa-calendar" style="width: 20px;"></i> Date: ${formatDate(request.date)}</p>
                        <p style="color: rgba(255,255,255,0.9);"><i class="fas fa-map-marker-alt" style="width: 20px;"></i> Location: ${escapeHtml(request.location)}</p>
                        <p style="color: rgba(255,255,255,0.9);"><i class="fas fa-clock" style="width: 20px;"></i> Duration: ${request.hours} hours</p>
                    </div>
                </div>

                <div style="background: rgba(255,255,255,0.03); padding: 1.5rem; border-radius: 12px;">
                    <h5 style="color: white; margin-bottom: 1rem;">Requirements</h5>
                    <p style="color: rgba(255,255,255,0.9); line-height: 1.6;">${escapeHtml(request.requirements)}</p>
                </div>

                <div style="background: rgba(16, 185, 129, 0.1); padding: 1.5rem; border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.3);">
                    <h5 style="color: white; margin-bottom: 1rem;">Payment Breakdown</h5>
                    <div style="display: grid; gap: 8px;">
                        <div style="display: flex; justify-content: space-between;">
                            <span style="color: rgba(255,255,255,0.8);">Budget:</span>
                            <span style="color: white; font-weight: 600;">${request.budget} Coins</span>
                        </div>
                        <div style="display: flex; justify-content: space-between;">
                            <span style="color: rgba(255,255,255,0.8);">Platform Fee (3%):</span>
                            <span style="color: #f59e0b;">-${platformFee} Coins</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; border-top: 1px dashed rgba(255,255,255,0.2); margin-top: 8px; padding-top: 8px;">
                            <span style="color: white; font-weight: 600;">Your Earnings:</span>
                            <span style="color: var(--success); font-weight: 700; font-size: 1.2rem;">${earnings} Coins</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div style="display: flex; gap: 10px; margin-top: 20px;">
            ${request.status === 'pending' || request.status === 'invited' ? `
                <button class="btn btn-success" style="flex: 1;" onclick="acceptRequest(${request.id}); closeRequestDetailsModal();">
                    <i class="fas fa-check"></i> Accept
                </button>
                <button class="btn btn-danger" style="flex: 1;" onclick="rejectRequest(${request.id}); closeRequestDetailsModal();">
                    <i class="fas fa-times"></i> Reject
                </button>
            ` : request.status === 'accepted' ? `
                <button class="btn btn-primary" style="flex: 1;" onclick="contactClient(${request.id}); closeRequestDetailsModal();">
                    <i class="fas fa-comments"></i> Contact Client
                </button>
            ` : ''}
            <button class="btn btn-outline" onclick="closeRequestDetailsModal()">Close</button>
        </div>
    `;

    document.getElementById('requestDetailsModal').classList.add('active');
}

function closeRequestDetailsModal() {
    document.getElementById('requestDetailsModal').classList.remove('active');
}

function contactClient(requestId) {
    const request = requests.find(r => r.id === requestId);
    if (!request) return;
    
    showToast(`Opening chat with ${request.client}...`, 'info');
    showSection('chat');
}

function filterRequests(filter) {
    loadRequests(filter);
}