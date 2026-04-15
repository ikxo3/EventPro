// ==================== ORGANISER EVENTS FUNCTIONS - API INTEGRATED ====================
// File: Organizer page/js/events.js

function loadOrganiserEvents(filter = 'all') {
    const container = document.getElementById('organiserEvents');
    if (!container) return;

    let filteredEvents = organiserEvents;
    if (filter !== 'all') {
        filteredEvents = organiserEvents.filter(e => e.status === filter);
    }

    if (filteredEvents.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar"></i>
                <p>No ${filter === 'all' ? '' : filter} events found</p>
            </div>
        `;
        return;
    }
 
    container.innerHTML = filteredEvents.map(event => createEventCard(event)).join('');
}

function createEventCard(event) {
    return `
        <div class="event-card">
            <div class="event-header">
                <span><i class="fas ${event.typeIcon}"></i> ${escapeHtml(event.type)}</span>
                <span class="event-status" style="background: ${event.statusColor}20; color: ${event.statusColor};">
                    ${getStatusText(event.status)}
                </span>
            </div>
            <div class="event-body">
                <h3>${escapeHtml(event.title)}</h3>
                <div class="event-meta">
                    <span><i class="fas fa-calendar"></i> ${event.date}</span>
                    <span><i class="fas fa-clock"></i> ${event.time}</span>
                    <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(event.location)}</span>
                </div>
                
                <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 12px; margin: 1rem 0;">
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                        <div class="user-avatar-mini" style="width: 35px; height: 35px;">${event.clientAvatar}</div>
                        <div>
                            <p style="color: white; font-weight: 600;">${escapeHtml(event.client)}</p>
                        </div>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                        <p style="color: white;"><i class="fas fa-users"></i> ${event.attendees} attendees</p>
                        <p style="color: white;"><i class="fas fa-clock"></i> ${event.hours} hours</p>
                        <p style="color: var(--success); font-weight: 600;"><i class="fas fa-coins"></i> ${event.payment} Coins</p>
                    </div>
                </div>
                
                <div class="event-actions">
                    <button class="btn btn-primary" onclick="viewOrganiserEventDetails(${event.id})">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                    <button class="btn btn-outline" onclick="contactClientForEvent(${event.id})">
                        <i class="fas fa-comments"></i> Chat
                    </button>
                    ${event.status === 'completed' || event.status === 'worked' ? `
                        <button class="btn btn-outline" onclick="viewEventSummary(${event.id})">
                            <i class="fas fa-chart-bar"></i> Summary
                        </button>
                    ` : event.status === 'ongoing' || event.status === 'accepted' ? `
                        <button class="btn btn-warning" onclick="markEventCompleted(${event.id})">
                            <i class="fas fa-check-circle"></i> Mark Completed
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

function viewOrganiserEventDetails(eventId) {
    const event = organiserEvents.find(e => e.id === eventId);
    if (!event) return;
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <div style="position: sticky; top: 0; background: transparent; padding: 0 0 20px 0; border-bottom: 1px solid var(--glass-border); display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0;">📋 Event Details</h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 20px 0;">
                <h2 style="color: white; margin-bottom: 10px;">${escapeHtml(event.title)}</h2>
                <span class="event-status" style="background: ${event.statusColor}20; color: ${event.statusColor}; display: inline-block; margin-bottom: 20px;">
                    ${getStatusText(event.status)}
                </span>
                
                <div style="display: grid; gap: 15px;">
                    <div style="background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 12px;">
                        <h4 style="color: white; margin-bottom: 1rem;">Event Information</h4>
                        <div style="display: grid; gap: 10px;">
                            <p style="color: rgba(255,255,255,0.9);"><i class="fas fa-calendar" style="width: 25px;"></i> Date: ${event.date}</p>
                            <p style="color: rgba(255,255,255,0.9);"><i class="fas fa-clock" style="width: 25px;"></i> Time: ${event.time}</p>
                            <p style="color: rgba(255,255,255,0.9);"><i class="fas fa-map-marker-alt" style="width: 25px;"></i> Location: ${escapeHtml(event.location)}</p>
                            <p style="color: rgba(255,255,255,0.9);"><i class="fas fa-users" style="width: 25px;"></i> Expected Attendees: ${event.attendees}</p>
                        </div>
                    </div>
                    
                    <div style="background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 12px;">
                        <h4 style="color: white; margin-bottom: 1rem;">Client Information</h4>
                        <div style="display: flex; align-items: center; gap: 15px;">
                            <div class="user-avatar-mini" style="width: 50px; height: 50px; font-size: 1.2rem;">${event.clientAvatar}</div>
                            <div>
                                <p style="color: white; font-weight: 600;">${escapeHtml(event.client)}</p>
                                <button class="btn btn-outline btn-sm" onclick="contactClientForEvent(${event.id})">
                                    <i class="fas fa-comments"></i> Message
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <div style="background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 12px;">
                        <h4 style="color: white; margin-bottom: 1rem;">Requirements & Notes</h4>
                        <p style="color: rgba(255,255,255,0.9); margin-bottom: 1rem;">${escapeHtml(event.requirements)}</p>
                        ${event.notes ? `
                            <div style="background: rgba(245, 158, 11, 0.1); padding: 1rem; border-radius: 8px; border-left: 3px solid #f59e0b;">
                                <p style="color: #f59e0b; margin-bottom: 5px;"><i class="fas fa-sticky-note"></i> Notes:</p>
                                <p style="color: white;">${escapeHtml(event.notes)}</p>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div style="background: rgba(16, 185, 129, 0.1); padding: 1.5rem; border-radius: 12px;">
                        <h4 style="color: white; margin-bottom: 1rem;">Payment Details</h4>
                        <div style="display: flex; justify-content: space-between;">
                            <span style="color: rgba(255,255,255,0.8);">Amount:</span>
                            <span style="color: var(--success); font-weight: 700; font-size: 1.2rem;">${event.payment} Coins</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-top: 5px;">
                            <span style="color: rgba(255,255,255,0.8);">Duration:</span>
                            <span style="color: white;">${event.hours} hours</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-top: 5px;">
                            <span style="color: rgba(255,255,255,0.8);">Hourly Rate:</span>
                            <span style="color: white;">${Math.round(event.payment / event.hours)} Coins/hour</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function contactClientForEvent(eventId) {
    const event = organiserEvents.find(e => e.id === eventId);
    if (!event) return;
    
    showToast(`Opening chat with ${event.client}...`, 'info');
    showSection('chat');
}

async function markEventCompleted(eventId) {
    if (!confirm('Mark this event as completed? This will release your payment.')) return;
    
    try {
        await markEventCompletedAPI(eventId);
        
        loadOrganiserEvents();
        loadEarnings();
        loadOrganiserTransactions();
        
    } catch (error) {
        console.error('Error completing event:', error);
    }
}

function viewEventSummary(eventId) {
    const event = organiserEvents.find(e => e.id === eventId);
    if (!event) return;
    
    showToast('Loading event summary...', 'info');
}

function filterMyEvents(filter) {
    loadOrganiserEvents(filter);
}