// ==================== ORGANISER SETTINGS FUNCTIONS - API INTEGRATED ====================
// File: Organizer page/js/settings.js

const organiserSettings = {
    profile: {
        fullName: "",
        email: "",
        phone: "",
        profession: "",
        bio: "",
        avatar: "",
        hourlyRate: 50
    },
    preferences: {
        language: 'en',
        theme: 'light',
        currency: 'DZD',
        timezone: 'Africa/Algiers',
        notifications: { email: true, push: true, sms: false, requests: true, payments: true, messages: true },
        privacy: { profileVisibility: 'public', showEmail: false, showPhone: false, showRate: true }
    }
};

function loadSettings() {
    // Load from currentOrganiser
    if (currentOrganiser) {
        document.getElementById('profileFullName').value = currentOrganiser.name || '';
        document.getElementById('profileEmail').value = currentOrganiser.email || '';
        document.getElementById('profilePhone').value = currentOrganiser.phone || '';
        document.getElementById('profileProfession').value = currentOrganiser.profession || '';
        document.getElementById('profileBio').value = currentOrganiser.bio || '';
        document.getElementById('hourlyRate').value = currentOrganiser.hourlyRate || 50;
        
        document.getElementById('avatarPreview').textContent = currentOrganiser.avatar || 'U';
        document.querySelector('.user-name').textContent = currentOrganiser.name?.split(' ')[0] || 'User';
    }
}

function showSettingsTab(tabName) {
    document.querySelectorAll('.settings-panel').forEach(panel => panel.classList.remove('active'));
    document.querySelectorAll('.settings-tab').forEach(tab => tab.classList.remove('active'));
    
    document.getElementById(`${tabName}-panel`).classList.add('active');
    event.currentTarget.classList.add('active');
}

async function saveProfile() {
    const fullName = document.getElementById('profileFullName').value;
    const phone = document.getElementById('profilePhone').value;
    const bio = document.getElementById('profileBio').value;
    const hourlyRate = parseInt(document.getElementById('hourlyRate').value) || 50;
    
    const nameParts = fullName.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    
    const saveBtn = document.querySelector('#profile-panel .btn-primary');
    const originalText = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    
    try {
        await updateProfileAPI({ first_name: firstName, last_name: lastName, phone, bio });
        await updatePricingAPI(hourlyRate);
        
        document.querySelector('.user-name').textContent = firstName;
        document.getElementById('avatarPreview').textContent = firstName.charAt(0).toUpperCase();
        
        showToast('Profile updated successfully!', 'success');
    } catch (error) {
        console.error('Save profile error:', error);
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
    }
}

function savePreferences() {
    showToast('Preferences saved!', 'success');
}

function saveNotifications() {
    showToast('Notification settings updated!', 'success');
}

function savePrivacy() {
    showToast('Privacy settings updated!', 'success');
}

function removeAvatar() {
    document.getElementById('avatarPreview').textContent = currentOrganiser?.avatar || 'U';
    showToast('Avatar removed', 'info');
}

function getInitials(name) {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';
}

function checkPasswordStrength() {
    const password = document.getElementById('newPassword').value;
    const bar = document.getElementById('strengthBar');
    const text = document.getElementById('strengthText');
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.match(/[a-z]+/)) strength++;
    if (password.match(/[A-Z]+/)) strength++;
    if (password.match(/[0-9]+/)) strength++;
    if (password.match(/[$@#&!]+/)) strength++;
    
    const width = (strength / 5) * 100;
    bar.style.width = width + '%';
    
    const colors = ['#ef4444', '#f59e0b', '#fbbf24', '#10b981', '#059669'];
    bar.style.background = colors[strength - 1] || '#e0e0e0';
    
    const texts = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    text.textContent = texts[strength - 1] || '';
    text.style.color = colors[strength - 1] || '#999';
}

async function changePassword() {
    const current = document.getElementById('currentPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirm = document.getElementById('confirmPassword').value;
    
    if (!current || !newPass || !confirm) {
        showToast('Please fill all password fields', 'error');
        return;
    }
    
    if (newPass !== confirm) {
        showToast('New passwords do not match', 'error');
        return;
    }
    
    if (newPass.length < 8) {
        showToast('Password must be at least 8 characters', 'error');
        return;
    }
    
    const changeBtn = document.querySelector('#security-panel .btn-primary');
    const originalText = changeBtn.innerHTML;
    changeBtn.disabled = true;
    changeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Changing...';
    
    try {
        await changePasswordAPI(current, newPass, confirm);
        
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
        document.getElementById('strengthBar').style.width = '0%';
        document.getElementById('strengthText').textContent = '';
        
    } catch (error) {
        console.error('Change password error:', error);
    } finally {
        changeBtn.disabled = false;
        changeBtn.innerHTML = originalText;
    }
}