// ========== API CONFIGURATION ==========
const API_BASE_URL = 'http://localhost:8000/api'; // تأكد من تغيير الرابط حسب إعدادات الخادم

// ========== API HELPER FUNCTIONS ==========
async function apiRequest(endpoint, method = 'GET', data = null, requiresAuth = false) {
    const url = `${API_BASE_URL}/${endpoint}`;
    const headers = {
        'Content-Type': 'application/json',
    };
    
    // Add authorization token if required
    if (requiresAuth) {
        const token = localStorage.getItem('access_token');
        if (!token) {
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

// ========== GLOBAL TOGGLE / UTILS ==========
function togglePassword(id, icon) {
    const input = document.getElementById(id);
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.replace('fa-eye-slash', 'fa-eye');
    }
}

// ========== TAB SWITCHING (login / register) ==========
function switchAuthTab(tab) {
    const tabs = document.querySelectorAll('.auth-tab');
    const forms = document.querySelectorAll('.auth-form');
    tabs.forEach(t => t.classList.remove('active'));
    forms.forEach(f => f.classList.remove('active'));
    
    if (tab === 'login') {
        tabs[0].classList.add('active');
        document.getElementById('loginForm').classList.add('active');
    } else {
        tabs[1].classList.add('active');
        document.getElementById('registerForm').classList.add('active');
        currentStep = 1;
        updateSteps();
        selectRoleStep('client');
        
        // إضافة هذا السطر لتحميل المهن
        loadProfessions();
    }
}

// ========== MULTI‑STEP REGISTER ==========
let currentStep = 1;
let registrationData = {
    role: 'client', // default role
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    password2: '',
    phone: '',
    date_of_birth: null
};

function updateSteps() {
    for (let i = 1; i <= 4; i++) {
        const panel = document.getElementById('step' + i);
        const indicator = document.getElementById('step' + i + 'Indicator');
        
        if (panel) {
            if (i === currentStep) {
                panel.classList.add('active');
                panel.style.display = 'block';
            } else {
                panel.classList.remove('active');
                panel.style.display = 'none';
            }
        }
        
        if (indicator) {
            indicator.classList.remove('active', 'completed');
            if (i === currentStep) {
                indicator.classList.add('active');
            } else if (i < currentStep) {
                indicator.classList.add('completed');
            }
        }
    }
}

async function nextStep() {
    console.log('Current step before validation:', currentStep);
    
    // Step 1 validation
    if (currentStep === 1) {
        const selectedRole = document.getElementById('selectedRoleStep').value;
        if (!selectedRole) {
            showToast('Please select a role', 'warning');
            return false;
        }
        
        // Save step 1 data
        registrationData.role = selectedRole === 'user' ? 'client' : 'provider';
        registrationData.profession = document.getElementById('professionStep')?.value || '';
        
        console.log('Step 1 validated, moving to step 2');
        currentStep++;
        updateSteps();
        return true;
    }
    
    // Step 2 validation
    if (currentStep === 2) {
        const fname = document.getElementById('step2FirstName').value.trim();
        const lname = document.getElementById('step2LastName').value.trim();
        
        if (!fname || !lname) {
            showToast('First and last name are required', 'warning');
            return false;
        }
        
        // Save step 2 data
        registrationData.first_name = fname;
        registrationData.last_name = lname;
        const age = document.getElementById('step2Age').value;
        
        if (age && age > 0) {
            // Calculate date of birth from age
            const currentYear = new Date().getFullYear();
            const birthYear = currentYear - parseInt(age);
            registrationData.date_of_birth = `${birthYear}-01-01`;
        }
        
        console.log('Step 2 validated, moving to step 3');
        currentStep++;
        updateSteps();
        return true;
    }
    
    // Step 3 validation and API call
    if (currentStep === 3) {
        const email = document.getElementById('step3Email').value.trim();
        const pwd = document.getElementById('step3Password').value;
        const conf = document.getElementById('step3Confirm').value;
        const terms = document.getElementById('step3Terms').checked;
        
        if (!email || !pwd || !conf) {
            showToast('Fill all fields', 'warning');
            return false;
        }
        
        if (pwd !== conf) {
            showToast('Passwords do not match', 'error');
            return false;
        }
        
        if (pwd.length < 6) {
            showToast('Password must be at least 6 characters', 'warning');
            return false;
        }
        
        if (!terms) {
            showToast('Accept terms', 'warning');
            return false;
        }
        
        // Save step 3 data
        registrationData.email = email;
        registrationData.password = pwd;
        registrationData.password2 = conf;
        
        // Get phone if exists
        const phone = document.getElementById('step3Phone')?.value || '';
        registrationData.phone = phone;
        
        console.log('Step 3 validated, sending registration request...');
        
        // Show loading indicator
        const nextBtn = event?.target?.closest('.navigation-buttons')?.querySelector('.btn-primary');
        if (nextBtn) {
            nextBtn.disabled = true;
            nextBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        }
        
        // Send registration request
        const success = await registerUserRequest();
        
        // Restore button
        if (nextBtn) {
            nextBtn.disabled = false;
            nextBtn.innerHTML = 'Suivant <i class="fas fa-arrow-right"></i>';
        }
        
        if (success) {
            console.log('Registration request successful, moving to step 4');
            currentStep++;
            updateSteps();
        } else {
            console.log('Registration request failed, staying on step 3');
        }
        
        return success;
    }
    
    if (currentStep === 4) {
        // Step 4 is handled by completeRegistration function
        return true;
    }
    
    return true;
}

// Register request function (step 1 of registration)
async function registerUserRequest() {
    try {
        const requestData = {
            email: registrationData.email,
            first_name: registrationData.first_name,
            last_name: registrationData.last_name,
            password: registrationData.password,
            password2: registrationData.password2,
            role: registrationData.role,  
            phone: registrationData.phone || '',
            date_of_birth: registrationData.date_of_birth || null,
            profession: registrationData.profession || ''  // ← تأكد من وجود هذا
        };
        
        
        console.log('Sending registration request:', {
            email: requestData.email,
            role: requestData.role,
            name: `${requestData.first_name} ${requestData.last_name}`
        });
        
        // Call register_request endpoint
        const result = await apiRequest('auth/register_request/', 'POST', requestData);
        
        console.log('Registration response:', result);
        
        if (result.message ) {
            showToast(result.message || 'Verification code sent to your email', 'success');
            registrationData.verified_email = result.email;
            return true;
        }
        
        return false;
        
    } catch (err) {
        console.error('Registration error:', err);
        showToast(err.message || 'Registration failed. Please try again.', 'error');
        return false;
    }
}



function prevStep() {
    if (currentStep > 1) {
        currentStep--;
        updateSteps();
    }
}

// Verification code focus handler (improved)
function moveFocus(current, maxIndex, nextIndex) {
    // Remove any non-digit characters
    current.value = current.value.replace(/[^\d]/g, '');
    
    if (current.value.length >= 1 && nextIndex < maxIndex) {
        const next = current.parentElement.children[nextIndex];
        if (next && next.focus) {
            next.focus();
        }
    }
}

// Handle paste for verification code
function handleCodePaste(e) {
    const pasteData = e.clipboardData.getData('text');
    const digits = pasteData.replace(/[^\d]/g, '').split('');
    const inputs = e.target.parentElement.children;
    
    for (let i = 0; i < inputs.length && i < digits.length; i++) {
        if (inputs[i].tagName === 'INPUT') {
            inputs[i].value = digits[i];
        }
    }
    
    // Focus on the last filled input
    const lastFilledIndex = Math.min(digits.length, inputs.length) - 1;
    if (inputs[lastFilledIndex] && inputs[lastFilledIndex].focus) {
        inputs[lastFilledIndex].focus();
    }
    
    e.preventDefault();
}

// Complete registration with verification
async function completeRegistration() {
    const inputs = document.querySelectorAll('#step4 .code-input');
    let code = '';
    inputs.forEach(i => code += i.value);
    
    if (code.length < 6) {
        showToast('Enter full 6-digit code', 'warning');
        return;
    }
    
    // Show loading
    const verifyBtn = document.querySelector('#step4 .btn-primary');
    const originalText = verifyBtn.innerHTML;
    verifyBtn.disabled = true;
    verifyBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';
    
    try {
        console.log('Verifying code for email:', registrationData.verified_email);
        
        // Verify the code
        const result = await apiRequest('auth/register_verify/', 'POST', {
            email: registrationData.verified_email,
            code: code
        });
        
        console.log('Verification response:', result);
        
        showToast(result.message || 'Account created and verified!', 'success');
        
        // Store tokens and user data
        if (result.access) {
            localStorage.setItem('access_token', result.access);
        }
        if (result.refresh) {
            localStorage.setItem('refresh_token', result.refresh);
        }
        if (result.user) {
            localStorage.setItem('user', JSON.stringify(result.user));
        }
        
        // Redirect based on role
        setTimeout(() => {
            const targetPage = result.user.role === 'provider' ? '../../Organizer page/index.html' : '../../Userpage/index.html';
            window.location.href = targetPage;
        }, 1500);
        
    } catch (err) {
        console.error('Verification error:', err);
        showToast(err.message || 'Verification failed. Please check your code.', 'error');
        
        // Restore button
        verifyBtn.disabled = false;
        verifyBtn.innerHTML = originalText;
    }
}

// Resend verification code
async function resendVerificationCode() {
    if (!registrationData.verified_email) {
        showToast('No email found. Please restart registration.', 'error');
        return;
    }
    
    try {
        showToast('Sending new code...', 'info');
        
        const result = await apiRequest('auth/resend_code/', 'POST', {
            email: registrationData.verified_email
        });
        
        if (result.message) {
            showToast(result.message, 'success');
            if (result.dev_code) {
                console.log('New verification code:', result.dev_code);
                showToast(`New code: ${result.dev_code}`, 'info');
            }
        }
    } catch (err) {
        console.error('Resend error:', err);
        showToast(err.message || 'Failed to resend code', 'error');
    }
}
// ========== ROLE SELECTION ==========
function selectRoleStep(role) {
    const userCard = document.getElementById('roleUserStep');
    const orgCard = document.getElementById('roleOrganiserStep');
    const organiserDiv = document.getElementById('organiserFieldsStep');
    const hiddenRole = document.getElementById('selectedRoleStep');
    
    if (userCard) userCard.classList.remove('selected');
    if (orgCard) orgCard.classList.remove('selected');
    
    if (role === 'user') {
        if (userCard) userCard.classList.add('selected');
        if (organiserDiv) organiserDiv.style.display = 'none';
        if (hiddenRole) hiddenRole.value = 'client'; // Map to backend role
    } else {
        if (orgCard) orgCard.classList.add('selected');
        if (organiserDiv) organiserDiv.style.display = 'block';
        if (hiddenRole) hiddenRole.value = 'provider';
    }
}

// ========== LOGIN HANDLER ==========

async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showToast('Email and password are required', 'warning');
        return;
    }
    
    try {
        const result = await apiRequest('auth/login/', 'POST', { email, password });
        
        showToast('Login successful!', 'success');
        
        // Store tokens and user data
        if (result.access) {
            localStorage.setItem('access_token', result.access);
        }
        if (result.refresh) {
            localStorage.setItem('refresh_token', result.refresh);
        }
        if (result.user) {
            localStorage.setItem('user', JSON.stringify(result.user));
            // ← تأكد من تخزين role بشكل صحيح
            localStorage.setItem('user_role', result.user.role);
        }
        
        // Redirect based on role
        setTimeout(() => {
            const targetPage = result.user.role === 'provider' 
                ? '../../Organizer page/index.html' 
                : '../../Userpage/index.html';
            window.location.href = targetPage;
        }, 1000);
        
    } catch (err) {
        showToast(err.message, 'error');
    }
}


// ========== TOAST NOTIFICATION ==========
function showToast(msg, type = 'info') {
    const toast = document.createElement('div');
    toast.style.cssText = `position:fixed; top:20px; right:20px; padding:1rem 1.8rem; background:white; border-left:6px solid ${
        type === 'success' ? '#10b981' : (type === 'error' ? '#ef4444' : '#f59e0b')
    }; border-radius:12px; box-shadow:0 15px 30px rgba(0,0,0,0.2); z-index:3000; font-weight:500; display:flex; align-items:center; gap:10px;`;
    
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle')}" style="color:${
        type === 'success' ? '#10b981' : (type === 'error' ? '#ef4444' : '#f59e0b')
    };"></i> ${msg}`;
    
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
}

// ========== FORGOT PASSWORD MODAL ==========
let resetEmail = '';
let resetVerificationToken = '';

function openResetModal(event) {
    if (event) event.preventDefault();
    document.getElementById('resetModal').classList.add('active');
    
    // Reset to step 1
    document.getElementById('resetStep1').classList.add('active');
    document.getElementById('resetStep2').classList.remove('active');
    
    // Clear fields
    document.getElementById('resetEmail').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmNewPassword').value = '';
    document.querySelectorAll('#resetStep2 .code-input').forEach(input => input.value = '');
    
    resetEmail = '';
    resetVerificationToken = '';
}

function closeResetModal() {
    document.getElementById('resetModal').classList.remove('active');
}

async function sendResetCode() {
    const email = document.getElementById('resetEmail').value.trim();
    
    if (!email) {
        showToast('Please enter your email', 'warning');
        return;
    }
    
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        showToast('Enter a valid email', 'error');
        return;
    }
    
    try {
        const result = await apiRequest('auth/password_reset_request/', 'POST', { email });
        
        resetEmail = email;
        showToast(result.message || 'Verification code sent to your email', 'success');
        
        // Move to step 2
        document.getElementById('resetStep1').classList.remove('active');
        document.getElementById('resetStep2').classList.add('active');
        
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function resetPassword() {
    // Get code from inputs
    const codeInputs = document.querySelectorAll('#resetStep2 .code-input');
    let code = '';
    codeInputs.forEach(input => code += input.value);
    
    const newPass = document.getElementById('newPassword').value;
    const confirmPass = document.getElementById('confirmNewPassword').value;
    
    if (code.length < 6) {
        showToast('Enter the full 6-digit code', 'warning');
        return;
    }
    
    if (!newPass || !confirmPass) {
        showToast('Enter new password', 'warning');
        return;
    }
    
    if (newPass !== confirmPass) {
        showToast('Passwords do not match', 'error');
        return;
    }
    
    if (newPass.length < 6) {
        showToast('Password must be at least 6 characters', 'warning');
        return;
    }
    
    try {
        // First, verify the code
        const verifyResult = await apiRequest('auth/password_reset_verify/', 'POST', {
            email: resetEmail,
            code: code
        });
        
        if (verifyResult.verification_token) {
            resetVerificationToken = verifyResult.verification_token;
            
            // Then, confirm the password reset
            const confirmResult = await apiRequest('auth/password_reset_confirm/', 'POST', {
                email: resetEmail,
                verification_token: resetVerificationToken,
                new_password: newPass,
                confirm_password: confirmPass
            });
            
            showToast(confirmResult.message || 'Password reset successfully!', 'success');
            closeResetModal();
        }
        
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ========== LOGOUT FUNCTION ==========
async function handleLogout() {
    const refreshToken = localStorage.getItem('refresh_token');
    
    if (refreshToken) {
        try {
            await apiRequest('auth/logout/', 'POST', { refresh: refreshToken }, true);
        } catch (err) {
            console.error('Logout error:', err);
        }
    }
    
    // Clear local storage
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    
    // Redirect to login page
    window.location.href = '../Auth page/index.html';
}

// ========== CHECK AUTHENTICATION ==========
function isAuthenticated() {
    const token = localStorage.getItem('access_token');
    return !!token;
}

// Redirect to login if not authenticated
function requireAuth() {
    if (!isAuthenticated()) {
        window.location.href = '../Auth page/index.html';
        return false;
    }
    return true;
}

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', () => {
    // Set default role to 'client'
    selectRoleStep('client');
    updateSteps();
    
    // Check if we're on a protected page
    const currentPage = window.location.pathname;
    const protectedPages = ['Organizer page', 'Userpage'];
    
    // If on protected page and not authenticated, redirect to login
    if (protectedPages.some(page => currentPage.includes(page))) {
        requireAuth();
    }
    
    // Auto-fill code handler for development (optional)
    const codeInputs = document.querySelectorAll('.code-input');
    codeInputs.forEach((input, index) => {
        input.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                if (input.parentElement.parentElement.id === 'step4') {
                    completeRegistration();
                } else if (input.parentElement.parentElement.id === 'resetStep2') {
                    resetPassword();
                }
            }
        });
    });
});

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('resetModal');
    if (event.target === modal) {
        closeResetModal();
    }
};
// ========== FETCH SERVICES FROM BACKEND ==========
async function fetchServices() {
    try {
        // استخدام endpoint عام (لا يتطلب توثيق)
        const response = await fetch(`${API_BASE_URL}/services/`);
        if (!response.ok) {
            throw new Error('Failed to fetch services');
        }
        const services = await response.json();
        return services;
    } catch (error) {
        console.error('Error fetching services:', error);
        // في حالة الخطأ، نرجع قائمة افتراضية
        return [
            { id: 1, name: 'Photographer', icon: 'fa-camera' },
            { id: 2, name: 'Videographer', icon: 'fa-video' },
            { id: 3, name: 'Host', icon: 'fa-microphone' },
            { id: 4, name: 'Caterer', icon: 'fa-utensils' },
            { id: 5, name: 'Decorator', icon: 'fa-palette' },
            { id: 6, name: 'Makeup Artist', icon: 'fa-brush' },
            { id: 7, name: 'Sound Engineer', icon: 'fa-music' }
        ];
    }
}

// في script.js، ضمن دالة loadProfessions
async function loadProfessions() {
    const professionSelect = document.getElementById('professionStep');
    if (!professionSelect) return;
    
    try {
        const services = await fetchServices();
        
        if (services && services.length > 0) {
            // تأكد من أن الخيارات تحتوي على أسماء الخدمات كما هي في قاعدة البيانات
            professionSelect.innerHTML = '<option value="">Select your profession</option>';
            
            services.forEach(service => {
                const option = document.createElement('option');
                // استخدم اسم الخدمة مباشرة
                option.value = service.name;
                option.textContent = service.name;
                professionSelect.appendChild(option);
            });
            
            console.log('Professions loaded:', services.map(s => s.name));
        } else {
            professionSelect.innerHTML = '<option value="">No professions available</option>';
        }
    } catch (error) {
        console.error('Error loading professions:', error);
        professionSelect.innerHTML = '<option value="">Error loading professions</option>';
    }
}
// ========== UPDATE selectRoleStep TO LOAD PROFESSIONS ==========
// استبدال دالة selectRoleStep الحالية بهذه النسخة المحدثة
window.selectRoleStep = function(role) {
    const userCard = document.getElementById('roleUserStep');
    const orgCard = document.getElementById('roleOrganiserStep');
    const organiserDiv = document.getElementById('organiserFieldsStep');
    const hiddenRole = document.getElementById('selectedRoleStep');
    
    if (userCard) userCard.classList.remove('selected');
    if (orgCard) orgCard.classList.remove('selected');
    
    if (role === 'user') {
        if (userCard) userCard.classList.add('selected');
        if (organiserDiv) organiserDiv.style.display = 'none';
        if (hiddenRole) hiddenRole.value = 'client';
    } else {
        if (orgCard) orgCard.classList.add('selected');
        if (organiserDiv) organiserDiv.style.display = 'block';
        if (hiddenRole) hiddenRole.value = 'provider';
        
        loadProfessions();
    }
}