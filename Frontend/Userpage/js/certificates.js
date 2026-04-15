// ==================== CERTIFICATE DESIGNER FUNCTIONS ====================

// Certificate section HTML
const certificatesSectionHTML = `
    <div class="section-title">
        <h2>🎨 Mini Canva - Certificate Designer</h2>
    </div>

    <div class="certificate-designer">
        <div class="certificate-canvas">
            <div id="certificatePreview" class="certificate-preview">
                <img id="selectedTemplate" src="images/certificates/1.png" alt="Certificate Template">
                
                <div id="certText1" class="draggable-text" style="top: 30%; left: 50%; transform: translate(-50%, -50%); color: #000; font-size: 32px; font-weight: bold;">Certificate Title</div>
                <div id="certText2" class="draggable-text" style="top: 45%; left: 50%; transform: translate(-50%, -50%); color: #333; font-size: 28px; font-weight: 600;">Recipient Name</div>
                <div id="certText3" class="draggable-text" style="top: 60%; left: 50%; transform: translate(-50%, -50%); color: #666; font-size: 24px;">Event Name</div>
                <div id="certText4" class="draggable-text" style="top: 75%; left: 50%; transform: translate(-50%, -50%); color: #999; font-size: 18px;">Date</div>
            </div>
        </div>

        <div class="certificate-controls">
            <div style="margin-bottom: 25px;">
                <h3 style="margin-bottom: 15px;">📁 Templates</h3>
                <div class="template-selector">
                    <div class="template-item" onclick="selectTemplate(1)">
                        <img src="images/certificates/thumb1.jpg" alt="Template 1">
                        <div>1.png</div>
                    </div>
                    <div class="template-item" onclick="selectTemplate(2)">
                        <img src="images/certificates/thumb2.jpg" alt="Template 2">
                        <div>2.png</div>
                    </div>
                    <div class="template-item" onclick="selectTemplate(3)">
                        <img src="images/certificates/thumb3.jpg" alt="Template 3">
                        <div>3.png</div>
                    </div>
                    <div class="template-item" onclick="selectTemplate(4)">
                        <img src="images/certificates/thumb4.jpg" alt="Template 4">
                        <div>4.png</div>
                    </div>
                </div>
            </div>

            <div style="margin-bottom: 25px;">
                <h3 style="margin-bottom: 15px;">✏️ Text Elements</h3>
                
                <div style="background: white; border-radius: 10px; padding: 15px; margin-bottom: 10px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Title</label>
                    <input type="text" id="titleText" class="form-control" value="Certificate of Achievement" onchange="updateText('certText1', this.value)" style="margin-bottom: 10px;">
                    <div style="display: flex; gap: 5px;">
                        <input type="color" id="titleColor" value="#000000" onchange="changeTextColor('certText1', this.value)" style="width: 40px; height: 40px;">
                        <select id="titleFont" class="form-control" onchange="changeTextFont('certText1', this.value)" style="flex: 1;">
                            <option value="Inter">Inter</option>
                            <option value="Arial">Arial</option>
                            <option value="Times New Roman">Times New Roman</option>
                            <option value="Courier New">Courier New</option>
                        </select>
                        <input type="number" id="titleSize" value="32" min="12" max="72" onchange="changeTextSize('certText1', this.value)" style="width: 70px;">
                    </div>
                </div>

                <div style="background: white; border-radius: 10px; padding: 15px; margin-bottom: 10px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Recipient Name</label>
                    <input type="text" id="recipientText" class="form-control" value="John Doe" onchange="updateText('certText2', this.value)" style="margin-bottom: 10px;">
                    <div style="display: flex; gap: 5px;">
                        <input type="color" id="recipientColor" value="#333333" onchange="changeTextColor('certText2', this.value)" style="width: 40px; height: 40px;">
                        <select id="recipientFont" class="form-control" onchange="changeTextFont('certText2', this.value)" style="flex: 1;">
                            <option value="Inter">Inter</option>
                            <option value="Arial">Arial</option>
                            <option value="Times New Roman">Times New Roman</option>
                        </select>
                        <input type="number" id="recipientSize" value="28" min="12" max="72" onchange="changeTextSize('certText2', this.value)" style="width: 70px;">
                    </div>
                </div>

                <div style="background: white; border-radius: 10px; padding: 15px; margin-bottom: 10px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Event Name</label>
                    <select id="eventSelect" class="form-control" onchange="updateText('certText3', this.value)" style="margin-bottom: 10px;">
                        <option value="">Select Event</option>
                    </select>
                    <div style="display: flex; gap: 5px;">
                        <input type="color" id="eventColor" value="#666666" onchange="changeTextColor('certText3', this.value)" style="width: 40px; height: 40px;">
                        <input type="number" id="eventSize" value="24" min="12" max="72" onchange="changeTextSize('certText3', this.value)" style="width: 70px;">
                    </div>
                </div>

                <div style="background: white; border-radius: 10px; padding: 15px; margin-bottom: 10px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Date</label>
                    <input type="date" id="dateInput" class="form-control" onchange="updateDateText()" style="margin-bottom: 10px;">
                    <div style="display: flex; gap: 5px;">
                        <input type="color" id="dateColor" value="#999999" onchange="changeTextColor('certText4', this.value)" style="width: 40px; height: 40px;">
                        <input type="number" id="dateSize" value="18" min="12" max="72" onchange="changeTextSize('certText4', this.value)" style="width: 70px;">
                    </div>
                </div>
            </div>

            <div style="margin-bottom: 25px;">
                <h3 style="margin-bottom: 15px;">📝 Predefined Messages</h3>
                <select class="form-control" onchange="setPredefinedMessage(this.value)" style="margin-bottom: 10px;">
                    <option value="">Select Message Template</option>
                    <option value="Congratulations on your outstanding achievement!">🎉 Congratulations!</option>
                    <option value="In recognition of your excellent participation">🏆 Excellent Participation</option>
                    <option value="For successfully completing the program">✅ Successful Completion</option>
                    <option value="With great pleasure we present this certificate">📜 With Great Pleasure</option>
                </select>
            </div>

            <div style="display: grid; gap: 10px;">
                <button class="btn btn-primary" onclick="downloadCertificate()" style="padding: 15px;">
                    <i class="fas fa-download"></i> Download Certificate (PNG)
                </button>
                <button class="btn btn-outline" onclick="saveCertificate()">
                    <i class="fas fa-save"></i> Save to My Certificates
                </button>
                <button class="btn btn-outline" onclick="resetPositions()">
                    <i class="fas fa-undo"></i> Reset Text Positions
                </button>
            </div>
        </div>
    </div>

    <div style="margin-top: 30px;">
        <h3 style="color: white; margin-bottom: 20px;">📂 My Certificates</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;" id="certificatesGallery"></div>
    </div>
`;

// Initialize certificates section
document.addEventListener('DOMContentLoaded', function() {
    const certSection = document.getElementById('certificates');
    if (certSection) {
        certSection.innerHTML = certificatesSectionHTML;
    }
});

// Select template
function selectTemplate(templateNum) {
    currentTemplate = templateNum;
    
    const img = document.getElementById('selectedTemplate');
    img.src = `../images/templates/${templateNum}.png`;
    
    document.querySelectorAll('.template-item').forEach((item, index) => {
        if (index + 1 === templateNum) {
            item.style.borderColor = '#667eea';
            item.style.transform = 'scale(1.05)';
        } else {
            item.style.borderColor = 'transparent';
            item.style.transform = 'scale(1)';
        }
    });
    
    // تحميل القالب في المصمم المتطور أيضاً
    if (typeof loadTemplate === 'function') {
        loadTemplate(templateNum);
    }
}

// Update text content
function updateText(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = value || elementId.replace('certText', 'Text ');
    }
}

// Change text color
function changeTextColor(elementId, color) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.color = color;
    }
}

// Change text font
function changeTextFont(elementId, font) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.fontFamily = font;
    }
}

// Change text size
function changeTextSize(elementId, size) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.fontSize = size + 'px';
    }
}

// Update date text
function updateDateText() {
    const dateInput = document.getElementById('dateInput');
    if (dateInput && dateInput.value) {
        const date = new Date(dateInput.value);
        const formattedDate = date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        updateText('certText4', formattedDate);
    }
}

// Set predefined message
function setPredefinedMessage(message) {
    if (message) {
        updateText('certText1', message);
        document.getElementById('titleText').value = message;
    }
}

// Drag and Drop functionality
function initDragDrop() {
    const canvas = document.getElementById('certificatePreview');
    const draggables = document.querySelectorAll('.draggable-text');
    
    draggables.forEach(element => {
        element.addEventListener('mousedown', startDrag);
    });
    
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', stopDrag);
}

function startDrag(e) {
    draggingElement = e.target;
    if (!draggingElement.classList.contains('draggable-text')) return;
    
    const rect = draggingElement.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
    
    draggingElement.style.cursor = 'grabbing';
    e.preventDefault();
}

function drag(e) {
    if (!draggingElement) return;
    
    const canvas = document.getElementById('certificatePreview');
    const canvasRect = canvas.getBoundingClientRect();
    
    let newX = e.clientX - canvasRect.left - dragOffsetX;
    let newY = e.clientY - canvasRect.top - dragOffsetY;
    
    newX = Math.max(0, Math.min(newX, canvasRect.width - draggingElement.offsetWidth));
    newY = Math.max(0, Math.min(newY, canvasRect.height - draggingElement.offsetHeight));
    
    draggingElement.style.left = newX + 'px';
    draggingElement.style.top = newY + 'px';
    draggingElement.style.transform = 'none';
}

function stopDrag() {
    if (draggingElement) {
        draggingElement.style.cursor = 'move';
        draggingElement = null;
    }
}

// Reset positions
function resetPositions() {
    const positions = [
        { id: 'certText1', top: '30%', left: '50%' },
        { id: 'certText2', top: '45%', left: '50%' },
        { id: 'certText3', top: '60%', left: '50%' },
        { id: 'certText4', top: '75%', left: '50%' }
    ];
    
    positions.forEach(pos => {
        const element = document.getElementById(pos.id);
        if (element) {
            element.style.top = pos.top;
            element.style.left = pos.left;
            element.style.transform = 'translate(-50%, -50%)';
        }
    });
}

// Download certificate - updated
function downloadCertificate() {
    const canvas = document.getElementById('certificateCanvas');
    if (!canvas) {
        showToast('Certificate not found', 'error');
        return;
    }
    
    showToast('Generating certificate...', 'info');
    
    // Process external images first
    const images = canvas.querySelectorAll('img');
    const imagePromises = Array.from(images).map(img => {
        return new Promise((resolve) => {
            if (img.src.startsWith(window.location.origin) || img.src.startsWith('data:')) {
                resolve();
                return;
            }
            
            const corsImage = new Image();
            corsImage.crossOrigin = 'Anonymous';
            corsImage.onload = () => {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = corsImage.width;
                tempCanvas.height = corsImage.height;
                const ctx = tempCanvas.getContext('2d');
                ctx.drawImage(corsImage, 0, 0);
                img.src = tempCanvas.toDataURL('image/png');
                resolve();
            };
            corsImage.onerror = () => resolve();
            corsImage.src = img.src;
        });
    });
    
    Promise.all(imagePromises).then(async () => {
        try {
            const capturedCanvas = await html2canvas(canvas, {
                scale: 2,
                backgroundColor: null,
                logging: false,
                useCORS: true,
                allowTaint: false,
                windowWidth: canvas.scrollWidth,
                windowHeight: canvas.scrollHeight
            });
            
            const link = document.createElement('a');
            const template = currentTemplate || 1;
            link.download = `certificate-template-${template}-${Date.now()}.png`;
            link.href = capturedCanvas.toDataURL('image/png');
            link.click();
            
            const recipient = document.querySelector('#certText2')?.textContent || 'Recipient';
            if (typeof history !== 'undefined') {
                history.unshift({
                    date: new Date().toISOString().split('T')[0],
                    action: 'Certificate Downloaded',
                    details: `Certificate for ${recipient}`,
                    status: 'Success'
                });
                if (typeof loadHistory === 'function') loadHistory();
            }
            
            showToast('Certificate downloaded successfully!', 'success');
        } catch (error) {
            console.error('Error generating certificate:', error);
            showToast('Error generating certificate. Try using images from your computer instead of external URLs.', 'error');
        }
    }).catch(error => {
        console.error('Error processing images:', error);
        showToast('Error processing certificate images', 'error');
    });
}

// Save certificate - updated with CORS handling
function saveCertificate() {
    const canvas = document.getElementById('certificateCanvas');
    if (!canvas) {
        showToast('Certificate not found', 'error');
        return;
    }
    
    showToast('Saving certificate...', 'info');
    
    // Process external images first
    const images = canvas.querySelectorAll('img');
    const imagePromises = Array.from(images).map(img => {
        return new Promise((resolve) => {
            if (img.src.startsWith(window.location.origin) || img.src.startsWith('data:')) {
                resolve();
                return;
            }
            
            const corsImage = new Image();
            corsImage.crossOrigin = 'Anonymous';
            corsImage.onload = () => {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = corsImage.width;
                tempCanvas.height = corsImage.height;
                const ctx = tempCanvas.getContext('2d');
                ctx.drawImage(corsImage, 0, 0);
                img.src = tempCanvas.toDataURL('image/png');
                resolve();
            };
            corsImage.onerror = () => resolve();
            corsImage.src = img.src;
        });
    });
    
    Promise.all(imagePromises).then(async () => {
        try {
            const capturedCanvas = await html2canvas(canvas, {
                scale: 2,
                backgroundColor: null,
                logging: false,
                useCORS: true,
                allowTaint: false
            });
            
            const imageDataUrl = capturedCanvas.toDataURL('image/png');
            
            const certificateData = {
                id: certificates.length + 1,
                title: document.querySelector('#certText1')?.textContent || 'Certificate',
                recipient: document.querySelector('#certText2')?.textContent || 'Recipient',
                event: document.querySelector('#certText3')?.textContent || 'Event',
                date: new Date().toLocaleDateString(),
                template: currentTemplate || 1,
                imageData: imageDataUrl,
                createdAt: new Date().toISOString()
            };
            
            certificates.push(certificateData);
            loadCertificatesGallery();
            
            showToast('Certificate saved to gallery!', 'success');
        } catch (error) {
            console.error('Error saving certificate:', error);
            showToast('Error saving certificate', 'error');
        }
    });
}

// Load certificates gallery
function loadCertificatesGallery() {
    const gallery = document.getElementById('certificatesGallery');
    if (!gallery) return;
    
    if (certificates.length === 0) {
        gallery.innerHTML = '<p style="color: white; text-align: center;">No certificates yet</p>';
        return;
    }
    
    gallery.innerHTML = certificates.slice().reverse().map(cert => `
        <div style="background: white; border-radius: 15px; overflow: hidden; box-shadow: 0 5px 20px rgba(0,0,0,0.1);">
            <img src="${cert.imageData || 'images/certificates/thumb' + (cert.template || 1) + '.jpg'}" style="width: 100%; height: 150px; object-fit: cover;">
            <div style="padding: 15px;">
                <h4 style="margin-bottom: 5px;">${cert.title}</h4>
                <p style="color: #666; font-size: 0.9rem;">${cert.recipient}</p>
                <p style="color: #999; font-size: 0.8rem;">${cert.date}</p>
                <button class="btn btn-outline" style="width: 100%; margin-top: 10px;" onclick="viewSavedCertificate(${cert.id})">
                    <i class="fas fa-eye"></i> View
                </button>
            </div>
        </div>
    `).join('');
}

// View saved certificate
function viewSavedCertificate(certId) {
    const cert = certificates.find(c => c.id === certId);
    if (cert) {
        const modal = document.getElementById('certificateModal');
        const content = document.getElementById('certificateModalContent');
        
        content.innerHTML = `
            <div style="background: white; padding: 20px; border-radius: 15px;">
                <img src="${cert.imageData || 'images/certificates/' + (cert.template || 1) + '.png'}" style="width: 100%;">
                <div style="margin-top: 20px; text-align: center;">
                    <button class="btn btn-primary" onclick="downloadSavedCertificate(${cert.id})">
                        <i class="fas fa-download"></i> Download
                    </button>
                </div>
            </div>
        `;
        
        modal.style.display = 'flex';
    }
}

// Download saved certificate
function downloadSavedCertificate(certId) {
    const cert = certificates.find(c => c.id === certId);
    if (cert && cert.imageData) {
        const link = document.createElement('a');
        link.download = `certificate-${cert.recipient}-${cert.event}.png`;
        link.href = cert.imageData;
        link.click();
        showToast('Certificate downloaded!', 'success');
    }
}
// ==================== NEW FUNCTIONS FOR EVENT & PARTICIPIPANT INTEGRATION ====================

/**
 * Load active events (approved or completed) that the client has created
 */
async function loadActiveEventsForCertificates() {
    const container = document.getElementById('activeEventsList');
    if (!container) return;

    try {
        const allEvents = await apiRequest('events/', 'GET', null, true);
        
        // Filter events: only approved or completed (not pending or draft)
        const activeEvents = allEvents.filter(event => 
            event.status === 'approved' || event.status === 'completed' || event.status === 'finished'
        );

        if (activeEvents.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1/-1;">
                    <i class="fas fa-calendar-times"></i>
                    <p>No active or completed events to create certificates for.</p>
                </div>`;
            return;
        }

        container.innerHTML = activeEvents.map(event => `
            <div class="event-card" data-event-id="${event.id}" onclick="loadParticipantsForEvent(${event.id}, '${escapeHtml(event.title)}')">
                <div class="event-header">
                    <span><i class="fas ${getEventTypeIcon(event.category)}"></i> ${escapeHtml(event.category)}</span>
                    <span class="event-status" style="background: ${event.status === 'completed' ? '#10b98120' : '#667eea20'}; color: ${event.status === 'completed' ? '#10b981' : '#667eea'};">
                        ${event.status === 'completed' ? '✓ Completed' : '✓ Approved'}
                    </span>
                </div>
                <div class="event-body">
                    <h3>${escapeHtml(event.title)}</h3>
                    <div class="event-meta">
                        <span><i class="fas fa-calendar"></i> ${new Date(event.start_date).toLocaleDateString()}</span>
                        <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(event.location)}</span>
                    </div>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Failed to load active events:', error);
        container.innerHTML = '<div class="empty-state"><p>Error loading events</p></div>';
    }
}

/**
 * Load registered participants for a specific event
 * @param {number} eventId - Event ID
 * @param {string} eventTitle - Event title
 */
async function loadParticipantsForEvent(eventId, eventTitle) {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content participants-modal" style="max-width: 800px; max-height: 85vh; overflow-y: auto;">
            <div class="responses-modal-header" style="position: sticky; top: 0; background: linear-gradient(135deg, #034091, #09997a); padding: 1.5rem; z-index: 10;">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                    <div>
                        <h2 style="color: white; margin: 0;">
                            <i class="fas fa-users"></i> ${escapeHtml(eventTitle)}
                        </h2>
                        <p style="color: rgba(255,255,255,0.7); margin: 5px 0 0 0;">Select a participant to create a certificate for them</p>
                    </div>
                    <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
            <div style="padding: 1.5rem;">
                <div id="participantsListContainer" style="min-height: 200px; display: flex; justify-content: center; align-items: center;">
                    <i class="fas fa-spinner fa-spin"></i> Loading participants...
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    try {
        const forms = await apiRequest('forms/', 'GET', null, true);
        const eventForms = forms.filter(f => f.event === eventId || f.event_title === eventTitle);
        
        if (eventForms.length === 0) {
            document.getElementById('participantsListContainer').innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>No registration forms associated with this event.</p>
                </div>`;
            return;
        }

        let allResponses = [];
        for (const form of eventForms) {
            try {
                const responses = await apiRequest(`forms/${form.id}/responses/`, 'GET', null, true);
                allResponses = [...allResponses, ...responses];
            } catch (e) { console.warn(`No responses for form ${form.id}`); }
        }

        if (allResponses.length === 0) {
            document.getElementById('participantsListContainer').innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>No registered participants for this event.</p>
                </div>`;
            return;
        }

        document.getElementById('participantsListContainer').innerHTML = `
            <div class="participants-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem;">
                ${allResponses.map(response => {
                    let name = response.respondent_name;
                    let email = response.respondent_email;
                    
                    const nameField = response.data?.find(d => d.field_label?.toLowerCase().includes('name'));
                    if (nameField && nameField.value) name = nameField.value;
                    
                    const emailField = response.data?.find(d => d.field_label?.toLowerCase().includes('email'));
                    if (emailField && emailField.value) email = emailField.value;

                    return `
                        <div class="participant-card" style="background: rgba(255,255,255,0.05); border-radius: 16px; padding: 1rem; border: 1px solid rgba(255,255,255,0.1); cursor: pointer; transition: all 0.2s;" 
                             onclick="openCertificateDesignerForParticipant('${escapeHtml(name)}', '${escapeHtml(email)}', '${escapeHtml(eventTitle)}', ${eventId}, ${response.id})">
                            <div style="display: flex; align-items: center; gap: 1rem;">
                                <div class="response-avatar" style="width: 50px; height: 50px; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 1.2rem;">
                                    ${escapeHtml(name.charAt(0).toUpperCase())}
                                </div>
                                <div style="flex: 1;">
                                    <h4 style="color: white; margin: 0 0 5px 0;">${escapeHtml(name)}</h4>
                                    <p style="color: rgba(255,255,255,0.6); margin: 0; font-size: 0.8rem;"><i class="fas fa-envelope"></i> ${escapeHtml(email)}</p>
                                    <p style="color: rgba(255,255,255,0.4); margin: 5px 0 0 0; font-size: 0.7rem;">Registered: ${new Date(response.submitted_at).toLocaleDateString()}</p>
                                </div>
                                <i class="fas fa-chevron-right" style="color: rgba(255,255,255,0.4);"></i>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

    } catch (error) {
        console.error('Failed to load participants:', error);
        document.getElementById('participantsListContainer').innerHTML = '<div class="empty-state"><p>Error loading participants</p></div>';
    }
}

/**
 * Open certificate designer with participant data auto-filled
 */
function openCertificateDesignerForParticipant(participantName, participantEmail, eventTitle, eventId, responseId) {
    const participantsModal = document.querySelector('.participants-modal')?.closest('.modal');
    if (participantsModal) participantsModal.remove();

    showSection('certificates');
    
    setTimeout(() => {
        const recipientNameInput = document.getElementById('recipientText');
        const recipientNameElement = document.getElementById('certText2');
        const eventNameSelect = document.getElementById('eventSelect');
        const eventNameElement = document.getElementById('certText3');
        
        if (recipientNameInput) {
            recipientNameInput.value = participantName;
            if (recipientNameElement) recipientNameElement.textContent = participantName;
        }
        
        if (eventNameSelect) {
            const option = Array.from(eventNameSelect.options).find(opt => opt.text === eventTitle || opt.value === eventTitle);
            if (option) {
                eventNameSelect.value = option.value;
                if (eventNameElement) eventNameElement.textContent = option.text;
            } else if (eventNameElement) {
                eventNameElement.textContent = eventTitle;
            }
        } else if (eventNameElement) {
            eventNameElement.textContent = eventTitle;
        }
        
        const dateInput = document.getElementById('dateInput');
        if (dateInput) {
            dateInput.value = new Date().toISOString().split('T')[0];
            updateDateText();
        }
        
        showToast(`Data for ${participantName} loaded. You can now customize the certificate.`, 'success');
        
        window.currentParticipant = {
            name: participantName,
            email: participantEmail,
            eventTitle: eventTitle,
            eventId: eventId,
            responseId: responseId
        };
        
        addSendButtonToToolbar();
        
    }, 500);
}

/**
 * Add "Send Certificate" button to the designer toolbar
 */
function addSendButtonToToolbar() {
    const toolbar = document.querySelector('.canvas-toolbar');
    if (!toolbar) return;
    
    if (document.getElementById('sendCertificateBtn')) return;
    
    const sendBtn = document.createElement('button');
    sendBtn.id = 'sendCertificateBtn';
    sendBtn.className = 'btn btn-primary';
    sendBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
    sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Certificate';
    sendBtn.onclick = showSendConfirmationModal;
    
    toolbar.appendChild(sendBtn);
}

/**
 * Show confirmation modal before sending the certificate
 */
function showSendConfirmationModal() {
    if (!window.currentParticipant) {
        showToast('Please select a participant from the events list first', 'warning');
        return;
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 450px;">
            <div style="position: sticky; top: 0; background: #034091; padding: 0 0 15px 0; border-bottom: 1px solid rgba(255,255,255,0.2); display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; color: white;">
                    <i class="fas fa-paper-plane"></i> Send Certificate
                </h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 20px 0;">
                <div style="background: rgba(16, 185, 129, 0.1); padding: 15px; border-radius: 12px; margin-bottom: 20px; border: 1px solid rgba(16,185,129,0.3);">
                    <p style="color: white; margin-bottom: 5px;">
                        <strong>Recipient:</strong> ${escapeHtml(window.currentParticipant.name)}
                    </p>
                    <p style="color: white; margin-bottom: 0;">
                        <strong>Event:</strong> ${escapeHtml(window.currentParticipant.eventTitle)}
                    </p>
                </div>
                
                <div class="form-group">
                    <label style="color: white; display: flex; align-items: center; gap: 8px;">
                        <i class="fas fa-envelope"></i> Email Address
                    </label>
                    <input type="email" id="sendEmailInput" class="form-control" value="${escapeHtml(window.currentParticipant.email)}" placeholder="Enter email address">
                    <small style="color: rgba(255,255,255,0.6);">You can modify the email address if needed</small>
                </div>
                
                <div style="background: rgba(245, 158, 11, 0.1); padding: 12px; border-radius: 10px; margin-top: 15px;">
                    <p style="color: #f59e0b; font-size: 0.85rem; margin: 0;">
                        <i class="fas fa-info-circle"></i> 
                        The certificate will be saved to your gallery and sent as an image to the email address above.
                    </p>
                </div>
                
                <div style="display: flex; gap: 10px; margin-top: 25px;">
                    <button class="btn btn-success" style="flex: 1;" onclick="confirmSendCertificate()">
                        <i class="fas fa-check"></i> Confirm & Send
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

async function confirmSendCertificate() {
    console.log('=== SEND CERTIFICATE STARTED ===');
    console.log('Current template from window:', window.currentTemplate);
    
    const emailInput = document.getElementById('sendEmailInput');
    const targetEmail = emailInput ? emailInput.value.trim() : window.currentParticipant?.email;
    
    if (!targetEmail) {
        showToast('Please enter a valid email address', 'warning');
        return;
    }
    
    if (!window.currentParticipant) {
        showToast('No participant selected', 'warning');
        return;
    }
    
    const canvas = document.getElementById('certificateCanvas');
    if (!canvas) {
        showToast('Certificate not found', 'error');
        return;
    }
    
    // إغلاق مودال التأكيد
    const confirmModal = document.querySelector('.modal.active');
    if (confirmModal && confirmModal.querySelector('#sendEmailInput')) {
        confirmModal.remove();
    }
    
    showToast('Preparing certificate...', 'info');
    
    try {
        // مهم: التأكد من أن جميع الصور في الكانفاس هي Base64
        // هذا يمنع مشكلة CORS تماماً
        const allImages = canvas.querySelectorAll('img');
        for (const img of allImages) {
            if (img.src && !img.src.startsWith('data:')) {
                console.log('Converting external image to base64:', img.src);
                const base64 = await loadImageAsBase64(img.src);
                img.src = base64;
            }
        }
        
        // استخدام html2canvas مع الإعدادات الصحيحة
        const capturedCanvas = await html2canvas(canvas, {
            scale: 2,
            backgroundColor: '#ffffff',
            logging: false,
            useCORS: false,      // لا نحتاج CORS لأن الصور أصبحت Base64
            allowTaint: false,
            foreignObjectRendering: false
        });
        
        const blob = await new Promise(resolve => capturedCanvas.toBlob(resolve, 'image/png'));
        console.log('Canvas captured, blob size:', blob.size);
        
        const templateId = window.currentTemplate || 1;
        
        const formData = new FormData();
        formData.append('event_id', window.currentParticipant.eventId);
        formData.append('recipient_name', window.currentParticipant.name);
        formData.append('recipient_email', targetEmail);
        formData.append('response_id', window.currentParticipant.responseId || '');
        formData.append('certificate_image', blob, `certificate_${Date.now()}.png`);
        formData.append('template_id', templateId);
        
        console.log('Saving certificate with template_id:', templateId);
        
        const saveResponse = await fetch(`${API_BASE_URL}/certificates/save/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            },
            body: formData
        });
        
        const saveResult = await saveResponse.json();
        console.log('Save response:', saveResult);
        
        if (!saveResponse.ok) {
            throw new Error(saveResult.error || 'Failed to save certificate');
        }
        
        const certificateId = saveResult.certificate_id;
        console.log('Certificate saved with ID:', certificateId);
        
        showToast('Sending email...', 'info');
        
        const emailResponse = await fetch(`${API_BASE_URL}/certificates/send-email/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                recipient_email: targetEmail,
                recipient_name: window.currentParticipant.name,
                event_title: window.currentParticipant.eventTitle,
                certificate_id: certificateId
            })
        });
        
        const emailResult = await emailResponse.json();
        console.log('Email response:', emailResult);
        
        if (!emailResponse.ok) {
            console.error('Email send failed:', emailResult);
            showToast(`Certificate saved but email failed: ${emailResult.error || 'Unknown error'}`, 'warning');
        } else {
            showToast(`Certificate sent to ${targetEmail}`, 'success');
        }
        
        if (typeof loadCertificatesGallery === 'function') {
            await loadCertificatesGallery();
        }
        
        window.currentParticipant = null;
        
    } catch (error) {
        console.error('Error sending certificate:', error);
        showToast(error.message || 'Error sending certificate', 'error');
    }
}

// Override loadEventsForSelect to also load active events
const originalLoadEventsForSelect = window.loadEventsForSelect;
window.loadEventsForSelect = async function() {
    if (originalLoadEventsForSelect) await originalLoadEventsForSelect();
    
    const activeEventsList = document.getElementById('activeEventsList');
    if (activeEventsList) {
        await loadActiveEventsForCertificates();
    }
};

/**
 * Add Events tab to the certificates section UI
 */
function addEventsTabToCertificates() {
    const certificatesSection = document.getElementById('certificates');
    if (!certificatesSection) return;
    
    const designerPro = certificatesSection.querySelector('.certificate-designer-pro');
    if (!designerPro) return;
    
    const eventsParticipantsSection = document.createElement('div');
    eventsParticipantsSection.className = 'events-participants-section';
    eventsParticipantsSection.style.marginBottom = '30px';
    eventsParticipantsSection.innerHTML = `
        <div class="section-title" style="margin-bottom: 1rem;">
            <h2><i class="fas fa-calendar-check"></i> My Active Events</h2>
            <span class="view-all" style="font-size: 0.8rem;">Select an event to view participants</span>
        </div>
        <div id="activeEventsList" class="events-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
            <div style="text-align: center; padding: 2rem;"><i class="fas fa-spinner fa-spin"></i> Loading events...</div>
        </div>
        <hr style="border-color: rgba(255,255,255,0.1); margin: 1.5rem 0;">
        <div class="section-title" style="margin-bottom: 1rem;">
            <h2><i class="fas fa-palette"></i> Certificate Designer</h2>
            <span class="view-all">Design your certificate</span>
        </div>
    `;
    
    designerPro.parentNode.insertBefore(eventsParticipantsSection, designerPro);
    
    loadActiveEventsForCertificates();
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        if (document.getElementById('certificates')) {
            addEventsTabToCertificates();
        }
    }, 500);
});