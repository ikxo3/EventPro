// ==================== FORMS.JS - CONNECTED TO BACKEND ====================

let formFields = [];
let editingFormId = null;

// Load forms
async function loadForms() {
    const container = document.getElementById('formsList');
    if (!container) return;
    
    await fetchForms();
    
    if (forms.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 2rem;">No forms yet. Create your first form!</p>';
        return;
    }
    
    container.innerHTML = forms.map(form => `
        <div class="event-card" style="margin-bottom: 1rem;">
            <div class="event-body">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <h3>${form.title}</h3>
                    <span class="event-status" style="background: ${getFormStatusColor(form)}20; color: ${getFormStatusColor(form)};">
                        ${formResponses[form.id]?.length || 0}/${form.maxResponses || '∞'}
                    </span>
                </div>
                <p style="color: rgba(255,255,255,0.7); margin: 0.5rem 0;">Event: ${form.event}</p>
                <p style="color: rgba(255,255,255,0.7);">Fields: ${form.fields?.length || 0}</p>
                ${form.description ? `<p style="color: rgba(255,255,255,0.5); font-size: 0.9rem;">${form.description}</p>` : ''}
                <p style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">Created: ${form.createdAt || 'N/A'}</p>
                <div style="display: flex; gap: 10px; margin-top: 1rem; flex-wrap: wrap;">
                    <button class="btn btn-primary" onclick="viewFormResponses(${form.id})">
                        <i class="fas fa-users"></i> View (${formResponses[form.id]?.length || 0})
                    </button>
                    <button class="btn btn-outline" onclick="editForm(${form.id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-outline" onclick="generateFormLink(${form.id})">
                        <i class="fas fa-link"></i> Get Link
                    </button>
                    <button class="btn btn-outline" onclick="exportForm(${form.id})">
                        <i class="fas fa-download"></i> Export
                    </button>
                    <button class="btn btn-danger" onclick="deleteForm(${form.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function getFormStatusColor(form) {
    const responses = formResponses[form.id]?.length || 0;
    const max = form.maxResponses === 'Unlimited' ? Infinity : parseInt(form.maxResponses);
    if (responses >= max) return '#ef4444';
    if (responses >= max * 0.8) return '#f59e0b';
    return '#10b981';
}

async function showCreateForm() {
    const modal = document.getElementById('createFormModal');
    if (!modal) return;
    
    formFields = [];
    editingFormId = null;
    
    const form = document.getElementById('createForm');
    if (form) form.reset();
    
    const formFieldsContainer = document.getElementById('formFields');
    if (formFieldsContainer) {
        formFieldsContainer.innerHTML = '';
    }
    
    addFormField();
    
    const modalTitle = document.querySelector('#createFormModal h3');
    if (modalTitle) modalTitle.textContent = 'Create New Form';
    
    await loadEventsForSelect();
    
    modal.style.display = 'flex';
    modal.classList.add('active');
}

async function loadEventsForSelect() {
    const eventSelect = document.getElementById('formEvent');
    if (eventSelect) {
        await fetchEvents();
        eventSelect.innerHTML = '<option value="">Select event</option>' + 
            events.map(e => `<option value="${e.id}">${e.title}</option>`).join('');
    }
    
    const certEventSelect = document.getElementById('eventSelect');
    if (certEventSelect) {
        certEventSelect.innerHTML = '<option value="">Select Event</option>' + 
            events.map(e => `<option value="${e.title}">${e.title}</option>`).join('');
    }
}

function renderFormFields() {
    const container = document.getElementById('formFields');
    if (!container) return;
    
    if (formFields.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 20px;">Click "Add Field" to start building your form</p>';
        return;
    }
    
    container.innerHTML = formFields.map((field, index) => createFormFieldHTML(field, index)).join('');
}

function createFormFieldHTML(field, index) {
    return `
        <div class="form-field" data-field-index="${index}" style="margin-bottom: 1rem; padding: 1rem; border: 2px solid rgba(255,255,255,0.2); border-radius: 8px; background: rgba(255,255,255,0.05);">
            <div style="display: flex; gap: 10px; margin-bottom: 10px;">
                <input type="text" class="form-control" placeholder="Field Label" style="flex: 2;" 
                       value="${field.label || ''}" onchange="updateField(${index}, 'label', this.value)" required>
                <select class="form-control" style="flex: 1;" onchange="updateField(${index}, 'type', this.value); toggleFieldOptions(${index}, this.value)">
                    <option value="text" ${field.type === 'text' ? 'selected' : ''}>Short Text</option>
                    <option value="email" ${field.type === 'email' ? 'selected' : ''}>Email</option>
                    <option value="number" ${field.type === 'number' ? 'selected' : ''}>Number</option>
                    <option value="tel" ${field.type === 'tel' ? 'selected' : ''}>Phone</option>
                    <option value="date" ${field.type === 'date' ? 'selected' : ''}>Date</option>
                    <option value="select" ${field.type === 'select' ? 'selected' : ''}>Dropdown</option>
                    <option value="checkbox" ${field.type === 'checkbox' ? 'selected' : ''}>Checkbox</option>
                    <option value="radio" ${field.type === 'radio' ? 'selected' : ''}>Radio</option>
                    <option value="textarea" ${field.type === 'textarea' ? 'selected' : ''}>Paragraph</option>
                </select>
                <button type="button" class="btn btn-danger" onclick="removeFormField(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <div style="display: flex; gap: 20px; margin-bottom: 10px;">
                <label style="color: white;">
                    <input type="checkbox" ${field.required ? 'checked' : ''} onchange="updateField(${index}, 'required', this.checked)"> Required
                </label>
            </div>
            <div style="display: ${field.type === 'select' || field.type === 'radio' || field.type === 'checkbox' ? 'block' : 'none'}; margin-top: 10px; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px;" class="field-options-${index}">
                <label style="color: white;">Options (one per line)</label>
                <textarea class="form-control" rows="3" placeholder="Option 1&#10;Option 2&#10;Option 3" onchange="updateFieldOptions(${index}, this.value)">${field.options ? field.options.join('\n') : ''}</textarea>
            </div>
        </div>
    `;
}

function updateField(index, property, value) {
    if (!formFields[index]) {
        formFields[index] = {};
    }
    formFields[index][property] = value;
}

function updateFieldOptions(index, value) {
    const options = value.split('\n').map(opt => opt.trim()).filter(opt => opt);
    formFields[index].options = options;
}

function toggleFieldOptions(index, fieldType) {
    const optionsDiv = document.querySelector(`.field-options-${index}`);
    if (optionsDiv) {
        optionsDiv.style.display = (fieldType === 'select' || fieldType === 'radio' || fieldType === 'checkbox') ? 'block' : 'none';
    }
}

function addFormField() {
    formFields.push({
        label: `Field ${formFields.length + 1}`,
        type: 'text',
        required: false,
        options: []
    });
    renderFormFields();
}

function removeFormField(index) {
    formFields.splice(index, 1);
    renderFormFields();
}

async function editForm(formId) {
    const modal = document.getElementById('createFormModal');
    if (!modal) return;
    
    try {
        // جلب بيانات الفورم من API
        const formData = await apiRequest(`forms/${formId}/`, 'GET', null, true);
        console.log('Form data loaded:', formData);
        
        // مسح الحقول الموجودة
        formFields = [];
        
        const formFieldsContainer = document.getElementById('formFields');
        if (formFieldsContainer) {
            formFieldsContainer.innerHTML = '';
        }
        
        // تغيير عنوان المودال ونص الزر
        const modalTitle = document.querySelector('#createFormModal h3');
        if (modalTitle) modalTitle.textContent = 'Edit Form';
        
        const submitBtn = document.querySelector('#createForm button[type="submit"]');
        if (submitBtn) {
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Form';
        }
        
        // تعبئة البيانات الأساسية
        document.getElementById('formTitle').value = formData.title || '';
        document.getElementById('formDescription').value = formData.description || '';
        document.getElementById('formMaxResponses').value = formData.max_responses || '';
        
        // تعيين الحدث (مهم جداً للتعديل)
        const eventSelect = document.getElementById('formEvent');
        if (eventSelect && formData.event) {
            // تأكد من تحميل الأحداث أولاً
            await loadEventsForSelect();
            eventSelect.value = formData.event;
        }
        
        // تحميل الحقول
        if (formData.fields && formData.fields.length > 0) {
            formFields = formData.fields.map(field => ({
                id: field.id,
                label: field.label,
                type: field.field_type,
                required: field.is_required,
                options: field.options || []
            }));
        } else {
            formFields = [{
                label: 'Field 1',
                type: 'text',
                required: false,
                options: []
            }];
        }
        
        // عرض الحقول
        renderFormFields();
        
        // تخزين ID الفورم
        editingFormId = formId;
        
        // عرض المودال
        modal.style.display = 'flex';
        modal.classList.add('active');
        
    } catch (error) {
        console.error('Failed to load form:', error);
        showToast('Failed to load form data', 'error');
    }
}

async function saveNewForm(event) {
    event.preventDefault();
    event.stopPropagation();
    
    const title = document.getElementById('formTitle').value;
    const eventId = document.getElementById('formEvent').value;
    const description = document.getElementById('formDescription').value;
    const maxResponses = document.getElementById('formMaxResponses').value || null;
    
    if (!title) {
        showToast('Please enter form title', 'error');
        return;
    }
    
    if (!eventId) {
        showToast('Please select an event', 'error');
        return;
    }
    
    const validFields = formFields.filter(f => f.label && f.label.trim() !== '');
    
    if (validFields.length === 0) {
        showToast('Please add at least one field', 'error');
        return;
    }
    
    // تحضير البيانات - تأكد من استخدام field_type
    const fieldsData = validFields.map((field, index) => ({
        label: field.label,
        field_type: field.type,
        options: field.options || [],
        is_required: field.required || false,
        order_index: index
    }));
    
    // البيانات المرسلة - لا ترسل id في PUT (الـ serializer سيتعامل معه)
    const payload = {
        title: title,
        description: description,
        max_responses: maxResponses ? parseInt(maxResponses) : null,
        fields: fieldsData
    };
    
    // فقط أضف event عند الإنشاء، وليس عند التعديل
    if (!editingFormId) {
        payload.event = parseInt(eventId);
    }
    
    console.log('Sending payload:', payload);
    console.log('Editing mode:', editingFormId ? 'PUT' : 'POST');
    
    try {
        let response;
        
        if (editingFormId) {
            // للتعديل - استخدم PUT بدون event
            response = await apiRequest(`forms/${editingFormId}/`, 'PUT', payload, true);
            showToast('Form updated successfully!', 'success');
        } else {
            // للإنشاء - استخدم POST مع event
            response = await apiRequest('forms/', 'POST', payload, true);
            showToast('Form created successfully!', 'success');
        }
        
        console.log('Server response:', response);
        
        // تحديث البيانات
        await fetchForms();
        await loadForms();
        closeFormModal();
        
    } catch (error) {
        console.error('Error saving form:', error);
        showToast(error.message || 'Failed to save form', 'error');
    }
}
function closeFormModal() {
    const modal = document.getElementById('createFormModal');
    if (!modal) return;
    
    modal.style.display = 'none';
    modal.classList.remove('active');
    
    setTimeout(() => {
        formFields = [];
        editingFormId = null;
        
        const form = document.getElementById('createForm');
        if (form) form.reset();
        
        const formFieldsContainer = document.getElementById('formFields');
        if (formFieldsContainer) {
            formFieldsContainer.innerHTML = '';
        }
        
        // إعادة تعيين عنوان المودال ونص الزر
        const modalTitle = document.querySelector('#createFormModal h3');
        if (modalTitle) modalTitle.textContent = 'Create New Form';
        
        const submitBtn = document.querySelector('#createForm button[type="submit"]');
        if (submitBtn) {
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Create Form';
        }
        
        // إضافة حقل افتراضي واحد
        addFormField();
    }, 300);
}

// ==================== MODERN FORM RESPONSES VIEWER ====================

async function viewFormResponses(formId) {
    const form = forms.find(f => f.id === formId);
    if (!form) return;
    
    try {
        const responses = await apiRequest(`forms/${formId}/responses/`, 'GET', null, true);
        
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.style.display = 'flex';
        
        modal.innerHTML = `
            <div class="modal-content responses-modal-modern" style="max-width: 1000px; width: 95%; max-height: 85vh; overflow: hidden; display: flex; flex-direction: column; padding: 0;">
                <!-- Header -->
                <div class="responses-modal-header" style="position: sticky; top: 0; background: linear-gradient(135deg, #034091, #09997a); padding: 1.5rem 2rem; border-bottom: 1px solid rgba(255,255,255,0.2); z-index: 10;">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                        <div>
                            <h2 style="color: white; margin: 0; font-size: 1.5rem;">
                                <i class="fas fa-users" style="margin-right: 10px;"></i>
                                ${escapeHtml(form.title)}
                            </h2>
                            <p style="color: rgba(255,255,255,0.7); margin: 5px 0 0 0; font-size: 0.85rem;">
                                <i class="fas fa-calendar-alt"></i> Event: ${escapeHtml(form.event)} | 
                                <i class="fas fa-file-alt"></i> ${form.fields} fields |
                                <i class="fas fa-list"></i> ${responses.length} responses
                            </p>
                        </div>
                        <div style="display: flex; gap: 10px;">
                            <button class="btn btn-outline btn-sm" onclick="exportResponsesCSV(${form.id})" style="background: rgba(255,255,255,0.15);">
                                <i class="fas fa-download"></i> Export CSV
                            </button>
                            <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()" style="background: rgba(255,255,255,0.15);">
                                <i class="fas fa-times"></i> Close
                            </button>
                        </div>
                    </div>
                </div>
                
                <!-- Stats Cards -->
                <div style="padding: 1.5rem 2rem 0 2rem;">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
                        <div class="response-stat-card" style="background: rgba(16,185,129,0.1); border-radius: 16px; padding: 1rem; text-align: center; border: 1px solid rgba(16,185,129,0.2);">
                            <i class="fas fa-users" style="font-size: 1.5rem; color: #10b981;"></i>
                            <div style="font-size: 1.8rem; font-weight: 700; color: #10b981; margin-top: 5px;">${responses.length}</div>
                            <div style="font-size: 0.8rem; color: rgba(255,255,255,0.7);">Total Responses</div>
                        </div>
                        <div class="response-stat-card" style="background: rgba(59,130,246,0.1); border-radius: 16px; padding: 1rem; text-align: center; border: 1px solid rgba(59,130,246,0.2);">
                            <i class="fas fa-calendar-week" style="font-size: 1.5rem; color: #3b82f6;"></i>
                            <div style="font-size: 1.8rem; font-weight: 700; color: #3b82f6; margin-top: 5px;">${getRecentResponsesCount(responses)}</div>
                            <div style="font-size: 0.8rem; color: rgba(255,255,255,0.7);">Last 7 Days</div>
                        </div>
                        <div class="response-stat-card" style="background: rgba(245,158,11,0.1); border-radius: 16px; padding: 1rem; text-align: center; border: 1px solid rgba(245,158,11,0.2);">
                            <i class="fas fa-chart-line" style="font-size: 1.5rem; color: #f59e0b;"></i>
                            <div style="font-size: 1.8rem; font-weight: 700; color: #f59e0b; margin-top: 5px;">${responses.length}</div>
                            <div style="font-size: 0.8rem; color: rgba(255,255,255,0.7);">Conversion Rate</div>
                        </div>
                    </div>
                </div>
                
                <!-- Search and Filter Bar -->
                <div style="padding: 0 2rem 1rem 2rem;">
                    <div style="display: flex; gap: 1rem; flex-wrap: wrap; align-items: center; justify-content: space-between;">
                        <div style="flex: 1; min-width: 250px;">
                            <div class="search-input-wrapper" style="position: relative;">
                                <i class="fas fa-search" style="position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: rgba(255,255,255,0.5);"></i>
                                <input type="text" id="responseSearchInput" placeholder="Search by name or email..." 
                                       style="width: 100%; padding: 0.8rem 1rem 0.8rem 2.5rem; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); border-radius: 40px; color: white; outline: none;"
                                       onkeyup="filterResponses()">
                            </div>
                        </div>
                        <div style="display: flex; gap: 0.5rem;">
                            <button class="filter-chip active" data-filter="all" onclick="setResponseFilter('all')" style="padding: 0.5rem 1rem; border-radius: 30px; background: rgba(255,255,255,0.15); border: none; color: white; cursor: pointer; transition: all 0.3s;">All</button>
                            <button class="filter-chip" data-filter="recent" onclick="setResponseFilter('recent')" style="padding: 0.5rem 1rem; border-radius: 30px; background: rgba(255,255,255,0.1); border: none; color: rgba(255,255,255,0.7); cursor: pointer; transition: all 0.3s;">Recent</button>
                            <button class="filter-chip" data-filter="oldest" onclick="setResponseFilter('oldest')" style="padding: 0.5rem 1rem; border-radius: 30px; background: rgba(255,255,255,0.1); border: none; color: rgba(255,255,255,0.7); cursor: pointer; transition: all 0.3s;">Oldest</button>
                        </div>
                    </div>
                </div>
                
                <!-- Responses Cards Grid -->
                <div style="flex: 1; overflow-y: auto; padding: 0 2rem 2rem 2rem;">
                    <div id="responsesCardsGrid" class="responses-grid-modern" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 1.25rem;">
                        ${responses.length === 0 ? 
                            '<div style="grid-column: 1/-1; text-align: center; padding: 3rem;"><i class="fas fa-inbox" style="font-size: 3rem; color: rgba(255,255,255,0.3); margin-bottom: 1rem; display: block;"></i><p style="color: rgba(255,255,255,0.6);">No responses yet</p></div>' : 
                            responses.map((response, index) => createModernResponseCard(response, index)).join('')
                        }
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Store responses data for filtering
        window.currentResponses = responses;
        window.currentFormId = formId;
        
    } catch (error) {
        console.error('Error loading responses:', error);
        showToast('Failed to load responses', 'error');
    }
}

// Create modern response card
function createModernResponseCard(response, index) {
    // Extract name and email from response data
    let respondentName = response.respondent_name || 'Anonymous';
    let respondentEmail = response.respondent_email || '';
    
    // Try to get name from data fields if not directly available
    if (!respondentName || respondentName === 'Anonymous') {
        const nameField = response.data?.find(d => 
            d.field_label?.toLowerCase().includes('name') || 
            d.field_label?.toLowerCase().includes('full') ||
            d.field_label?.toLowerCase() === 'name'
        );
        if (nameField && nameField.value) respondentName = nameField.value;
    }
    
    if (!respondentEmail) {
        const emailField = response.data?.find(d => 
            d.field_label?.toLowerCase().includes('email')
        );
        if (emailField && emailField.value) respondentEmail = emailField.value;
    }
    
    const submittedDate = new Date(response.submitted_at);
    const now = new Date();
    const diffDays = Math.floor((now - submittedDate) / (1000 * 60 * 60 * 24));
    
    let timeAgo = '';
    if (diffDays === 0) timeAgo = 'Today';
    else if (diffDays === 1) timeAgo = 'Yesterday';
    else if (diffDays < 7) timeAgo = `${diffDays} days ago`;
    else timeAgo = submittedDate.toLocaleDateString();
    
    // Get initials for avatar
    const initials = respondentName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    
    // Generate gradient color based on index
    const gradients = [
        'linear-gradient(135deg, #667eea, #764ba2)',
        'linear-gradient(135deg, #f093fb, #f5576c)',
        'linear-gradient(135deg, #4facfe, #00f2fe)',
        'linear-gradient(135deg, #43e97b, #38f9d7)',
        'linear-gradient(135deg, #fa709a, #fee140)',
        'linear-gradieent(135deg, #a18cd1, #fbc2eb)'
    ];
    const avatarGradient = gradients[index % gradients.length];
    
    // Get additional fields (excluding name and email)
    const additionalFields = (response.data || []).filter(d => 
        !d.field_label?.toLowerCase().includes('name') && 
        !d.field_label?.toLowerCase().includes('email')
    ).slice(0, 3);
    
    return `
        <div class="response-card-modern" data-response-id="${response.id}" data-name="${respondentName.toLowerCase()}" data-email="${respondentEmail.toLowerCase()}" data-date="${response.submitted_at}" style="background: rgba(255,255,255,0.05); backdrop-filter: blur(10px); border-radius: 20px; overflow: hidden; border: 1px solid rgba(255,255,255,0.1); transition: all 0.3s ease; cursor: pointer;" onclick="viewResponseDetails(${JSON.stringify(response).replace(/"/g, '&quot;')})">
            <div style="padding: 1.25rem;">
                <!-- Header with avatar and name -->
                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 1rem;">
                    <div class="response-avatar" style="width: 50px; height: 50px; background: ${avatarGradient}; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 1.1rem; flex-shrink: 0;">
                        ${escapeHtml(initials)}
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <h4 style="color: white; margin: 0 0 3px 0; font-size: 1rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            ${escapeHtml(respondentName)}
                        </h4>
                        ${respondentEmail ? `<p style="color: rgba(255,255,255,0.6); margin: 0; font-size: 0.75rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            <i class="fas fa-envelope" style="font-size: 0.7rem; margin-right: 4px;"></i> ${escapeHtml(respondentEmail)}
                        </p>` : ''}
                    </div>
                    <div class="response-date-badge" style="background: rgba(255,255,255,0.1); padding: 0.3rem 0.8rem; border-radius: 30px; font-size: 0.7rem; color: rgba(255,255,255,0.7); white-space: nowrap;">
                        <i class="far fa-calendar-alt" style="margin-right: 4px;"></i> ${timeAgo}
                    </div>
                </div>
                
                <!-- Response Fields Preview -->
                <div style="margin-top: 0.75rem;">
                    ${additionalFields.map(field => `
                        <div style="display: flex; align-items: flex-start; gap: 8px; margin-bottom: 0.6rem; padding: 0.4rem 0; border-bottom: 1px dashed rgba(255,255,255,0.08);">
                            <i class="fas fa-tag" style="font-size: 0.7rem; color: #667eea; margin-top: 2px;"></i>
                            <div style="flex: 1; min-width: 0;">
                                <span style="font-size: 0.7rem; color: rgba(255,255,255,0.5); display: block;">${escapeHtml(field.field_label)}</span>
                                <span style="font-size: 0.85rem; color: white; word-break: break-word;">${escapeHtml(field.value) || '—'}</span>
                            </div>
                        </div>
                    `).join('')}
                    
                    ${additionalFields.length === 0 ? `
                        <div style="text-align: center; padding: 0.5rem; color: rgba(255,255,255,0.4); font-size: 0.8rem;">
                            <i class="fas fa-info-circle"></i> No additional fields
                        </div>
                    ` : ''}
                    
                    ${additionalFields.length >= 3 && (response.data?.length || 0) > 3 ? `
                        <div style="text-align: center; margin-top: 0.5rem;">
                            <span style="font-size: 0.7rem; color: #667eea;">+${(response.data?.length || 0) - 3} more fields</span>
                        </div>
                    ` : ''}
                </div>
                
                <!-- Action Buttons -->
                <div style="display: flex; gap: 8px; margin-top: 1rem; padding-top: 0.75rem; border-top: 1px solid rgba(255,255,255,0.08);">
                    <button class="btn btn-outline btn-sm" style="flex: 1; padding: 0.4rem; font-size: 0.7rem;" onclick="event.stopPropagation(); viewResponseDetails(${JSON.stringify(response).replace(/"/g, '&quot;')})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                    <button class="btn btn-outline btn-sm" style="padding: 0.4rem 0.8rem; font-size: 0.7rem;" onclick="event.stopPropagation(); copyResponseData(${response.id}, '${respondentName}')">
                        <i class="fas fa-copy"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}
// ==================== MODERN FORM RESPONSES VIEWER ====================

async function viewFormResponses(formId) {
    const form = forms.find(f => f.id === formId);
    if (!form) return;
    
    try {
        const responses = await apiRequest(`forms/${formId}/responses/`, 'GET', null, true);
        
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.style.display = 'flex';
        
        modal.innerHTML = `
            <div class="modal-content responses-modal-modern">
                <!-- Header -->
                <div class="responses-modal-header">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                        <div>
                            <h2 style="color: white; margin: 0; font-size: 1.5rem;">
                                <i class="fas fa-users" style="margin-right: 10px;"></i>
                                ${escapeHtml(form.title)}
                            </h2>
                            <p style="color: rgba(255,255,255,0.7); margin: 5px 0 0 0; font-size: 0.85rem;">
                                <i class="fas fa-calendar-alt"></i> Event: ${escapeHtml(form.event)} | 
                                <i class="fas fa-file-alt"></i> ${form.fields} fields |
                                <i class="fas fa-list"></i> ${responses.length} responses
                            </p>
                        </div>
                        <div style="display: flex; gap: 10px;">
                            <button class="btn btn-outline btn-sm" onclick="exportResponsesCSV(${form.id})">
                                <i class="fas fa-download"></i> Export CSV
                            </button>
                            <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                                <i class="fas fa-times"></i> Close
                            </button>
                        </div>
                    </div>
                </div>
                
                <!-- Stats Cards -->
                <div style="padding: 1.5rem 2rem 0 2rem;">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
                        <div class="response-stat-card">
                            <i class="fas fa-users" style="color: #10b981;"></i>
                            <div class="stat-number" style="color: #10b981;">${responses.length}</div>
                            <div class="stat-label">Total Responses</div>
                        </div>
                        <div class="response-stat-card">
                            <i class="fas fa-calendar-week" style="color: #3b82f6;"></i>
                            <div class="stat-number" style="color: #3b82f6;">${getRecentResponsesCount(responses)}</div>
                            <div class="stat-label">Last 7 Days</div>
                        </div>
                        <div class="response-stat-card">
                            <i class="fas fa-chart-line" style="color: #f59e0b;"></i>
                            <div class="stat-number" style="color: #f59e0b;">${responses.length}</div>
                            <div class="stat-label">Conversion Rate</div>
                        </div>
                    </div>
                </div>
                
                <!-- Search and Filter Bar -->
                <div style="padding: 0 2rem 1rem 2rem;">
                    <div style="display: flex; gap: 1rem; flex-wrap: wrap; align-items: center; justify-content: space-between;">
                        <div class="response-search-wrapper">
                            <i class="fas fa-search"></i>
                            <input type="text" id="responseSearchInput" class="response-search-input" placeholder="Search by name or email..." onkeyup="filterResponses()">
                        </div>
                        <div class="filter-chips">
                            <button class="filter-chip active" data-filter="all" onclick="setResponseFilter('all')">All</button>
                            <button class="filter-chip" data-filter="recent" onclick="setResponseFilter('recent')">Recent</button>
                            <button class="filter-chip" data-filter="oldest" onclick="setResponseFilter('oldest')">Oldest</button>
                        </div>
                    </div>
                </div>
                
                <!-- Responses Cards Grid -->
                <div style="flex: 1; overflow-y: auto; padding: 0 2rem 2rem 2rem;">
                    <div id="responsesCardsGrid" class="responses-grid-modern">
                        ${responses.length === 0 ? 
                            '<div class="responses-empty-state"><i class="fas fa-inbox"></i><p>No responses yet</p></div>' : 
                            responses.map((response, index) => createModernResponseCard(response, index)).join('')
                        }
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Store responses data for filtering
        window.currentResponses = responses;
        window.currentFormId = formId;
        
    } catch (error) {
        console.error('Error loading responses:', error);
        showToast('Failed to load responses', 'error');
    }
}

function createModernResponseCard(response, index) {
    let respondentName = response.respondent_name || 'Anonymous';
    let respondentEmail = response.respondent_email || '';
    
    if (!respondentName || respondentName === 'Anonymous') {
        const nameField = response.data?.find(d => 
            d.field_label?.toLowerCase().includes('name') || 
            d.field_label?.toLowerCase().includes('full') ||
            d.field_label?.toLowerCase() === 'name'
        );
        if (nameField && nameField.value) respondentName = nameField.value;
    }
    
    if (!respondentEmail) {
        const emailField = response.data?.find(d => 
            d.field_label?.toLowerCase().includes('email')
        );
        if (emailField && emailField.value) respondentEmail = emailField.value;
    }
    
    const submittedDate = new Date(response.submitted_at);
    const now = new Date();
    const diffDays = Math.floor((now - submittedDate) / (1000 * 60 * 60 * 24));
    
    let timeAgo = '';
    if (diffDays === 0) timeAgo = 'Today';
    else if (diffDays === 1) timeAgo = 'Yesterday';
    else if (diffDays < 7) timeAgo = `${diffDays} days ago`;
    else timeAgo = submittedDate.toLocaleDateString();
    
    const initials = respondentName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    
    const gradients = [
        'linear-gradient(135deg, #667eea, #764ba2)',
        'linear-gradient(135deg, #f093fb, #f5576c)',
        'linear-gradient(135deg, #4facfe, #00f2fe)',
        'linear-gradient(135deg, #43e97b, #38f9d7)',
        'linear-gradient(135deg, #fa709a, #fee140)',
        'linear-gradient(135deg, #a18cd1, #fbc2eb)'
    ];
    const avatarGradient = gradients[index % gradients.length];
    
    const additionalFields = (response.data || []).filter(d => 
        !d.field_label?.toLowerCase().includes('name') && 
        !d.field_label?.toLowerCase().includes('email')
    ).slice(0, 3);
    
    return `
        <div class="response-card-modern" data-response-id="${response.id}" data-name="${respondentName.toLowerCase()}" data-email="${respondentEmail.toLowerCase()}" data-date="${response.submitted_at}" onclick="viewResponseDetails(${JSON.stringify(response).replace(/"/g, '&quot;')})">
            <div class="response-card-content">
                <div class="response-header">
                    <div class="response-avatar" style="background: ${avatarGradient};">${escapeHtml(initials)}</div>
                    <div class="response-info">
                        <h4 class="response-name">${escapeHtml(respondentName)}</h4>
                        ${respondentEmail ? `<p class="response-email"><i class="fas fa-envelope"></i> ${escapeHtml(respondentEmail)}</p>` : ''}
                    </div>
                    <div class="response-date-badge">
                        <i class="far fa-calendar-alt"></i> ${timeAgo}
                    </div>
                </div>
                
                <div class="response-fields-preview">
                    ${additionalFields.map(field => `
                        <div class="response-field-item">
                            <i class="fas fa-tag"></i>
                            <div style="flex: 1; min-width: 0;">
                                <span class="response-field-label">${escapeHtml(field.field_label)}</span>
                                <span class="response-field-value">${escapeHtml(field.value) || '—'}</span>
                            </div>
                        </div>
                    `).join('')}
                    
                    ${additionalFields.length === 0 ? `
                        <div class="response-empty-fields">
                            <i class="fas fa-info-circle"></i> No additional fields
                        </div>
                    ` : ''}
                    
                    ${additionalFields.length >= 3 && (response.data?.length || 0) > 3 ? `
                        <div class="response-more-fields">
                            <span>+${(response.data?.length || 0) - 3} more fields</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="response-card-actions">
                    <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); viewResponseDetails(${JSON.stringify(response).replace(/"/g, '&quot;')})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); copyResponseData(${response.id}, '${respondentName}')">
                        <i class="fas fa-copy"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

function viewResponseDetails(response) {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.style.display = 'flex';
    
    const submittedDate = new Date(response.submitted_at);
    const formattedDate = submittedDate.toLocaleDateString('en-US', { 
        year: 'numeric', month: 'long', day: 'numeric', 
        hour: '2-digit', minute: '2-digit' 
    });
    
    const allFields = response.data || [];
    const respondentName = response.respondent_name || 'Anonymous';
    const respondentEmail = response.respondent_email || '';
    
    modal.innerHTML = `
        <div class="modal-content response-detail-modal">
            <div class="response-detail-header">
                <div class="response-detail-title">
                    <h3><i class="fas fa-user-check"></i> Response Details</h3>
                    <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()" style="background: rgba(255,255,255,0.2);">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <p class="response-detail-date">
                    <i class="far fa-calendar-alt"></i> Submitted: ${formattedDate}
                </p>
            </div>
            
            <div class="response-detail-body">
                <div class="respondent-info-card">
                    <div class="respondent-info-content">
                        <div class="respondent-avatar-large">
                            ${respondentName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                        <div class="respondent-details">
                            <h4>${escapeHtml(respondentName)}</h4>
                            ${respondentEmail ? `<p><i class="fas fa-envelope"></i> ${escapeHtml(respondentEmail)}</p>` : ''}
                        </div>
                    </div>
                </div>
                
                <div class="response-fields-section">
                    <h4 class="response-fields-title"><i class="fas fa-list-ul"></i> Submitted Information</h4>
                    <div class="response-fields-list">
                        ${allFields.map(field => `
                            <div class="response-field-detail">
                                <div class="response-field-detail-label">${escapeHtml(field.field_label)}</div>
                                <div class="response-field-detail-value ${!field.value ? 'empty' : ''}">
                                    ${escapeHtml(field.value) || '—'}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="response-detail-actions">
                    <button class="btn btn-primary" onclick="copyResponseData(${response.id}, '${respondentName}')">
                        <i class="fas fa-copy"></i> Copy Data
                    </button>
                    <button class="btn btn-outline" onclick="this.closest('.modal').remove()">
                        Close
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function getRecentResponsesCount(responses) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return responses.filter(r => new Date(r.submitted_at) >= sevenDaysAgo).length;
}

function setResponseFilter(filter) {
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.remove('active');
    });
    const activeChip = document.querySelector(`.filter-chip[data-filter="${filter}"]`);
    if (activeChip) {
        activeChip.classList.add('active');
    }
    filterResponses();
}

function filterResponses() {
    if (!window.currentResponses) return;
    
    const searchTerm = document.getElementById('responseSearchInput')?.value.toLowerCase() || '';
    const activeFilter = document.querySelector('.filter-chip.active')?.getAttribute('data-filter') || 'all';
    
    let filtered = [...window.currentResponses];
    
    if (searchTerm) {
        filtered = filtered.filter(r => {
            const name = r.respondent_name?.toLowerCase() || '';
            const email = r.respondent_email?.toLowerCase() || '';
            return name.includes(searchTerm) || email.includes(searchTerm);
        });
    }
    
    if (activeFilter === 'recent') {
        filtered.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
    } else if (activeFilter === 'oldest') {
        filtered.sort((a, b) => new Date(a.submitted_at) - new Date(b.submitted_at));
    } else {
        filtered.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
    }
    
    const grid = document.getElementById('responsesCardsGrid');
    if (grid) {
        if (filtered.length === 0) {
            grid.innerHTML = `
                <div class="responses-empty-state">
                    <i class="fas fa-search"></i>
                    <p>No matching responses found</p>
                </div>
            `;
        } else {
            grid.innerHTML = filtered.map((response, index) => createModernResponseCard(response, index)).join('');
        }
    }
}

function copyResponseData(responseId, respondentName) {
    const response = window.currentResponses?.find(r => r.id === responseId);
    if (!response) {
        showToast('Response not found', 'error');
        return;
    }
    
    let copyText = `Response from: ${respondentName}\n`;
    copyText += `Submitted: ${new Date(response.submitted_at).toLocaleString()}\n`;
    copyText += `\n--- Details ---\n`;
    
    if (response.data) {
        response.data.forEach(field => {
            copyText += `${field.field_label}: ${field.value || '—'}\n`;
        });
    }
    
    navigator.clipboard.writeText(copyText).then(() => {
        showToast('Response data copied to clipboard!', 'success');
    }).catch(() => {
        showToast('Failed to copy', 'error');
    });
}

// Export functions
window.viewFormResponses = viewFormResponses;
window.filterResponses = filterResponses;
window.setResponseFilter = setResponseFilter;
window.copyResponseData = copyResponseData;
window.viewResponseDetails = viewResponseDetails;
function createResponseCard(response) {
    return `
        <div style="padding: 15px; border-bottom: 1px solid rgba(255,255,255,0.1);">
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span style="font-weight: 600;">${response.respondent_name}</span>
                <span style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">${new Date(response.submitted_at).toLocaleString()}</span>
            </div>
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                ${response.data.map(d => `
                    <div>
                        <strong style="color: #667eea;">${d.field_label}:</strong>
                        <span style="color: white;"> ${d.value || '-'}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

async function exportResponsesCSV(formId) {
    try {
        const response = await apiRequest(`forms/${formId}/export-csv/`, 'GET', null, true);
        
        const blob = new Blob([response], { type: 'text/csv' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `form-${formId}-responses-${Date.now()}.csv`;
        link.click();
        
        showToast('Responses exported successfully!', 'success');
        
    } catch (error) {
        console.error('Error exporting responses:', error);
        showToast('Failed to export responses', 'error');
    }
}

async function generateFormLink(formId) {
    // منع الـ refresh بشكل صحيح
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    try {
        const response = await apiRequest(`forms/${formId}/generate-link/`, 'POST', {
            expires_in_days: 30,
            max_uses: 0,
            is_active: true
        }, true);
        
        const registrationUrl = response.registration_url;
        
        // إنشاء المودال
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.style.display = 'flex';
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100%';
        modal.style.height = '100%';
        modal.style.backgroundColor = 'rgba(0,0,0,0.7)';
        modal.style.zIndex = '10000';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px; width: 90%; background: linear-gradient(135deg, #034091, #09997a); border-radius: 24px; padding: 2rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); position: relative;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin: 0; color: white;">🔗 Form Registration Link</h3>
                    <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()" style="background: rgba(255,255,255,0.2); border: none; color: white; border-radius: 50%; width: 35px; height: 35px;">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <p style="color: rgba(255,255,255,0.8); margin-bottom: 15px;">Share this link for attendees to register:</p>
                <div style="background: rgba(0,0,0,0.3); padding: 1rem; border-radius: 12px; word-break: break-all; margin-bottom: 20px; border: 1px solid rgba(255,255,255,0.2);">
                    <code style="color: #10b981; font-size: 0.9rem; word-break: break-all;">${registrationUrl}</code>
                </div>
                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                    <button class="btn btn-primary" onclick="navigator.clipboard.writeText('${registrationUrl}'); showToast('Link copied to clipboard!', 'success');" style="flex: 1;">
                        <i class="fas fa-copy"></i> Copy Link
                    </button>
                    <button class="btn btn-outline" onclick="this.closest('.modal').remove()" style="flex: 1;">
                        Close
                    </button>
                </div>
            </div>
        `;
        
        // إغلاق المودال عند الضغط خارج المحتوى
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.remove();
            }
        });
        
        document.body.appendChild(modal);
        
    } catch (error) {
        console.error('Error generating link:', error);
        showToast(error.message || 'Failed to generate link', 'error');
    }
    
    return false;
}
async function exportForm(formId) {
    const form = forms.find(f => f.id === formId);
    if (!form) return;
    
    try {
        const response = await apiRequest(`forms/${formId}/`, 'GET', null, true);
        
        const dataStr = JSON.stringify(response, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', `form-${form.title}-${Date.now()}.json`);
        linkElement.click();
        
        showToast('Form exported successfully!', 'success');
        
    } catch (error) {
        console.error('Error exporting form:', error);
        showToast('Failed to export form', 'error');
    }
}

async function deleteForm(formId) {
    if (confirm('Are you sure you want to delete this form? This action cannot be undone.')) {
        try {
            await apiRequest(`forms/${formId}/`, 'DELETE', null, true);
            
            const index = forms.findIndex(f => f.id === formId);
            if (index !== -1) {
                const deletedForm = forms[index];
                forms.splice(index, 1);
                delete formResponses[formId];
                
                await loadForms();
                
                history.unshift({
                    date: new Date().toISOString().split('T')[0],
                    action: 'Form Deleted',
                    details: deletedForm.title,
                    status: 'Success'
                });
                
                showToast('Form deleted successfully!', 'success');
                if (typeof loadHistory === 'function') loadHistory();
            }
        } catch (error) {
            console.error('Error deleting form:', error);
            showToast(error.message || 'Failed to delete form', 'error');
        }
    }
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const formModal = document.getElementById('createFormModal');
        if (formModal && formModal.classList.contains('active')) {
            closeFormModal();
        }
    }
});

document.addEventListener('click', function(e) {
    const modal = document.getElementById('createFormModal');
    if (modal && modal.classList.contains('active')) {
        if (e.target === modal) {
            closeFormModal();
        }
    }
});

window.loadForms = loadForms;
window.showCreateForm = showCreateForm;
window.addFormField = addFormField;
window.removeFormField = removeFormField;
window.saveNewForm = saveNewForm;
window.viewFormResponses = viewFormResponses;
window.editForm = editForm;
window.deleteForm = deleteForm;
window.exportForm = exportForm;
window.exportResponsesCSV = exportResponsesCSV;
window.generateFormLink = generateFormLink;
window.updateField = updateField;
window.updateFieldOptions = updateFieldOptions;
window.toggleFieldOptions = toggleFieldOptions;