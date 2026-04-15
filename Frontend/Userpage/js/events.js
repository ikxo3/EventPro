// ==================== EVENTS.JS - CONNECTED TO BACKEND ====================

let organiserRequirements = [];
let autoAssignedOrganisers = [];

// Event categories data
const eventCategories = {
    'social': {
        name: '🎉 Social Events',
        icon: 'fa-glass-cheers',
        types: [
            { value: 'Wedding', label: '💒 Wedding', icon: 'fa-ring' },
            { value: 'Birthday', label: '🎂 Birthday Party', icon: 'fa-birthday-cake' },
            { value: 'Graduation', label: '🎓 Graduation Ceremony', icon: 'fa-graduation-cap' },
            { value: 'Engagement', label: '💍 Engagement Party', icon: 'fa-heart' },
            { value: 'Baby Shower', label: '👶 Baby Shower', icon: 'fa-baby' }
        ]
    },
    'business': {
        name: '💼 Business Events',
        icon: 'fa-briefcase',
        types: [
            { value: 'Conference', label: '🎯 Conference', icon: 'fa-users' },
            { value: 'Seminar', label: '📚 Seminar', icon: 'fa-chalkboard-teacher' },
            { value: 'Workshop', label: '🔧 Workshop', icon: 'fa-tools' },
            { value: 'Corporate Event', label: '🏢 Corporate Event', icon: 'fa-building' },
            { value: 'Networking', label: '🤝 Networking Event', icon: 'fa-handshake' },
            { value: 'Product Launch', label: '🚀 Product Launch', icon: 'fa-rocket' }
        ]
    },
    'entertainment': {
        name: '🎪 Entertainment',
        icon: 'fa-music',
        types: [
            { value: 'Concert', label: '🎵 Concert', icon: 'fa-music' },
            { value: 'Party', label: '🎊 Party', icon: 'fa-glass-cheers' },
            { value: 'Festival', label: '🎪 Festival', icon: 'fa-tent' },
            { value: 'Gala Dinner', label: '🍽️ Gala Dinner', icon: 'fa-utensils' },
            { value: 'Award Ceremony', label: '🏆 Award Ceremony', icon: 'fa-trophy' }
        ]
    },
    'sports': {
        name: '⚽ Sports',
        icon: 'fa-futbol',
        types: [
            { value: 'Sports Tournament', label: '⚽ Tournament', icon: 'fa-trophy' },
            { value: 'Fitness Class', label: '💪 Fitness Class', icon: 'fa-dumbbell' },
            { value: 'Marathon', label: '🏃 Marathon', icon: 'fa-running' }
        ]
    },
    'education': {
        name: '📚 Education',
        icon: 'fa-book',
        types: [
            { value: 'Training', label: '📝 Training Session', icon: 'fa-chalkboard' },
            { value: 'Course', label: '📖 Course', icon: 'fa-book-open' },
            { value: 'Lecture', label: '🎤 Lecture', icon: 'fa-microphone-alt' }
        ]
    }
};

// Initialize custom select for event type
function initEventTypeSelect() {
    const container = document.getElementById('eventTypeContainer');
    if (!container) return;
    
    let optionsHtml = '';
    
    for (const [categoryKey, category] of Object.entries(eventCategories)) {
        optionsHtml += `<div class="option-group-label">${category.name}</div>`;
        
        category.types.forEach(type => {
            optionsHtml += `
                <div class="custom-option" data-value="${type.value}">
                    <i class="fas ${type.icon}"></i>
                    <span class="option-text">${type.label}</span>
                </div>
            `;
        });
    }
    
    container.innerHTML = `
        <div class="custom-select-wrapper">
            <div class="custom-select">
                <div class="custom-select-trigger" onclick="toggleEventTypeDropdown()">
                    <span>
                        <i class="fas fa-calendar-alt"></i>
                        <span id="selectedEventType">Select event type</span>
                    </span>
                    <i class="fas fa-chevron-down"></i>
                </div>
                <div class="custom-options" id="eventTypeOptions" style="display: none;">
                    ${optionsHtml}
                </div>
            </div>
        </div>
    `;
    
    setTimeout(() => {
        document.querySelectorAll('#eventTypeOptions .custom-option').forEach(option => {
            option.addEventListener('click', function() {
                const value = this.dataset.value;
                const label = this.querySelector('.option-text').textContent;
                selectEventType(value, label);
            });
        });
    }, 100);
}

function toggleEventTypeDropdown() {
    const options = document.getElementById('eventTypeOptions');
    const trigger = document.querySelector('.custom-select-trigger');
    
    if (options) {
        if (options.style.display === 'none') {
            options.style.display = 'block';
            trigger.classList.add('open');
        } else {
            options.style.display = 'none';
            trigger.classList.remove('open');
        }
    }
}
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
function selectEventType(value, label) {
    const selectedSpan = document.getElementById('selectedEventType');
    const hiddenInput = document.getElementById('eventType');
    
    if (selectedSpan) {
        selectedSpan.innerHTML = `<i class="fas fa-check-circle" style="color: #10b981;"></i> ${label}`;
    }
    
    if (hiddenInput) {
        hiddenInput.value = value;
    }
    
    document.getElementById('eventTypeOptions').style.display = 'none';
    document.querySelector('.custom-select-trigger').classList.remove('open');
    showToast(`Selected: ${label}`, 'success');
}

document.addEventListener('click', function(event) {
    const container = document.querySelector('.custom-select-wrapper');
    const options = document.getElementById('eventTypeOptions');
    const trigger = document.querySelector('.custom-select-trigger');
    
    if (container && options && !container.contains(event.target) && options.style.display === 'block') {
        options.style.display = 'none';
        if (trigger) trigger.classList.remove('open');
    }
});

// Load recent events
async function loadRecentEvents() {
    const container = document.getElementById('recentEvents');
    if (!container) return;
    
    try {
        const recent = events.slice(0, 3);
        if (recent.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-alt"></i><p>No events yet. Create your first event!</p></div>';
            return;
        }
        container.innerHTML = recent.map(event => createEventCard(event)).join('');
    } catch (error) {
        console.error('Error loading recent events:', error);
        container.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>Failed to load events</p></div>';
    }
}

async function loadAllEvents(filter = 'all') {
    const container = document.getElementById('allEvents');
    if (!container) return;
    
    try {
        let filteredEvents = events;
        if (filter !== 'all') {
            filteredEvents = events.filter(e => e.status === filter);
        }
        
        if (filteredEvents.length === 0) {
            container.innerHTML = `<div class="empty-state"><i class="fas fa-calendar-alt"></i><p>No ${filter === 'all' ? '' : filter} events found</p></div>`;
            return;
        }
        
        container.innerHTML = filteredEvents.map(event => createEventCard(event)).join('');
    } catch (error) {
        console.error('Error loading events:', error);
        container.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-circle"></i><p>Failed to load events</p></div>';
    }
}


function createEventCard(event) {
    // Get organiser details from event.organiserDetails (البيانات الكاملة)
    const organiserDetails = event.organiserDetails || [];
    const totalOrganisers = organiserDetails.length;
    
    // Calculate counts from actual data
    const accepted = organiserDetails.filter(o => o.status === 'accepted').length;
    const pending = organiserDetails.filter(o => o.status === 'invited' || o.status === 'pending').length;
    const rejected = organiserDetails.filter(o => o.status === 'declined').length;
    
    // Calculate costs
    const organisersTotal = event.organisersCost || 0;
    const platformFee = event.platformFee || 0;
    const totalCost = event.totalCost || (organisersTotal + platformFee);
    
    const statusColors = {
        draft: '#f59e0b',
        pending: '#f59e0b',
        approved: '#10b981',
        active: '#10b981',
        in_progress: '#667eea',
        completed: '#10b981',
        finished: '#667cea',
        cancelled: '#ef4444'
    };
    
    // Determine status display text
    let statusText = event.status;
    let statusIcon = '';
    if (event.status === 'draft') statusText = '📝 Draft';
    else if (event.status === 'pending') statusText = '⏳ Pending';
    else if (event.status === 'approved') statusText = '✅ Approved';
    else if (event.status === 'active') statusText = '🎉 Active';
    else if (event.status === 'in_progress') statusText = '🔄 In Progress';
    else if (event.status === 'completed') statusText = '✓ Completed';
    else if (event.status === 'cancelled') statusText = '❌ Cancelled';
    
    return `
        <div class="event-card" data-event-id="${event.id}">
            <div class="event-header">
                <span><i class="fas ${getEventTypeIcon(event.type)}"></i> ${event.type}</span>
                <span class="event-status" style="background: ${statusColors[event.status] || '#667eea'}20; color: ${statusColors[event.status] || '#667eea'};">
                    ${statusText}
                </span>
            </div>
            <div class="event-body">
                <h3>${escapeHtml(event.title)}</h3>
                <div class="event-meta">
                    <span><i class="fas fa-calendar"></i> ${new Date(event.date).toLocaleDateString()}</span>
                    <span><i class="fas fa-clock"></i> ${new Date(event.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(event.location)}</span>
                </div>
                
                <!-- Organisers List with Status -->
                ${organiserDetails.length > 0 ? `
                    <div style="margin: 1rem 0; padding: 0.8rem; background: rgba(255,255,255,0.08); border-radius: 12px;">
                        <h4 style="margin-bottom: 0.8rem; font-size: 0.9rem;">
                            <i class="fas fa-users"></i> Organisers (${totalOrganisers})
                        </h4>
                        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                            ${organiserDetails.map(org => {
                                const statusConfig = {
                                    'accepted': { icon: '✅', color: '#10b981', text: 'Accepted', bg: 'rgba(16,185,129,0.1)' },
                                    'invited': { icon: '⏳', color: '#f59e0b', text: 'Pending', bg: 'rgba(245,158,11,0.1)' },
                                    'pending': { icon: '⏳', color: '#f59e0b', text: 'Pending', bg: 'rgba(245,158,11,0.1)' },
                                    'declined': { icon: '❌', color: '#ef4444', text: 'Rejected', bg: 'rgba(239,68,68,0.1)' }
                                };
                                const config = statusConfig[org.status] || statusConfig.invited;
                                return `
                                    <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.5rem; background: ${config.bg}; border-radius: 8px;">
                                        <div style="display: flex; align-items: center; gap: 10px;">
                                            <div class="organiser-mini-avatar" style="width: 32px; height: 32px; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 0.9rem; font-weight: 600;">
                                                ${org.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <span style="color: white; font-weight: 500;">${escapeHtml(org.name)}</span>
                                                <span style="color: rgba(255,255,255,0.6); font-size: 0.75rem; margin-left: 5px;">${escapeHtml(org.specialty)}</span>
                                            </div>
                                        </div>
                                        <span style="color: ${config.color}; font-size: 0.8rem;">
                                            ${config.icon} ${config.text}
                                        </span>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : `
                    <div style="margin: 1rem 0; padding: 0.8rem; background: rgba(255,255,255,0.05); border-radius: 12px; text-align: center;">
                        <p style="color: rgba(255,255,255,0.6);">No organisers assigned yet</p>
                    </div>
                `}
                

                
                <!-- Payment Details -->
                <div style="margin: 1rem 0; padding: 0.8rem; background: rgba(16,185,129,0.1); border-radius: 12px; border: 1px solid rgba(16,185,129,0.2);">
                    <h4 style="margin-bottom: 0.8rem; font-size: 0.9rem;"><i class="fas fa-coins"></i> Payment Details</h4>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.3rem;">
                        <span>Organisers Total:</span>
                        <span>${organisersTotal.toLocaleString()} Coins</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.3rem;">
                        <span>Platform Fee (3%):</span>
                        <span>${platformFee.toLocaleString()} Coins</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-weight: bold; margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid rgba(16,185,129,0.3);">
                        <span>Total Cost:</span>
                        <span style="color: #10b981;">${totalCost.toLocaleString()} Coins</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-top: 0.5rem;">
                        <span>Your Balance:</span>
                        <span style="color: ${walletBalance >= totalCost ? '#10b981' : '#ef4444'}; font-weight: bold;">
                            ${walletBalance.toLocaleString()} Coins
                        </span>
                    </div>
                </div>
                
                <div class="event-stats">
                    <span onclick="viewAttendees(${event.id}, '${event.title.replace(/'/g, "\\'")}')">
                        <i class="fas fa-users"></i> ${event.registered || 0} Registered
                    </span>
                    <span onclick="viewEventOrganisers(${event.id})">
                        <i class="fas fa-user-tie"></i> ${totalOrganisers} Organisers
                    </span>
                </div>
                
                <div class="event-actions">
                    ${event.status === 'pending' && totalOrganisers > 0 ? `
                        <button class="btn btn-warning" onclick="checkInvitationStatus(${event.id})" style="width: 100%; margin-bottom: 0.5rem;">
                            <i class="fas fa-sync-alt"></i> Check Invitations
                        </button>
                    ` : ''}
                    
                    ${event.status === 'pending' && accepted === totalOrganisers && totalOrganisers > 0 && !event.is_paid ? `
                        <button class="btn btn-success" onclick="confirmAndPayEvent(${event.id})" style="width: 100%; margin-bottom: 0.5rem;">
                            <i class="fas fa-play-circle"></i> Activate Event (${totalCost} Coins)
                        </button>
                    ` : ''}
                    
                    <button class="btn btn-primary" onclick="generateEventQR(${event.id})">
                        <i class="fas fa-qrcode"></i> QR
                    </button>
                    <button class="btn btn-outline" onclick="viewEventDetails(${event.id})">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                    <button class="btn btn-info" onclick="openEventStatusModal(${event.id}); event.stopPropagation();">
                        <i class="fas fa-clipboard-list"></i> Status
                    </button>
                    ${totalOrganisers > 0 ? `
                        <button class="btn btn-outline" onclick="openEventChat(${event.id})">
                            <i class="fas fa-comments"></i> Chat
                        </button>
                    ` : ''}
                    
                    ${event.status === 'completed' || event.status === 'finished' ? `
                        <button class="btn btn-outline" onclick="viewEventSummary(${event.id})">
                            <i class="fas fa-chart-bar"></i> Summary
                        </button>
                    ` : ''}
                    
                    ${event.status === 'pending' && accepted < totalOrganisers ? `
                        <button class="btn btn-danger" onclick="cancelEvent(${event.id})" style="margin-top: 0.5rem;">
                            <i class="fas fa-times-circle"></i> Cancel Event
                        </button>
                    ` : ''}
                    ${event.status === 'approved' ? `
                        <button class="btn btn-warning" onclick="updateEventStatus(${event.id}, 'in_progress')" style="margin-top: 0.5rem;">
                            <i class="fas fa-play-circle"></i> Start Event
                        </button>
                    ` : ''}

                    ${event.status === 'in_progress' ? `
                        <button class="btn btn-success" onclick="updateEventStatus(${event.id}, 'completed')" style="margin-top: 0.5rem;">
                            <i class="fas fa-check-circle"></i> Mark Completed
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

// Helper function for escaping HTML

async function confirmAndPayEvent(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    // Get total cost from event data
    const totalCost = event.totalCost || 0;
    
    // Check if all organisers have accepted
    const organiserDetails = event.organiserDetails || [];
    const accepted = organiserDetails.filter(o => o.status === 'accepted').length;
    const total = organiserDetails.length;
    
    if (accepted !== total) {
        showToast(`Waiting for ${total - accepted} organiser(s) to accept before activation`, 'warning');
        return;
    }
    
    if (walletBalance < totalCost) {
        showToast(`Insufficient balance! You need ${totalCost} Coins but have ${walletBalance} Coins.`, 'error');
        setTimeout(() => {
            if (typeof showAddFundsModal === 'function') {
                showAddFundsModal();
            }
        }, 2000);
        return;
    }
    
    if (!confirm(`Activate event "${event.title}"? This will deduct ${totalCost} Coins from your wallet and pay the organisers.`)) {
        return;
    }
    
    try {
        // Call activate endpoint (not pay endpoint)
        const response = await apiRequest(`events/${eventId}/activate/`, 'POST', {}, true);
        
        if (response.message) {
            // Update wallet balance
            walletBalance = response.payment.new_balance;
            updateWalletDisplay();
            
            // Update event status
            event.status = 'approved';
            event.is_paid = true;
            
            // Update organiser payment status
            if (response.payment.organisers_paid) {
                response.payment.organisers_paid.forEach(paid => {
                    const organiser = event.organiserDetails.find(o => o.name === paid.name);
                    if (organiser) {
                        organiser.is_paid = true;
                    }
                });
            }
            
            // Refresh UI
            await fetchEvents();
            await loadAllEvents();
            await loadRecentEvents();
            await fetchWalletInfo();
            await loadTransactionHistory();
            
            // Close modal if open
            const statusModal = document.getElementById('eventStatusModal');
            if (statusModal) {
                statusModal.classList.remove('active');
                statusModal.style.display = 'none';
            }
            
            showToast(`✅ Event "${event.title}" is now active! ${totalCost} Coins deducted and paid to organisers.`, 'success');
            
            // Switch to myEvents section
            showSection('myEvents');
        } else {
            throw new Error(response.message || 'Activation failed');
        }
    } catch (error) {
        console.error('Activation error:', error);
        showToast(error.message || 'Failed to activate event. Please try again.', 'error');
    }
}

// إضافة دالة cancelEvent
async function cancelEvent(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    if (!confirm(`Are you sure you want to cancel "${event.title}"? This will delete the event and refund any payments.`)) {
        return;
    }
    
    try {
        // First, check if payment was already made
        if (event.is_paid || event.status === 'approved') {
            const response = await apiRequest(`events/${eventId}/update-status/`, 'PATCH', { status: 'cancelled' }, true);
            
            if (response.message) {
                // Refresh wallet balance
                await fetchWalletInfo();
                await fetchEvents();
                await loadAllEvents();
                await loadRecentEvents();
                
                showToast(`Event cancelled. Refund of ${event.totalCost} Coins has been processed.`, 'success');
            }
        } else {
            // If not paid, just delete the event
            await apiRequest(`events/${eventId}/`, 'DELETE', null, true);
            await fetchEvents();
            await loadAllEvents();
            await loadRecentEvents();
            
            showToast(`Event "${event.title}" has been cancelled.`, 'info');
        }
        
        // Close modal if open
        const statusModal = document.getElementById('eventStatusModal');
        if (statusModal) {
            statusModal.classList.remove('active');
            statusModal.style.display =none ;
        }
        
        // Switch to myEvents section
        showSection('myEvents');
        
    } catch (error) {
        console.error('Cancel event error:', error);
        showToast(error.message || 'Failed to cancel event', 'error');
    }
}
async function createNewEvent(event) {
    event.preventDefault();
    
    const title = document.getElementById('eventTitle').value;
    const type = document.getElementById('eventType').value;
    const date = document.getElementById('eventDate').value;
    const location = document.getElementById('eventLocation').value;
    const description = document.getElementById('eventDescription').value;
    const autoAssign = document.getElementById('autoAssignOrganisers').checked;
    
    const validRequirements = organiserRequirements.filter(req => req.type && req.type.trim() !== '');
    if (validRequirements.length === 0) {
        showToast('Please add at least one organiser requirement', 'error');
        return;
    }
    
    // First, calculate estimated cost
    let estimatedCost = 0;
    for (const req of validRequirements) {
        const providersWithService = organisers.filter(o => o.specialty === req.type);
        if (providersWithService.length > 0) {
            const avgRate = providersWithService.reduce((sum, p) => sum + p.hourlyRate, 0) / providersWithService.length;
            estimatedCost += avgRate * req.hours;
        } else {
            estimatedCost += 40 * req.hours;
        }
    }
    
    const platformFee = Math.round(estimatedCost * 0.03);
    const totalEstimatedCost = estimatedCost + platformFee;
    
    if (walletBalance < totalEstimatedCost) {
        showToast(`Insufficient balance! You need ${totalEstimatedCost} Coins but have ${walletBalance} Coins. Please add funds first.`, 'error');
        setTimeout(() => {
            if (typeof showAddFundsModal === 'function') {
                showAddFundsModal();
            }
        }, 2000);
        return;
    }
    
    // Get service IDs for requirements
    const requirementsData = [];
    for (const req of validRequirements) {
        const serviceId = await getServiceIdByNameAsync(req.type);
        if (serviceId) {
            requirementsData.push({
                service_id: serviceId,
                hours_needed: req.hours,
                quantity: 1
            });
        }
    }
    
    if (requirementsData.length === 0) {
        showToast('Please select valid roles for requirements', 'error');
        return;
    }
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating event...';
    
    try {
        if (autoAssign) {
            // AUTO MODE: Get suggestions first
            const response = await apiRequest('events/create-with-suggestions/', 'POST', {
                title: title,
                description: description,
                category: type,
                location: location,
                start_date: date,
                end_date: new Date(new Date(date).getTime() + 3 * 60 * 60 * 1000).toISOString(),
                requirements: requirementsData
            }, true);
            
            if (response.suggestions && response.suggestions.suggestions) {
                // تصفية الاقتراحات بحيث يبقى واحد لكل دور
                const uniqueSuggestions = [];
                const usedServices = new Set();
                
                for (const suggestion of response.suggestions.suggestions) {
                    if (!usedServices.has(suggestion.service)) {
                        usedServices.add(suggestion.service);
                        uniqueSuggestions.push(suggestion);
                    }
                }
                
                response.suggestions.suggestions = uniqueSuggestions;
                response.suggestions.summary.matched_requirements = uniqueSuggestions.length;
                
                let newTotalCost = 0;
                for (const s of uniqueSuggestions) {
                    newTotalCost += s.total_cost || 0;
                }
                response.suggestions.summary.total_cost = newTotalCost;
                response.suggestions.summary.platform_fee = Math.round(newTotalCost * 0.03);
                response.suggestions.summary.grand_total = newTotalCost + Math.round(newTotalCost * 0.03);
                
                localStorage.setItem('pendingEventSuggestions', JSON.stringify({
                    title, type, date, location, description,
                    requirements: validRequirements,
                    requirementsData,
                    suggestions: response.suggestions,
                    estimatedCost: totalEstimatedCost
                }));
                
                showAutoAssignSuggestions(null, response.suggestions, {
                    title, type, date, location, description,
                    requirements: validRequirements,
                    requirementsData,
                    estimatedCost: totalEstimatedCost
                });
            } else {
                showToast('Failed to generate suggestions', 'error');
            }
        } else {
            // ==================== MANUAL MODE ====================
            console.log('Manual mode: selectedOrganisers =', selectedOrganisers);
            
            // التحقق من اختيار منظم واحد لكل دور
            const selectedByRole = {};
            validRequirements.forEach(req => {
                selectedByRole[req.type] = false;
            });
            
            let hasError = false;
            
            for (const orgId of selectedOrganisers) {
                const organiser = organisers.find(o => o.id === orgId);
                if (organiser) {
                    if (selectedByRole[organiser.specialty]) {
                        showToast(`You can only select one ${organiser.specialty}`, 'error');
                        hasError = true;
                        break;
                    } else {
                        selectedByRole[organiser.specialty] = true;
                    }
                }
            }
            
            if (hasError) return;
            
            // التحقق من أن جميع الأدوار تم اختيارها
            const missingRoles = validRequirements.filter(req => !selectedByRole[req.type]);
            if (missingRoles.length > 0) {
                showToast(`Please select organisers for: ${missingRoles.map(r => r.type).join(', ')}`, 'error');
                return;
            }
            
            // حساب التكلفة الفعلية
            let actualCost = 0;
            const selectedOrganisersDetails = [];
            
            for (const orgId of selectedOrganisers) {
                const organiser = organisers.find(o => o.id === orgId);
                const requirement = validRequirements.find(r => r.type === organiser?.specialty);
                if (organiser && requirement) {
                    const cost = organiser.hourlyRate * requirement.hours;
                    actualCost += cost;
                    selectedOrganisersDetails.push({
                        provider_id: organiser.id,
                        service: organiser.specialty,
                        hours: requirement.hours,
                        hourly_rate: organiser.hourlyRate,
                        total_cost: cost
                    });
                }
            }
            
            const actualPlatformFee = Math.round(actualCost * 0.03);
            const actualTotalCost = actualCost + actualPlatformFee;
            
            console.log('Manual mode cost:', actualCost, 'platform fee:', actualPlatformFee, 'total:', actualTotalCost);
            
            // التحقق من الرصيد
            if (walletBalance < actualTotalCost) {
                showToast(`Insufficient balance! You need ${actualTotalCost} Coins but have ${walletBalance} Coins.`, 'error');
                return;
            }
            
            // ========== التعديل المهم هنا ==========
            // تحضير الـ selected_suggestions للـ API باستخدام index + 1 كـ requirement_id
            const selectedSuggestionsForApi = selectedOrganisersDetails.map((org, index) => ({
                requirement_id: index + 1,  // 1, 2, 3... وليس timestamp
                provider_id: org.provider_id,
                total_cost: org.total_cost,
                hourly_rate: org.hourly_rate,
                hours_needed: org.hours
            }));
            
            console.log('Sending to API:', {
                title, description, type, location, date,
                requirements: requirementsData,
                selected_suggestions: selectedSuggestionsForApi
            });
            
            // إنشاء الفعالية باستخدام endpoint confirm-suggestions
            const response = await apiRequest('events/confirm-suggestions/', 'POST', {
                title: title,
                description: description,
                category: type,
                location: location,
                start_date: date,
                end_date: new Date(new Date(date).getTime() + 2 * 60 * 60 * 1000).toISOString(),
                requirements: requirementsData,
                selected_suggestions: selectedSuggestionsForApi
            }, true);
            
            console.log('API Response:', response);
            
            if (response.event_id) {
                showToast('Event created successfully! Invitations sent.', 'success');
                
                await fetchEvents();
                await loadAllEvents();
                await loadRecentEvents();
                
                // Reset form
                document.getElementById('eventForm').reset();
                organiserRequirements = [];
                selectedOrganisers = [];
                document.getElementById('organiserRequirements').innerHTML = '';
                document.getElementById('availableOrganisers').innerHTML = '';
                
                showSection('myEvents');
            } else {
                throw new Error(response.message || 'Failed to create event');
            }
        }
    } catch (error) {
        console.error('Error creating event:', error);
        showToast(error.message || 'Failed to create event', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}


async function getServiceIdByNameAsync(serviceName) {
    const serviceMap = {
        'Event Host / MC': 2,
        'Event Host (Arabic)': 2,
        'Photographer': 1,
        'Video Editor': 1,
        'Event Decorator': 4,
        'Sound & Lighting Technician': 8,
        'Makeup Artist': 7,
        'Caterer': 3,
        'Restaurant': 3,
        'Café / Coffee Shop': 3,
        'Print Shop / Printing Services': 11,
        'Event Organizer': 12,
        'Translator / Interpreter': 13,
        'Event Equipment Rental': 14
    };
    
    if (serviceMap[serviceName]) {
        return serviceMap[serviceName];
    }
    
    // Try to fetch from API if not in map
    try {
        const services = await fetchServices();
        const service = services.find(s => s.name === serviceName);
        return service?.id || null;
    } catch (error) {
        console.error('Error fetching service ID:', error);
        return null;
    }
}



function showAutoAssignSuggestions(notificationId, suggestions, eventData) {
    console.log('Showing auto-assign suggestions:', suggestions);
    
    // Make sure each suggestion has correct requirement_id
    const processedSuggestions = suggestions.suggestions.map((s, idx) => ({
        ...s,
        requirement_id: idx + 1,  // التأكد من أن الـ requirement_id يبدأ من 1
        provider_id: s.provider_id
    }));
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <div style="position: sticky; top: 0; background: #034091; padding: 0 0 20px 0; border-bottom: 1px solid rgba(255,255,255,0.2); display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; color: white;">🤖 Smart Organiser Suggestions</h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 20px 0;">
                <div style="margin-bottom: 20px; background: rgba(16, 185, 129, 0.1); border-radius: 15px; padding: 1.5rem;">
                    <p style="color: white; margin-bottom: 10px;">Based on your requirements, we found the best matching organisers:</p>
                    
                    ${processedSuggestions.map((s, idx) => `
                        <div class="suggestion-item" data-requirement-id="${idx + 1}" data-provider-id="${s.provider_id}" style="display: flex; align-items: center; gap: 15px; margin-bottom: 15px; padding: 10px; background: rgba(255,255,255,0.05); border-radius: 12px;">
                            <div class="organiser-avatar" style="width: 50px; height: 50px; font-size: 1.5rem; margin: 0; background: linear-gradient(135deg, #667eea, #764ba2); display: flex; align-items: center; justify-content: center; border-radius: 50%; color: white;">
                                ${s.provider?.full_name?.charAt(0) || s.provider_name?.charAt(0) || 'P'}
                            </div>
                            <div style="flex: 1;">
                                <h4 style="color: white; margin-bottom: 5px;">${s.provider?.full_name || s.provider_name}</h4>
                                <p style="color: rgba(255,255,255,0.7); font-size: 0.9rem;">${s.service} • ⭐ ${s.match_score || s.provider?.rating || 4.5}</p>
                                <p style="color: #10b981; font-size: 0.8rem;">${s.hours_needed} hours @ ${s.hourly_rate} Coins/hr</p>
                            </div>
                            <span style="color: #10b981; font-weight: bold;">${s.total_cost} Coins</span>
                            <input type="checkbox" class="suggestion-checkbox" data-requirement-id="${idx + 1}" data-provider-id="${s.provider_id}" checked style="width: 20px; height: 20px;">
                        </div>
                    `).join('')}
                </div>
                
                <div style="background: rgba(255,255,255,0.1); border-radius: 15px; padding: 1.5rem; margin-bottom: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px; color: white;">
                        <span>Organisers Total:</span>
                        <span>${suggestions.summary.total_cost} Coins</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px; color: white;">
                        <span>Platform Fee (3%):</span>
                        <span>${suggestions.summary.platform_fee} Coins</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 1.2rem; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 10px; color: #10b981;">
                        <span>Total:</span>
                        <span>${suggestions.summary.grand_total} Coins</span>
                    </div>
                </div>
                
                <div style="display: flex; gap: 10px;">
                    <button class="btn btn-success" style="flex: 1;" onclick="confirmEventWithSuggestions(this.closest('.modal'), ${JSON.stringify(eventData).replace(/"/g, '&quot;')})">
                        <i class="fas fa-check"></i> Confirm & Create Event
                    </button>
                    <button class="btn btn-outline" style="flex: 1;" onclick="rejectAutoAssignSuggestions(this.closest('.modal'))">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}
async function confirmEventWithSuggestions(modal, eventData) {
    console.log('Confirming event with suggestions:', eventData);
    
    const selectedSuggestions = [];
    const suggestionItems = document.querySelectorAll('.suggestion-item');
    
    // Collect selected suggestions with their requirement_id
    suggestionItems.forEach((item, index) => {
        const checkbox = item.querySelector('.suggestion-checkbox');
        if (checkbox && checkbox.checked) {
            // ========== التعديل المهم: استخدام index بدلاً من dataset.requirementId ==========
            // في الوضع اليدوي، dataset.requirementId قد يكون timestamp غير صحيح
            // نستخدم index + 1 ليتوافق مع ما يتوقعه الباك اند (1, 2, 3...)
            const requirementId = index + 1;
            const providerId = parseInt(item.dataset.providerId);
            
            // Get the cost from the item
            const costSpan = item.querySelector('span:last-child');
            const totalCost = parseFloat(costSpan?.textContent?.replace(' Coins', '') || 0);
            
            // Get hourly rate and hours
            const rateText = item.querySelector('p:last-child')?.textContent || '';
            const hourlyRateMatch = rateText.match(/@ ([\d.]+) Coins/);
            const hoursMatch = rateText.match(/(\d+) hours/);
            
            const hourlyRate = hourlyRateMatch ? parseFloat(hourlyRateMatch[1]) : 0;
            const hoursNeeded = hoursMatch ? parseInt(hoursMatch[1]) : 1;
            
            if (providerId) {
                selectedSuggestions.push({
                    requirement_id: requirementId,
                    provider_id: providerId,
                    total_cost: totalCost,
                    hourly_rate: hourlyRate,
                    hours_needed: hoursNeeded
                });
            }
        }
    });
    
    // Also check for any suggestions from localStorage if modal doesn't have them
    if (selectedSuggestions.length === 0 && eventData.suggestions?.suggestions) {
        // If no checkboxes found, select all suggestions
        eventData.suggestions.suggestions.forEach((s, idx) => {
            if (s.provider_id) {
                selectedSuggestions.push({
                    requirement_id: idx + 1,
                    provider_id: s.provider_id,
                    total_cost: s.total_cost,
                    hourly_rate: s.hourly_rate,
                    hours_needed: s.hours_needed
                });
            }
        });
    }
    
    console.log('Selected suggestions with requirement_id:', selectedSuggestions);
    
    if (selectedSuggestions.length === 0) {
        showToast('Please select at least one organiser', 'warning');
        return;
    }
    
    const confirmBtn = modal.querySelector('.btn-success');
    const originalText = confirmBtn.innerHTML;
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating event...';
    
    try {
        // Prepare requirements data
        const requirementsData = eventData.requirementsData.map(req => ({
            service_id: req.service_id,
            hours_needed: req.hours_needed,
            quantity: req.quantity
        }));
        
        console.log('Sending request with:', {
            title: eventData.title,
            description: eventData.description,
            category: eventData.type,
            location: eventData.location,
            start_date: eventData.date,
            end_date: new Date(new Date(eventData.date).getTime() + 2 * 60 * 60 * 1000).toISOString(),
            requirements: requirementsData,
            selected_suggestions: selectedSuggestions
        });
        
        const response = await apiRequest('events/confirm-suggestions/', 'POST', {
            title: eventData.title,
            description: eventData.description,
            category: eventData.type,
            location: eventData.location,
            start_date: eventData.date,
            end_date: new Date(new Date(eventData.date).getTime() + 2 * 60 * 60 * 1000).toISOString(),
            requirements: requirementsData,
            selected_suggestions: selectedSuggestions
        }, true);
        
        console.log('Response:', response);
        
        if (response.event_id) {
            showToast('Event created successfully! Payment deducted from wallet.', 'success');
            modal.remove();
            
            // Refresh data
            await fetchEvents();
            await loadAllEvents();
            await loadRecentEvents();
            await fetchWalletInfo();
            await loadTransactionHistory();
            
            // Clear storage
            localStorage.removeItem('pendingEventSuggestions');
            
            // Reset form
            document.getElementById('eventForm').reset();
            organiserRequirements = [];
            selectedOrganisers = [];
            document.getElementById('organiserRequirements').innerHTML = '';
            
            showSection('myEvents');
        } else {
            throw new Error(response.message || 'Failed to create event');
        }
    } catch (error) {
        console.error('Error confirming suggestions:', error);
        showToast(error.message || 'Failed to create event', 'error');
    } finally {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = originalText;
    }
}
function rejectAutoAssignSuggestions(modal) {
    modal.remove();
    showToast('Event creation cancelled', 'info');
}

// QR Code Functions
function generateEventQR(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) {
        showToast('Event not found', 'error');
        return;
    }
    
    const qrData = {
        eventId: event.id,
        eventTitle: event.title,
        eventType: event.type,
        eventDate: event.date,
        eventLocation: event.location,
        organisers: event.organisers.map(id => {
            const org = organisers.find(o => o.id === id);
            return org ? { id: org.id, name: org.name, specialty: org.specialty } : null;
        }).filter(Boolean),
        totalCost: event.totalCost,
        status: event.status,
        qrGeneratedAt: new Date().toISOString(),
        qrType: 'event_checkin',
        uniqueId: 'EVT-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6)
    };
    
    const qrString = JSON.stringify(qrData, null, 2);
    
    currentEventQR = {
        id: event.id,
        title: event.title,
        data: qrString
    };
    
    showQRModal(qrString, event.title);
}

function showQRModal(qrString, eventTitle) {
    const modal = document.getElementById('qrModal');
    const qrContainer = document.getElementById('qrcode');
    const qrEventName = document.getElementById('qrEventName');
    const qrJsonPreview = document.getElementById('qrJsonPreview');
    
    qrContainer.innerHTML = '';
    
    if (typeof QRCode !== 'undefined') {
        new QRCode(qrContainer, {
            text: qrString,
            width: 200,
            height: 200,
            colorDark: "#667eea",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
        
        if (qrJsonPreview) {
            qrJsonPreview.textContent = qrString;
        }
    } else {
        qrContainer.innerHTML = '<p style="color: #666;">QR Code library not loaded</p>';
    }
    
    qrEventName.textContent = `Event: ${eventTitle}`;
    modal.classList.add('active');
    modal.style.display = 'flex';
}

function downloadEventQR() {
    const canvas = document.querySelector('#qrcode canvas');
    if (!canvas) {
        showToast('No QR code to download', 'error');
        return;
    }
    
    if (!currentEventQR) {
        showToast('Event data not found', 'error');
        return;
    }
    
    const link = document.createElement('a');
    link.download = `${currentEventQR.title}-QR-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    
    showToast('QR Code downloaded successfully!', 'success');
}

function closeQRModal() {
    const modal = document.getElementById('qrModal');
    modal.classList.remove('active');
    modal.style.display = 'none';
}

// Invitation Functions
async function checkInvitationStatus(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) {
        showToast('Event not found', 'error');
        return;
    }
    
    try {
        const response = await apiRequest(`events/${eventId}/invitation_status/`, 'GET', null, true);
        
        const statusData = response.invitations || [];
        const accepted = statusData.filter(s => s.status === 'accepted').length;
        const pending = statusData.filter(s => s.status === 'invited').length;
        const rejected = statusData.filter(s => s.status === 'declined').length;
        
        let statusMessage = `📊 Invitation Status for "${event.title}":\n`;
        statusMessage += `✅ Accepted: ${accepted}\n`;
        statusMessage += `❌ Rejected: ${rejected}\n`;
        statusMessage += `⏳ Pending: ${pending}\n`;
        
        if (pending === 0) {
            if (accepted === statusData.length) {
                statusMessage += '\n✨ All organisers accepted! You can now proceed with payment.';
                showToast(statusMessage, 'success', 5000);
                setTimeout(() => openEventStatusModal(eventId), 1000);
            } else {
                statusMessage += `\n⚠️ ${rejected} organiser(s) rejected. You need to find replacements.`;
                showToast(statusMessage, 'warning', 5000);
                setTimeout(() => openEventStatusModal(eventId), 1000);
            }
        } else {
            statusMessage += `\n⏳ Waiting for ${pending} organiser(s) to respond...`;
            showToast(statusMessage, 'info', 4000);
        }
        
        await fetchEvents();
        await loadAllEvents();
        
    } catch (error) {
        console.error('Error checking invitation status:', error);
        showToast('Failed to check invitation status', 'error');
    }
}

async function openEventStatusModal(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) {
        showToast('Event not found', 'error');
        return;
    }
    
    try {
        // Fetch fresh invitation status from API
        const response = await apiRequest(`events/${eventId}/invitation_status/`, 'GET', null, true);
        
        // Update local event data with fresh invitation status
        if (response.invitations) {
            // Create updated invitationStatus map
            const newInvitationStatus = {};
            response.invitations.forEach(inv => {
                newInvitationStatus[inv.provider_id] = inv.status;
            });
            event.invitationStatus = newInvitationStatus;
            
            // Update organiserDetails with fresh statuses
            if (event.organiserDetails) {
                event.organiserDetails.forEach(org => {
                    if (newInvitationStatus[org.id]) {
                        org.status = newInvitationStatus[org.id];
                    }
                });
            }
            
            // Update counts
            event.acceptedCount = response.invitations.filter(i => i.status === 'accepted').length;
            event.pendingCount = response.invitations.filter(i => i.status === 'invited').length;
            event.rejectedCount = response.invitations.filter(i => i.status === 'declined').length;
        }
        
        const modal = document.getElementById('eventStatusModal');
        const content = document.getElementById('eventStatusContent');
        
        content.innerHTML = createEnhancedEventStatusHTML(event, response);
        modal.classList.add('active');
        modal.style.display = 'flex';
        
    } catch (error) {
        console.error('Error loading event status:', error);
        showToast('Failed to load event status', 'error');
    }
}

function createEnhancedEventStatusHTML(event, invitationData) {
    // Get organisers from event.organiserDetails or build from invitations
    let organisersList = [];
    
    if (event.organiserDetails && event.organiserDetails.length > 0) {
        organisersList = event.organiserDetails;
    } else if (invitationData.invitations) {
        organisersList = invitationData.invitations.map(inv => {
            const org = organisers.find(o => o.id === inv.provider_id);
            return {
                id: inv.provider_id,
                name: inv.provider_name,
                specialty: inv.service || (org?.specialty || 'Service Provider'),
                status: inv.status,
                payment_amount: inv.payment_amount,
                rating: org?.rating || 0,
                hourlyRate: inv.payment_amount ? inv.payment_amount / 4 : 0
            };
        });
    }
    
    // Calculate counts
    const accepted = organisersList.filter(o => o.status === 'accepted').length;
    const pending = organisersList.filter(o => o.status === 'invited' || o.status === 'pending').length;
    const rejected = organisersList.filter(o => o.status === 'declined').length;
    const total = organisersList.length;
    
    const allResponded = pending === 0;
    const allAccepted = accepted === total;
    const needsReplacement = rejected > 0;
    
    // Calculate costs
    let totalCost = 0;
    organisersList.forEach(org => {
        if (org.payment_amount) {
            totalCost += parseFloat(org.payment_amount);
        }
    });
    const platformFee = event.platformFee || Math.round(totalCost * 0.03);
    const grandTotal = event.totalCost || (totalCost + platformFee);
    
    let statusIcon = '';
    let statusColor = '#f59e0b';
    let statusText = '⏳ Awaiting Responses';
    
    if (allResponded) {
        if (allAccepted) {
            statusIcon = '✅';
            statusColor = '#10b981';
            statusText = '✅ All Accepted - Ready for Payment';
        } else {
            statusIcon = '⚠️';
            statusColor = '#ef4444';
            statusText = '⚠️ Some Organisers Rejected - Needs Attention';
        }
    }
    
    return `
        <!-- Status Header -->
        <div style="margin-bottom: 20px; padding: 15px; background: ${statusColor}10; border-radius: 12px; border-left: 4px solid ${statusColor};">
            <div style="display: flex; align-items: center; gap: 12px;">
                <span style="font-size: 1.8rem;">${statusIcon || '⏳'}</span>
                <div>
                    <h4 style="color: ${statusColor}; margin-bottom: 5px; font-size: 1.1rem;">${statusText}</h4>
                    <p style="color: rgba(255,255,255,0.7); font-size: 0.85rem;">Event: ${event.title}</p>
                </div>
            </div>
        </div>
        
        <!-- Summary Statistics -->
        <div style="margin-bottom: 20px;">
            <h4 style="margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                <i class="fas fa-chart-simple"></i> Summary
            </h4>
            <div style="display: flex; gap: 12px; flex-wrap: wrap;">
                <div style="flex: 1; background: #10b98110; padding: 12px; border-radius: 10px; text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: bold; color: #10b981;">${accepted}</div>
                    <div style="font-size: 0.75rem; color: rgba(255,255,255,0.7);">✅ Accepted</div>
                </div>
                <div style="flex: 1; background: #f59e0b10; padding: 12px; border-radius: 10px; text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: bold; color: #f59e0b;">${pending}</div>
                    <div style="font-size: 0.75rem; color: rgba(255,255,255,0.7);">⏳ Pending</div>
                </div>
                <div style="flex: 1; background: #ef444410; padding: 12px; border-radius: 10px; text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: bold; color: #ef4444;">${rejected}</div>
                    <div style="font-size: 0.75rem; color: rgba(255,255,255,0.7);">❌ Rejected</div>
                </div>
                <div style="flex: 1; background: #667eea10; padding: 12px; border-radius: 10px; text-align: center;">
                    <div style="font-size: 1.5rem; font-weight: bold; color: #667eea;">${total}</div>
                    <div style="font-size: 0.75rem; color: rgba(255,255,255,0.7);">👥 Total</div>
                </div>
            </div>
        </div>
        
        <!-- Payment Details -->
        <div style="margin-bottom: 20px; padding: 15px; background: rgba(16, 185, 129, 0.1); border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.25);">
            <h4 style="margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                <i class="fas fa-coins"></i> Payment Details
            </h4>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span>👥 Organisers Total:</span>
                <span style="font-weight: bold;">${totalCost.toLocaleString()} Coins</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span>🏢 Platform Fee (3%):</span>
                <span style="color: #f59e0b;">+${platformFee.toLocaleString()} Coins</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(16,185,129,0.3);">
                <span style="font-weight: bold;">💰 Total Cost:</span>
                <span style="color: #10b981; font-weight: bold; font-size: 1.1rem;">${grandTotal.toLocaleString()} Coins</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-top: 10px;">
                <span>💳 Your Balance:</span>
                <span style="font-weight: bold; color: ${walletBalance >= grandTotal ? '#10b981' : '#ef4444'};">
                    ${walletBalance.toLocaleString()} Coins
                </span>
            </div>
        </div>
        
        <!-- Organisers List with Full Details -->
        <div style="margin-bottom: 20px;">
            <h4 style="margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                <i class="fas fa-users"></i> Organisers (${total})
            </h4>
            <div style="max-height: 400px; overflow-y: auto; border: 1px solid rgba(255,255,255,0.15); border-radius: 12px;">
                ${organisersList.length === 0 ? `
                    <div style="padding: 30px; text-align: center; color: rgba(255,255,255,0.5);">
                        <i class="fas fa-user-slash" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                        No organisers assigned yet
                    </div>
                ` : organisersList.map(org => {
                    const statusConfig = {
                        'accepted': { 
                            bg: '#10b98120', 
                            color: '#10b981', 
                            text: 'Accepted', 
                            icon: 'fa-check-circle',
                            badge: '✅'
                        },
                        'invited': { 
                            bg: '#f59e0b20', 
                            color: '#f59e0b', 
                            text: 'Pending', 
                            icon: 'fa-clock',
                            badge: '⏳'
                        },
                        'pending': { 
                            bg: '#f59e0b20', 
                            color: '#f59e0b', 
                            text: 'Pending', 
                            icon: 'fa-clock',
                            badge: '⏳'
                        },
                        'declined': { 
                            bg: '#ef444420', 
                            color: '#ef4444', 
                            text: 'Rejected', 
                            icon: 'fa-times-circle',
                            badge: '❌'
                        }
                    };
                    const style = statusConfig[org.status] || statusConfig.invited;
                    const paymentAmount = org.payment_amount || 0;
                    
                    return `
                        <div style="display: flex; align-items: center; gap: 15px; padding: 15px; border-bottom: 1px solid rgba(255,255,255,0.1); transition: background 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.05)'" onmouseout="this.style.background='transparent'">
                            <!-- Avatar -->
                            <div class="organiser-avatar" style="width: 48px; height: 48px; font-size: 1.3rem; margin: 0; background: linear-gradient(135deg, #667eea, #764ba2); display: flex; align-items: center; justify-content: center; border-radius: 50%; color: white; font-weight: 600; flex-shrink: 0;">
                                ${org.name ? org.name.charAt(0).toUpperCase() : '?'}
                            </div>
                            
                            <!-- Organiser Info -->
                            <div style="flex: 1;">
                                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 5px;">
                                    <h5 style="margin: 0; color: white; font-size: 1rem; font-weight: 600;">${escapeHtml(org.name)}</h5>
                                    <span style="background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 20px; font-size: 0.7rem; color: rgba(255,255,255,0.8);">
                                        ${escapeHtml(org.specialty || 'Service Provider')}
                                    </span>
                                    ${org.rating > 0 ? `
                                        <span style="color: #fbbf24; font-size: 0.75rem;">
                                            <i class="fas fa-star"></i> ${org.rating}
                                        </span>
                                    ` : ''}
                                </div>
                                <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                                    <span style="color: #10b981; font-size: 0.75rem;">
                                        <i class="fas fa-coins"></i> ${paymentAmount.toLocaleString()} Coins
                                    </span>
                                    ${org.hourlyRate > 0 ? `
                                        <span style="color: rgba(255,255,255,0.6); font-size: 0.7rem;">
                                            <i class="fas fa-clock"></i> ${org.hourlyRate} Coins/hr
                                        </span>
                                    ` : ''}
                                    ${org.events > 0 ? `
                                        <span style="color: rgba(255,255,255,0.6); font-size: 0.7rem;">
                                            <i class="fas fa-calendar-check"></i> ${org.events} events
                                        </span>
                                    ` : ''}
                                </div>
                            </div>
                            
                            <!-- Status Badge and Actions -->
                            <div style="text-align: right;">
                                <div style="display: inline-block; background: ${style.bg}; color: ${style.color}; padding: 5px 12px; border-radius: 30px; font-size: 0.8rem; font-weight: 500; margin-bottom: 8px;">
                                    <i class="fas ${style.icon}" style="margin-right: 5px;"></i>
                                    ${style.text}
                                </div>
                                ${org.status === 'declined' ? `
                                    <div>
                                        <button class="btn btn-outline btn-sm" style="padding: 4px 10px; font-size: 0.7rem; width: 100%;" onclick="showReplacementOptions(${event.id}, ${org.id})">
                                            <i class="fas fa-sync-alt"></i> Replace
                                        </button>
                                    </div>
                                ` : ''}
                                ${org.status === 'invited' || org.status === 'pending' ? `
                                    <div style="margin-top: 5px;">
                                        <span style="font-size: 0.65rem; color: #f59e0b;">
                                            <i class="fas fa-hourglass-half"></i> Waiting for response
                                        </span>
                                    </div>
                                ` : ''}
                                ${org.status === 'accepted' ? `
                                    <div style="margin-top: 5px;">
                                        <span style="font-size: 0.65rem; color: #10b981;">
                                            <i class="fas fa-check-double"></i> Confirmed
                                        </span>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
        
        <!-- Action Buttons -->
        <div style="display: flex; gap: 12px; margin-top: 10px; flex-wrap: wrap;">
            ${allAccepted && total > 0 ? `
                <button class="btn btn-success" style="flex: 1; padding: 12px;" onclick="confirmAndPayEvent(${event.id})" ${walletBalance < grandTotal ? 'disabled' : ''}>
                    <i class="fas fa-credit-card"></i> 
                    ${walletBalance >= grandTotal ? `Confirm & Pay (${grandTotal} Coins)` : 'Insufficient Balance'}
                </button>
            ` : ''}
            
            ${needsReplacement ? `
                <button class="btn btn-warning" style="flex: 1; padding: 12px;" onclick="findReplacementForAll(${event.id})">
                    <i class="fas fa-sync-alt"></i> Find Replacements
                </button>
            ` : ''}
            
            ${event.status === 'pending' ? `
                <button class="btn btn-danger" style="flex: 1; padding: 12px;" onclick="cancelEvent(${event.id})">
                    <i class="fas fa-times-circle"></i> Cancel Event
                </button>
            ` : ''}
            
            <button class="btn btn-outline" style="flex: 1; padding: 12px;" onclick="closeEventStatusModal()">
                <i class="fas fa-times"></i> Close
            </button>
        </div>
        ${event.status === 'approved' ? `
            <button class="btn btn-warning" style="flex: 1; padding: 12px;" onclick="updateEventStatus(${event.id}, 'in_progress'); closeEventStatusModal();">
                <i class="fas fa-play-circle"></i> Start Event
            </button>
        ` : ''}

        ${event.status === 'in_progress' ? `
            <button class="btn btn-success" style="flex: 1; padding: 12px;" onclick="updateEventStatus(${event.id}, 'completed'); closeEventStatusModal();">
                <i class="fas fa-check-circle"></i> Mark Completed
            </button>
        ` : ''}
        ${!allAccepted && pending === 0 && total > 0 ? `
            <div style="margin-top: 15px; padding: 12px; background: #ef444420; border-radius: 10px; border-left: 3px solid #ef4444;">
                <p style="color: #ef4444; font-size: 0.85rem; margin: 0;">
                    <i class="fas fa-exclamation-triangle"></i> 
                    ${rejected} organiser(s) rejected. You need to find replacements before payment.
                </p>
            </div>
        ` : ''}
        
        ${pending > 0 ? `
            <div style="margin-top: 15px; padding: 12px; background: #f59e0b20; border-radius: 10px; border-left: 3px solid #f59e0b;">
                <p style="color: #f59e0b; font-size: 0.85rem; margin: 0;">
                    <i class="fas fa-hourglass-half"></i> 
                    Waiting for ${pending} organiser(s) to respond. You'll be notified when they reply.
                </p>
            </div>
        ` : ''}
    `;
}

function createEventStatusHTML(event, invitationData) {
    const invitations = invitationData.invitations || [];
    const summary = invitationData.summary || {};
    
    const accepted = summary.accepted || 0;
    const pending = summary.pending || 0;
    const rejected = summary.rejected || 0;
    const total = summary.total || 0;
    
    const allResponded = pending === 0;
    const allAccepted = accepted === total;
    const needsReplacement = rejected > 0;
    
    let statusIcon = '';
    let statusColor = '#f59e0b';
    let statusText = 'Awaiting Responses';
    
    if (allResponded) {
        if (allAccepted) {
            statusIcon = '✅';
            statusColor = '#10b981';
            statusText = 'All Accepted - Ready for Payment';
        } else {
            statusIcon = '⚠️';
            statusColor = '#ef4444';
            statusText = 'Some Organisers Rejected - Needs Attention';
        }
    }
    
    return `
        <div style="margin-bottom: 20px; padding: 15px; background: ${statusColor}10; border-radius: 10px; border-left: 4px solid ${statusColor};">
            <div style="display: flex; align-items: center; gap: 10px;">
                <span style="font-size: 1.5rem;">${statusIcon}</span>
                <div>
                    <h4 style="color: ${statusColor}; margin-bottom: 5px;">${statusText}</h4>
                    <p style="color: rgba(255,255,255,0.7); font-size: 0.9rem;">Event: ${event.title}</p>
                </div>
            </div>
        </div>
        
        <div style="margin-bottom: 20px;">
            <h4 style="margin-bottom: 10px;">📊 Summary</h4>
            <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                <div style="flex: 1; background: #10b98110; padding: 10px; border-radius: 8px; text-align: center;">
                    <span style="color: #10b981; font-size: 1.2rem; font-weight: bold;">${accepted}</span>
                    <p style="color: rgba(255,255,255,0.7); font-size: 0.8rem;">Accepted</p>
                </div>
                <div style="flex: 1; background: #f59e0b10; padding: 10px; border-radius: 8px; text-align: center;">
                    <span style="color: #f59e0b; font-size: 1.2rem; font-weight: bold;">${pending}</span>
                    <p style="color: rgba(255,255,255,0.7); font-size: 0.8rem;">Pending</p>
                </div>
                <div style="flex: 1; background: #ef444410; padding: 10px; border-radius: 8px; text-align: center;">
                    <span style="color: #ef4444; font-size: 1.2rem; font-weight: bold;">${rejected}</span>
                    <p style="color: rgba(255,255,255,0.7); font-size: 0.8rem;">Rejected</p>
                </div>
            </div>
        </div>
        
        <div style="margin-bottom: 20px;">
            <h4 style="margin-bottom: 10px;">👥 Organiser Status</h4>
            <div style="max-height: 300px; overflow-y: auto; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px;">
                ${invitations.map(inv => {
                    const org = organisers.find(o => o.id === inv.provider_id);
                    const statusColors = {
                        accepted: { bg: '#10b98120', color: '#10b981', text: '✅ Accepted' },
                        invited: { bg: '#f59e0b20', color: '#f59e0b', text: '⏳ Pending' },
                        declined: { bg: '#ef444420', color: '#ef4444', text: '❌ Rejected' }
                    };
                    const style = statusColors[inv.status] || statusColors.invited;
                    
                    return `
                        <div style="display: flex; align-items: center; gap: 15px; padding: 15px; border-bottom: 1px solid rgba(255,255,255,0.1);">
                            <div class="organiser-avatar" style="width: 40px; height: 40px; font-size: 1.2rem; margin: 0; background: linear-gradient(135deg, #667eea, #764ba2); display: flex; align-items: center; justify-content: center; border-radius: 50%; color: white;">
                                ${org ? org.name.charAt(0) : 'P'}
                            </div>
                            <div style="flex: 1;">
                                <h5 style="margin-bottom: 3px; color: white;">${inv.provider_name}</h5>
                                <p style="color: rgba(255,255,255,0.6); font-size: 0.8rem;">${inv.service} • ${inv.payment_amount || 0} Coins</p>
                            </div>
                            <div style="text-align: right;">
                                <span style="background: ${style.bg}; color: ${style.color}; padding: 5px 10px; border-radius: 20px; font-size: 0.8rem;">
                                    ${style.text}
                                </span>
                                ${inv.status === 'declined' ? `
                                    <button class="btn btn-outline btn-sm" style="margin-top: 5px; padding: 3px 8px; font-size: 0.7rem;" onclick="showReplacementOptions(${event.id}, ${inv.provider_id})">
                                        <i class="fas fa-sync-alt"></i> Replace
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
        
        <div style="margin-bottom: 20px; padding: 15px; background: rgba(255,255,255,0.05); border-radius: 10px;">
            <h4 style="margin-bottom: 10px;">💰 Payment Details</h4>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span>Total Cost:</span>
                <span style="font-weight: bold;">${event.totalCost || 0} Coins</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span>Platform Fee (3%):</span>
                <span style="font-weight: bold;">${Math.round((event.totalCost || 0) * 0.03)} Coins</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span>Organisers Total:</span>
                <span style="font-weight: bold; color: #10b981;">${Math.round((event.totalCost || 0) * 0.97)} Coins</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span>Your Balance:</span>
                <span style="font-weight: bold; color: ${walletBalance >= event.totalCost ? '#10b981' : '#ef4444'};">${walletBalance} Coins</span>
            </div>
        </div>
        
        <div style="display: flex; gap: 10px;">
            ${allAccepted && total > 0 ? `
                <button class="btn btn-success" style="flex: 1;" onclick="processEventPaymentFromModal(${event.id})" ${walletBalance < event.totalCost ? 'disabled' : ''}>
                    <i class="fas fa-credit-card"></i> 
                    ${walletBalance >= event.totalCost ? 'Pay Now' : 'Insufficient Balance'}
                </button>
            ` : ''}
            
            ${needsReplacement ? `
                <button class="btn btn-warning" style="flex: 1;" onclick="findReplacementForAll(${event.id})">
                    <i class="fas fa-sync-alt"></i> Find Replacements
                </button>
            ` : ''}
            
            <button class="btn btn-outline" onclick="closeEventStatusModal()">
                Close
            </button>
        </div>
    `;
}

function closeEventStatusModal() {
    const modal = document.getElementById('eventStatusModal');
    modal.classList.remove('active');
    modal.style.display = 'none';
}

async function processEventPaymentFromModal(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    if (walletBalance < event.totalCost) {
        showToast('Insufficient balance. Please add funds first.', 'error');
        return;
    }
    
    try {
        const response = await apiRequest(`events/${eventId}/pay/`, 'POST', {}, true);
        
        if (response.message) {
            walletBalance = response.new_balance;
            updateWalletDisplay();
            event.status = 'approved';
            
            await fetchEvents();
            await loadAllEvents();
            await loadRecentEvents();
            
            showToast('Payment successful! Event is now active.', 'success');
            closeEventStatusModal();
        }
    } catch (error) {
        console.error('Payment error:', error);
        showToast(error.message || 'Payment failed', 'error');
    }
}

function showPaymentForEvent(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    showSection('payments');
    
    setTimeout(() => {
        const paymentCoins = document.getElementById('paymentCoins');
        if (paymentCoins) paymentCoins.value = event.totalCost;
        
        showToast(`Please pay ${event.totalCost} Coins for ${event.title}`, 'info');
    }, 500);
}

// Replacement Functions
async function showReplacementOptions(eventId, rejectedOrgId) {
    const event = events.find(e => e.id === eventId);
    const rejectedOrg = organisers.find(o => o.id === rejectedOrgId);
    if (!event || !rejectedOrg) return;
    
    try {
        const response = await apiRequest(`events/${eventId}/find-alternatives/`, 'GET', {
            requirement_id: getRequirementIdByService(event, rejectedOrg.specialty),
            rejected_provider_id: rejectedOrgId
        }, true);
        
        const alternatives = response.alternatives || [];
        
        if (alternatives.length === 0) {
            showToast('No available alternatives found for this speciality', 'warning');
            return;
        }
        
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <h3 style="margin-bottom: 20px;">🔄 Replace ${rejectedOrg.name}</h3>
                <p style="color: rgba(255,255,255,0.7); margin-bottom: 20px;">Select an alternative ${rejectedOrg.specialty}:</p>
                
                <div style="max-height: 400px; overflow-y: auto;">
                    ${alternatives.map(alt => `
                        <div class="organiser-card" style="margin-bottom: 10px; padding: 15px; cursor: pointer;" onclick="selectReplacement(${eventId}, ${rejectedOrgId}, ${alt.id})">
                            <div style="display: flex; align-items: center; gap: 15px;">
                                <div class="organiser-avatar" style="width: 40px; height: 40px; font-size: 1.2rem; background: linear-gradient(135deg, #667eea, #764ba2); display: flex; align-items: center; justify-content: center; border-radius: 50%; color: white;">
                                    ${alt.name.charAt(0)}
                                </div>
                                <div style="flex: 1;">
                                    <h4 style="color: white;">${alt.name}</h4>
                                    <div class="organiser-rating">${getRatingStars(alt.rating)} (${alt.rating})</div>
                                    <p style="color: rgba(255,255,255,0.6); font-size: 0.8rem;">${alt.hourly_rate} Coins/hr • ${alt.total_events} events</p>
                                    <p style="color: #10b981; font-size: 0.8rem;">Total: ${alt.total_cost} Coins</p>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div style="display: flex; gap: 10px; margin-top: 20px;">
                    <button class="btn btn-outline" style="flex: 1;" onclick="this.closest('.modal').remove()">Cancel</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    } catch (error) {
        console.error('Error finding alternatives:', error);
        showToast('Failed to find alternatives', 'error');
    }
}

async function getRequirementIdByService(eventId, serviceName) {
    try {
        const response = await apiRequest(`events/${eventId}/requirements/`, 'GET', null, true);
        const requirement = response.find(r => r.service_name === serviceName);
        return requirement?.id || null;
    } catch (error) {
        console.error('Error getting requirement ID:', error);
        return null;
    }
}
async function selectReplacement(eventId, oldProviderId, newProviderId) {
    const event = events.find(e => e.id === eventId);
    const newOrganiser = organisers.find(o => o.id === newProviderId);
    
    if (!event || !newOrganiser) return;
    
    const requirementId = getRequirementIdByService(event, newOrganiser.specialty);
    
    try {
        const response = await apiRequest(`events/${eventId}/replace-organiser/`, 'POST', {
            old_provider_id: oldProviderId,
            new_provider_id: newProviderId,
            requirement_id: requirementId
        }, true);
        
        if (response.message) {
            showToast('Replacement invited successfully', 'success');
            
            await fetchEvents();
            await loadAllEvents();
            
            document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
            openEventStatusModal(eventId);
        }
    } catch (error) {
        console.error('Error replacing organiser:', error);
        showToast(error.message || 'Failed to replace organiser', 'error');
    }
}

async function findReplacementForAll(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    const rejected = event.organisers.filter(id => event.invitationStatus?.[id] === 'declined');
    
    if (rejected.length === 0) {
        showToast('No rejected organisers to replace', 'info');
        return;
    }
    
    let replacementsFound = 0;
    
    for (const rejectedId of rejected) {
        const rejectedOrg = organisers.find(o => o.id === rejectedId);
        if (!rejectedOrg) continue;
        
        try {
            const response = await apiRequest(`events/${eventId}/find-alternatives/`, 'GET', {
                requirement_id: getRequirementIdByService(event, rejectedOrg.specialty),
                rejected_provider_id: rejectedId
            }, true);
            
            const alternatives = response.alternatives || [];
            
            if (alternatives.length > 0) {
                const bestAlternative = alternatives[0];
                await selectReplacement(eventId, rejectedId, bestAlternative.id);
                replacementsFound++;
            }
        } catch (error) {
            console.error(`Error finding replacement for ${rejectedOrg.name}:`, error);
        }
    }
    
    if (replacementsFound > 0) {
        showToast(`${replacementsFound} replacement(s) invited successfully`, 'success');
    } else {
        showToast('No replacements found. Please try manual selection.', 'warning');
    }
}

// View Functions
function viewEventDetails(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    const organisersList = event.organisers.map(id => {
        const org = organisers.find(o => o.id === id);
        return org ? org : null;
    }).filter(Boolean);
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content event-details-modal" onclick="event.stopPropagation()" style="max-width: 600px; max-height: 80vh; overflow-y: auto;">
            <div class="event-details-header" style="background: linear-gradient(135deg, #034091, #09997a); padding: 1.5rem; border-radius: 20px 20px 0 0;">
                <h2 style="color: white; margin-bottom: 0.5rem;">${event.title}</h2>
                <span class="event-type-badge" style="background: rgba(255,255,255,0.2); padding: 0.3rem 1rem; border-radius: 30px; color: white;">${event.type}</span>
                <span class="status-badge ${event.status}" style="margin-left: 10px;">${event.status}</span>
            </div>
            
            <div class="event-details-body" style="padding: 1.5rem;">
                <div class="event-detail-item" style="display: flex; align-items: center; gap: 15px; padding: 0.8rem; background: rgba(255,255,255,0.05); border-radius: 12px; margin-bottom: 1rem;">
                    <div style="width: 40px; height: 40px; background: rgba(255,255,255,0.1); border-radius: 12px; display: flex; align-items: center; justify-content: center;">
                        <i class="fas fa-calendar-alt"></i>
                    </div>
                    <div>
                        <div style="font-size: 0.8rem; color: rgba(255,255,255,0.6);">Date & Time</div>
                        <div style="font-weight: 600;">${new Date(event.date).toLocaleString()}</div>
                    </div>
                </div>
                
                <div class="event-detail-item" style="display: flex; align-items: center; gap: 15px; padding: 0.8rem; background: rgba(255,255,255,0.05); border-radius: 12px; margin-bottom: 1rem;">
                    <div style="width: 40px; height: 40px; background: rgba(255,255,255,0.1); border-radius: 12px; display: flex; align-items: center; justify-content: center;">
                        <i class="fas fa-map-marker-alt"></i>
                    </div>
                    <div>
                        <div style="font-size: 0.8rem; color: rgba(255,255,255,0.6);">Location</div>
                        <div style="font-weight: 600;">${event.location}</div>
                    </div>
                </div>
                
                ${event.description ? `
                    <div style="margin: 1rem 0; padding: 1rem; background: rgba(255,255,255,0.05); border-radius: 12px;">
                        <h4 style="margin-bottom: 0.5rem;">Description</h4>
                        <p style="color: rgba(255,255,255,0.9);">${event.description}</p>
                    </div>
                ` : ''}
                
                ${organisersList.length > 0 ? `
                    <div style="margin: 1rem 0;">
                        <h4 style="margin-bottom: 0.5rem;">Organisers (${organisersList.length})</h4>
                        <div style="display: flex; flex-wrap: wrap; gap: 10px;">
                            ${organisersList.map(org => `
                                <div class="organiser-mini-avatar" onclick="openPortfolioModal(${org.id}); event.stopPropagation();" style="cursor: pointer; width: 40px; height: 40px; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600;">
                                    ${org.name.charAt(0)}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
            
            <div class="event-details-footer" style="display: flex; gap: 10px; padding: 1.5rem; border-top: 1px solid rgba(255,255,255,0.1);">
                <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
                ${event.status === 'active' || event.status === 'approved' ? `
                    <button class="btn btn-primary" onclick="generateEventQR(${event.id}); this.closest('.modal').remove();">
                        <i class="fas fa-qrcode"></i> Generate QR
                    </button>
                ` : ''}
                ${event.organisers.length > 0 ? `
                    <button class="btn btn-primary" onclick="openEventChat(${event.id}); this.closest('.modal').remove();">
                        <i class="fas fa-comments"></i> Open Chat
                    </button>
                ` : ''}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function viewEventOrganisers(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    const eventOrganisers = event.organisers.map(id => organisers.find(o => o.id === id)).filter(Boolean);
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <h3>👥 Event Organisers</h3>
            <div style="max-height: 400px; overflow-y: auto; margin: 1rem 0;">
                ${eventOrganisers.map(org => {
                    const status = event.invitationStatus?.[org.id] || 'pending';
                    const statusColors = {
                        accepted: '#10b981',
                        pending: '#f59e0b',
                        declined: '#ef4444'
                    };
                    return `
                        <div style="display: flex; align-items: center; gap: 15px; padding: 1rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
                            <div class="organiser-avatar" style="width: 50px; height: 50px; font-size: 1.5rem; margin: 0; background: linear-gradient(135deg, #667eea, #764ba2); display: flex; align-items: center; justify-content: center; border-radius: 50%; color: white;">
                                ${org.name.charAt(0)}
                            </div>
                            <div style="flex: 1;">
                                <h4 style="color: white;">${org.name}</h4>
                                <p style="color: rgba(255,255,255,0.7);">${org.specialty}</p>
                                <p style="color: ${statusColors[status]}; font-size: 0.8rem;">Status: ${status}</p>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
            <div style="text-align: center; margin-top: 1rem;">
                <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function viewAttendees(eventId, eventTitle) {
    const modal = document.getElementById('attendeesModal');
    const title = document.getElementById('attendeesModalTitle');
    const list = document.getElementById('attendeesList');
    
    title.textContent = `Attendees - ${eventTitle}`;
    
    const event = events.find(e => e.id === eventId);
    let attendeesList = [];
    
    if (event) {
        const form = forms.find(f => f.event === event.title);
        if (form && formResponses[form.id]) {
            attendeesList = formResponses[form.id];
        }
    }
    
    if (attendeesList.length === 0) {
        list.innerHTML = '<p style="text-align: center; padding: 20px;">No attendees yet</p>';
    } else {
        list.innerHTML = attendeesList.map(a => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.8rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
                <div>
                    <p style="font-weight: 600;">${a.data['Full Name'] || a.data['fullName'] || a.respondent_name || 'Attendee'}</p>
                    <p style="color: rgba(255,255,255,0.7); font-size: 0.9rem;">${a.data['Email'] || a.data['email'] || a.respondent_email || ''}</p>
                </div>
                <p style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">${new Date(a.submittedAt).toLocaleDateString()}</p>
            </div>
        `).join('');
    }
    
    list.style.maxHeight = '400px';
    list.style.overflowY = 'auto';
    
    modal.classList.add('active');
    modal.style.display = 'flex';
}

function closeAttendeesModal() {
    const modal = document.getElementById('attendeesModal');
    modal.classList.remove('active');
    modal.style.display = 'none';
}

function openEventChat(eventId) {
    const room = chatRooms.find(r => r.eventId === eventId);
    if (room) {
        if (typeof openChatRoom === 'function') {
            openChatRoom(room.id);
        }
        showSection('chat');
    } else {
        showToast('Chat room not found', 'error');
    }
}

async function viewEventSummary(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    try {
        const response = await apiRequest(`events/${eventId}/summary/`, 'GET', null, true);
        
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <h3>📊 Event Summary - ${event.title}</h3>
                
                <div style="margin: 20px 0;">
                    <div style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 10px;">
                        <p><strong>📅 Date:</strong> ${new Date(event.date).toLocaleDateString()}</p>
                        <p><strong>📍 Location:</strong> ${event.location}</p>
                        <p><strong>👥 Registered:</strong> ${response.statistics?.total_attendees || event.registered || 0}</p>
                        <p><strong>💰 Total Cost:</strong> ${event.totalCost} Coins</p>
                    </div>
                    
                    <div style="margin-top: 1rem;">
                        <h4>Organisers & Requirements</h4>
                        ${event.requirements ? event.requirements.map(req => `
                            <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid rgba(255,255,255,0.1);">
                                <span>${req.type}</span>
                                <span>${req.hours} hours</span>
                                <span style="color: #10b981;">✓ Completed</span>
                            </div>
                        `).join('') : '<p>No requirements</p>'}
                    </div>
                    
                    <div style="margin-top: 1rem; background: rgba(16, 185, 129, 0.1); padding: 15px; border-radius: 10px;">
                        <p><strong>📈 Total Revenue:</strong> ${(response.statistics?.total_attendees || 0) * 500} DZD</p>
                        <p><strong>📉 Total Expenses:</strong> ${event.totalCost * 9} DZD</p>
                        <p><strong>💵 Profit:</strong> ${((response.statistics?.total_attendees || 0) * 500) - (event.totalCost * 9)} DZD</p>
                    </div>
                </div>
                
                <div style="display: flex; gap: 10px;">
                    <button class="btn btn-primary" onclick="generateCertificateForEvent(${event.id}); this.closest('.modal').remove();">
                        <i class="fas fa-certificate"></i> Generate Certificate
                    </button>
                    <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    } catch (error) {
        console.error('Error loading event summary:', error);
        showToast('Failed to load event summary', 'error');
    }
}

function generateCertificateForEvent(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    showSection('certificates');
    
    setTimeout(() => {
        const eventSelect = document.getElementById('eventSelect');
        if (eventSelect) {
            const options = eventSelect.options;
            for (let i = 0; i < options.length; i++) {
                if (options[i].value === event.title) {
                    eventSelect.selectedIndex = i;
                    if (typeof updateText === 'function') {
                        updateText('certText3', event.title);
                    }
                    break;
                }
            }
        }
    }, 500);
}

function filterEvents(filter) {
    loadAllEvents(filter);
}

function getEventTypeIcon(type) {
    const icons = {
        'Wedding': 'fa-ring',
        'Conference': 'fa-users',
        'Workshop': 'fa-tools',
        'Seminar': 'fa-chalkboard-teacher',
        'Party': 'fa-glass-cheers',
        'Concert': 'fa-music',
        'Birthday': 'fa-birthday-cake',
        'Graduation': 'fa-graduation-cap',
        'Corporate Event': 'fa-building',
        'Networking': 'fa-handshake'
    };
    return icons[type] || 'fa-calendar-check';
}

function addOrganiserRequirement() {
    const container = document.getElementById('organiserRequirements');
    if (!container) return;
    
    const requirementId = Date.now();
    const requirement = {
        id: requirementId,
        type: '',
        hours: 1,
        assigned: false,
        assignedOrganiser: null
    };
    
    organiserRequirements.push(requirement);
    
    // Get available services from backend
    fetchAvailableServicesForSelect(requirementId);
}
async function fetchAvailableServicesForSelect(requirementId) {
    try {
        const services = await fetchServices();
        
        // Build options HTML from actual services in platform
        let optionsHtml = '<option value="" style="background: #034091;">Select role</option>';
        
        services.forEach(service => {
            const icon = getServiceIcon(service.name);
            optionsHtml += `
                <option value="${service.name}" style="background: #034091;">
                    ${icon} ${service.name}
                </option>
            `;
        });
        
        const requirementHTML = `
            <div class="requirement-card" data-requirement-id="${requirementId}" style="background: rgba(255,255,255,0.1); border-radius: 15px; padding: 1.5rem; margin-bottom: 1rem; border: 1px solid rgba(255,255,255,0.2);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h4 style="color: white; margin: 0;">
                        <i class="fas fa-user-tie" style="margin-right: 8px;"></i>
                        Requirement #${organiserRequirements.length}
                    </h4>
                </div>
                
                <div style="display: grid; grid-template-columns: 2fr 1fr auto; gap: 1rem; align-items: end;">
                    <div>
                        <label style="display: block; color: rgba(255,255,255,0.9); margin-bottom: 0.5rem; font-size: 0.9rem;">
                            <i class="fas fa-briefcase"></i> Required Role
                        </label>
                        <select class="form-control" onchange="updateRequirementType(${requirementId}, this.value); handleRequirementChange()" required style="width: 100%; padding: 0.8rem 1rem; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.2); border-radius: 30px; color: white;">
                            ${optionsHtml}
                        </select>
                    </div>
                    
                    <div>
                        <label style="display: block; color: rgba(255,255,255,0.9); margin-bottom: 0.5rem; font-size: 0.9rem;">
                            <i class="fas fa-clock"></i> Number of Hours
                        </label>
                        <input type="number" class="form-control" min="1" max="24" value="1" onchange="updateRequirementHours(${requirementId}, this.value); handleRequirementChange()" style="width: 100%; padding: 0.8rem 1rem; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.2); border-radius: 30px; color: white;">
                    </div>
                    
                    <div style="display: flex; align-items: center;">
                        <button type="button" class="btn btn-danger" onclick="removeOrganiserRequirement(${requirementId})" style="padding: 0.8rem 1.2rem; border-radius: 30px; background: linear-gradient(135deg, #ef4444, #dc2626); border: none; color: white; cursor: pointer;">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
                
                <div style="margin-top: 1rem; padding-top: 0.5rem; border-top: 1px dashed rgba(255,255,255,0.2); color: #09997a; display: flex; align-items: center; gap: 5px;">
                    <i class="fas fa-coins"></i>
                    Estimated cost: <span id="requirementCost_${requirementId}" style="font-weight: bold;">0</span> Coins
                </div>
            </div>
        `;
        
        const container = document.getElementById('organiserRequirements');
        container.insertAdjacentHTML('beforeend', requirementHTML);
        
        // بعد إضافة المتطلب، إذا كنا في الوضع اليدوي، قم بتحديث المنظمين المتاحين
        const autoAssign = document.getElementById('autoAssignOrganisers').checked;
        if (!autoAssign && organiserRequirements.length > 0) {
            const hasRoles = organiserRequirements.some(req => req.type && req.type.trim() !== '');
            if (hasRoles && typeof loadAvailableOrganisersByRequirements === 'function') {
                loadAvailableOrganisersByRequirements();
            }
        }
        
    } catch (error) {
        console.error('Failed to fetch services:', error);
        showToast('Failed to load available roles', 'error');
    }
}

function getServiceIcon(serviceName) {
    const icons = {
        'Photographer': '📸',
        'Videographer': '🎥',
        'Host': '🎤',
        'Caterer': '🍽️',
        'Decorator': '🎈',
        'Makeup Artist': '💄',
        'Sound Engineer': '🎵',
        'Event Organizer': '📋',
        'Translator': '🌐'
    };
    return icons[serviceName] || '👤';
}

function removeOrganiserRequirement(requirementId) {
    const requirementIndex = organiserRequirements.findIndex(r => r.id == requirementId);
    if (requirementIndex !== -1) {
        organiserRequirements.splice(requirementIndex, 1);
        const requirementElement = document.querySelector(`.requirement-card[data-requirement-id="${requirementId}"]`);
        if (requirementElement) {
            requirementElement.remove();
        }
        handleRequirementChange();
        showToast('Requirement removed', 'info');
    }
}
function handleRequirementChange() {
    const autoAssign = document.getElementById('autoAssignOrganisers').checked;
    
    // تحديث التكلفة الإجمالية
    updateTotalCost();
    
    if (!autoAssign) {
        // Manual mode - refresh available organisers based on requirements
        console.log('Requirement changed, refreshing available organisers...');
        
        // تأكد من وجود متطلبات محددة
        const hasValidRequirements = organiserRequirements.some(req => req.type && req.type.trim() !== '');
        
        if (hasValidRequirements) {
            if (typeof loadAvailableOrganisersByRequirements === 'function') {
                loadAvailableOrganisersByRequirements();
            } else if (typeof loadAvailableOrganisers === 'function') {
                loadAvailableOrganisers();
            }
        } else {
            // عرض رسالة إذا لم يتم تحديد أدوار
            const container = document.getElementById('availableOrganisers');
            if (container) {
                container.innerHTML = `
                    <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 2rem;">
                        <i class="fas fa-filter" style="font-size: 2rem; color: var(--primary); margin-bottom: 1rem;"></i>
                        <p style="color: white;">Please select required roles above to see available organisers.</p>
                    </div>
                `;
            }
        }
    }
}
function updateRequirementType(requirementId, type) {
    const requirement = organiserRequirements.find(r => r.id === requirementId);
    if (requirement) {
        requirement.type = type;
        updateTotalCost();
    }
}

function updateRequirementHours(requirementId, hours) {
    const requirement = organiserRequirements.find(r => r.id === requirementId);
    if (requirement) {
        requirement.hours = parseInt(hours) || 1;
        updateTotalCost();
    }
}

function updateTotalCost() {
    const organisersTotalElement = document.getElementById('organisersTotal');
    const platformFeeElement = document.getElementById('platformFee');
    const totalCostElement = document.getElementById('totalCost');
    
    if (!organisersTotalElement || !platformFeeElement || !totalCostElement) return;
    
    let totalOrganisersCost = 0;
    
    if (document.getElementById('autoAssignOrganisers').checked) {
        organiserRequirements.forEach(req => {
            if (req.type && req.assignedOrganiser) {
                const organiser = organisers.find(o => o.id === req.assignedOrganiser);
                if (organiser) {
                    totalOrganisersCost += organiser.hourlyRate * req.hours;
                    const costSpan = document.getElementById(`requirementCost_${req.id}`);
                    if (costSpan) costSpan.textContent = organiser.hourlyRate * req.hours;
                }
            } else if (req.type) {
                const avgRate = 40;
                totalOrganisersCost += avgRate * req.hours;
                const costSpan = document.getElementById(`requirementCost_${req.id}`);
                if (costSpan) costSpan.textContent = avgRate * req.hours + ' (est.)';
            }
        });
    } else {
        selectedOrganisers.forEach(orgId => {
            const organiser = organisers.find(o => o.id === orgId);
            if (organiser) {
                totalOrganisersCost += organiser.hourlyRate * 4;
            }
        });
    }
    
    const platformFee = Math.round(totalOrganisersCost * 0.03);
    const total = totalOrganisersCost + platformFee;
    
    organisersTotalElement.textContent = `${totalOrganisersCost.toLocaleString()} Coins`;
    platformFeeElement.textContent = `${platformFee.toLocaleString()} Coins`;
    totalCostElement.textContent = `${total.toLocaleString()} Coins`;
}
function toggleAutoAssign() {
    const autoAssign = document.getElementById('autoAssignOrganisers').checked;
    const manualSelection = document.getElementById('manualSelection');
    const autoSelection = document.getElementById('autoSelection');
    const suggestionContainer = document.getElementById('suggestedOrganisers');
    const costBreakdown = document.querySelector('.glass-card[style*="border: 2px solid var(--primary);"]');
    
    if (autoAssign) {
        // Auto mode
        if (manualSelection) manualSelection.style.display = 'none';
        if (autoSelection) autoSelection.style.display = 'block';
        if (costBreakdown) costBreakdown.style.display = 'block';
        
        if (suggestionContainer) {
            suggestionContainer.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 2rem; background: rgba(16, 185, 129, 0.1); border-radius: 15px;">
                    <i class="fas fa-cogs" style="font-size: 2.5rem; color: #10b981; margin-bottom: 1rem;"></i>
                    <h4 style="color: white; margin-bottom: 0.5rem;">🤖 Auto-Assign Mode</h4>
                    <p style="color: rgba(255,255,255,0.8);">
                        Our system will automatically select the best organisers based on your requirements.
                        You'll receive a notification with the suggestions to confirm.
                    </p>
                </div>
            `;
        }
    } else {
        // Manual mode
        if (manualSelection) manualSelection.style.display = 'block';
        if (autoSelection) autoSelection.style.display = 'none';
        if (costBreakdown) costBreakdown.style.display = 'block';
        
        if (suggestionContainer) {
            suggestionContainer.innerHTML = '';
        }
        
        // التحقق من وجود متطلبات
        if (organiserRequirements && organiserRequirements.length > 0) {
            const hasRoles = organiserRequirements.some(req => req.type && req.type.trim() !== '');
            
            if (hasRoles) {
                // ========== إضافة تأخير بسيط للتأكد من تحميل البيانات ==========
                showToast('Loading available organisers...', 'info');
                
                setTimeout(async () => {
                    try {
                        // التأكد من تحميل المنظمين أولاً
                        if (organisers.length === 0) {
                            await fetchOrganisers();
                        }
                        
                        // تحميل المنظمين المتاحين
                        if (typeof loadAvailableOrganisersByRequirements === 'function') {
                            await loadAvailableOrganisersByRequirements();
                        } else {
                            console.error('loadAvailableOrganisersByRequirements is not defined');
                            // Fallback to regular load
                            if (typeof loadAvailableOrganisers === 'function') {
                                await loadAvailableOrganisers();
                            }
                        }
                    } catch (error) {
                        console.error('Error loading organisers:', error);
                        showToast('Failed to load organisers', 'error');
                    }
                }, 100);
            } else {
                const container = document.getElementById('availableOrganisers');
                if (container) {
                    container.innerHTML = `
                        <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 2rem;">
                            <i class="fas fa-exclamation-triangle" style="font-size: 2rem; color: #f59e0b; margin-bottom: 1rem;"></i>
                            <p style="color: white;">Please add requirements first, then switch to manual mode.</p>
                        </div>
                    `;
                }
            }
        } else {
            const container = document.getElementById('availableOrganisers');
            if (container) {
                container.innerHTML = `
                    <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 2rem;">
                        <i class="fas fa-plus-circle" style="font-size: 2rem; color: var(--primary); margin-bottom: 1rem;"></i>
                        <p style="color: white;">Add organiser requirements first, then switch to manual mode to select.</p>
                    </div>
                `;
            }
        }
    }
}
// دالة لتحديث حالة الفعالية
async function updateEventStatus(eventId, newStatus) {
    const event = events.find(e => e.id === eventId);
    if (!event) {
        showToast('Event not found', 'error');
        return;
    }
    
    // التحقق من الصلاحية
    if (event.status !== 'approved' && event.status !== 'in_progress') {
        showToast(`Cannot update event status from ${event.status} to ${newStatus}`, 'warning');
        return;
    }
    
    const statusMessages = {
        'in_progress': 'start this event',
        'completed': 'mark this event as completed'
    };
    
    if (!confirm(`Are you sure you want to ${statusMessages[newStatus] || 'update status'} for "${event.title}"?`)) {
        return;
    }
    
    try {
        const response = await apiRequest(`events/${eventId}/update-status/`, 'PATCH', {
            status: newStatus
        }, true);
        
        if (response.message) {
            showToast(`Event status updated to ${newStatus}!`, 'success');
            
            // تحديث البيانات المحلية
            event.status = newStatus;
            
            // تحديث الواجهة
            await fetchEvents();
            await loadAllEvents();
            await loadRecentEvents();
            
            // إعادة فتح المودال إذا كان مفتوحاً
            const statusModal = document.getElementById('eventStatusModal');
            if (statusModal && statusModal.classList.contains('active')) {
                await openEventStatusModal(eventId);
            }
        }
    } catch (error) {
        console.error('Error updating event status:', error);
        showToast(error.message || 'Failed to update event status', 'error');
    }
}
function disputeAssignment() {
    if (confirm('Switch to manual selection? You will need to select organisers yourself.')) {
        document.getElementById('autoAssignOrganisers').checked = false;
        toggleAutoAssign();
        
        autoAssignedOrganisers = [];
        organiserRequirements.forEach(req => {
            req.assigned = false;
            req.assignedOrganiser = null;
        });
        
        if (typeof loadAvailableOrganisers === 'function') {
            loadAvailableOrganisers();
        }
        showToast('Switched to manual selection', 'info');
    }
}

// Export functions
window.createNewEvent = createNewEvent;
window.loadRecentEvents = loadRecentEvents;
window.loadAllEvents = loadAllEvents;
window.filterEvents = filterEvents;
window.viewEventDetails = viewEventDetails;
window.viewEventOrganisers = viewEventOrganisers;
window.viewAttendees = viewAttendees;
window.closeAttendeesModal = closeAttendeesModal;
window.generateEventQR = generateEventQR;
window.downloadEventQR = downloadEventQR;
window.closeQRModal = closeQRModal;
window.checkInvitationStatus = checkInvitationStatus;
window.openEventStatusModal = openEventStatusModal;
window.closeEventStatusModal = closeEventStatusModal;
window.processEventPaymentFromModal = processEventPaymentFromModal;
window.showPaymentForEvent = showPaymentForEvent;
window.openEventChat = openEventChat;
window.viewEventSummary = viewEventSummary;
window.generateCertificateForEvent = generateCertificateForEvent;
window.addOrganiserRequirement = addOrganiserRequirement;
window.removeOrganiserRequirement = removeOrganiserRequirement;
window.updateRequirementType = updateRequirementType;
window.updateRequirementHours = updateRequirementHours;
window.handleRequirementChange = handleRequirementChange;
window.updateTotalCost = updateTotalCost;
window.toggleAutoAssign = toggleAutoAssign;
window.disputeAssignment = disputeAssignment;
window.showReplacementOptions = showReplacementOptions;
window.selectReplacement = selectReplacement;
window.findReplacementForAll = findReplacementForAll;
window.initEventTypeSelect = initEventTypeSelect;
window.toggleEventTypeDropdown = toggleEventTypeDropdown;
window.selectEventType = selectEventType;
window.updateEventStatus = updateEventStatus;