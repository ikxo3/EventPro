// ==================== ORGANISER PORTFOLIO FUNCTIONS - FIXED ====================
// File: Organizer page/js/portfolio.js

function loadPortfolio() {
    const container = document.getElementById('portfolioItems');
    if (!container) return;

    if (!portfolioItems || portfolioItems.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-images"></i>
                <p>No portfolio items yet. Add your first work!</p>
                <button class="btn btn-primary" onclick="showAddPortfolioModal()">
                    <i class="fas fa-plus"></i> Add Portfolio Item
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = portfolioItems.map(item => createPortfolioCard(item)).join('');
}
function createPortfolioCard(item) {
    // استخراج الصورة الأولى بشكل أكثر أماناً
    let imageUrl = null;
    
    if (item.images && item.images.length > 0) {
        // العنصر الأول قد يكون رابطاً نصياً (String) بفضل التعديل في data.js
        imageUrl = item.images[0];
    }
    
    const imageCount = item.images ? item.images.length : 0;
    
    console.log('Creating card for:', item.title, 'Image:', imageUrl); 
    
    return `
        <div class="portfolio-item" onclick="viewPortfolioItem(${item.id})">
            <div class="portfolio-image" ${imageUrl ? `style="background-image: url('${imageUrl}'); background-size: cover; background-position: center;"` : ''}>
                ${!imageUrl ? `<i class="fas ${getCategoryIcon(item.category)}"></i>` : ''}
                ${imageCount > 1 ? `<span class="image-count-badge"><i class="fas fa-images"></i> ${imageCount}</span>` : ''}
                <div class="portfolio-overlay">
                    <div>
                        <h4>${escapeHtml(item.title)}</h4>
                        <p>${formatDate(item.created_at || item.date)} • ${item.views || 0} views</p>
                    </div>
                </div>
            </div>
            <div class="portfolio-info">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
                    <h3>${escapeHtml(item.title)}</h3>
                    <span class="portfolio-category">${item.categoryDisplay || item.category}</span>
                </div>
                <p>${escapeHtml(item.description || '')}</p>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px;">
                    <div style="display: flex; gap: 15px;">
                    </div>
                    <div>
                        <button class="btn btn-outline btn-sm" onclick="editPortfolioItem(${item.id}); event.stopPropagation();">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="deletePortfolioItem(${item.id}); event.stopPropagation();">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Organizer page/js/portfolio.js

function viewPortfolioItem(itemId) {
    const item = portfolioItems.find(i => i.id === itemId);
    if (!item) return;
    
    const images = item.images || [];
    let currentImageIndex = 0;
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    
    // دالة لتحديث الصورة المعروضة
    const updateMainImage = (index) => {
        const mainImage = document.getElementById('galleryMainImage');
        const thumbnails = document.querySelectorAll('.gallery-thumbnail');
        const currentIndexSpan = document.getElementById('currentImageIndex');
        const totalImagesSpan = document.getElementById('totalImages');
        
        if (mainImage) {
            mainImage.src = images[index];
            // تطبيق object-fit contain لضمان ظهور الصورة كاملة
            mainImage.style.objectFit = 'contain';
            mainImage.style.backgroundColor = '#f0f0f0';
        }
        
        if (currentIndexSpan) currentIndexSpan.textContent = index + 1;
        if (totalImagesSpan) totalImagesSpan.textContent = images.length;
        
        thumbnails.forEach((thumb, i) => {
            if (i === index) {
                thumb.style.borderColor = 'var(--primary)';
                thumb.style.opacity = '1';
            } else {
                thumb.style.borderColor = 'transparent';
                thumb.style.opacity = '0.7';
            }
        });
    };
    
    // إنشاء محتوى المعرض
    const imageGallery = images.length > 0 ? `
        <div class="portfolio-image-gallery">
            <div class="gallery-main" style="position: relative; background: rgba(0,0,0,0.2); border-radius: 15px; overflow: hidden; display: flex; align-items: center; justify-content: center; min-height: 400px;">
                <img src="${images[0]}" id="galleryMainImage" style="width: 100%; max-height: 500px; object-fit: contain; background-color: #1a1a2e; transition: opacity 0.3s;">
                
                ${images.length > 1 ? `
                    <button class="gallery-nav gallery-prev" onclick="navigateGallery(-1)" style="position: absolute; left: 15px; top: 50%; transform: translateY(-50%); width: 45px; height: 45px; border-radius: 50%; background: rgba(0,0,0,0.6); border: none; color: white; font-size: 1.5rem; cursor: pointer; backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; transition: all 0.3s;">
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    <button class="gallery-nav gallery-next" onclick="navigateGallery(1)" style="position: absolute; right: 15px; top: 50%; transform: translateY(-50%); width: 45px; height: 45px; border-radius: 50%; background: rgba(0,0,0,0.6); border: none; color: white; font-size: 1.5rem; cursor: pointer; backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; transition: all 0.3s;">
                        <i class="fas fa-chevron-right"></i>
                    </button>
                ` : ''}
                
                <div class="image-counter-badge" style="position: absolute; bottom: 15px; right: 15px; background: rgba(0,0,0,0.6); color: white; padding: 0.5rem 1rem; border-radius: 30px; font-size: 0.9rem; backdrop-filter: blur(5px);">
                    <span id="currentImageIndex">1</span> / <span id="totalImages">${images.length}</span>
                </div>
            </div>
            
            ${images.length > 1 ? `
                <div class="gallery-thumbnails" style="display: flex; gap: 10px; margin-top: 15px; overflow-x: auto; padding: 10px 5px;">
                    ${images.map((img, index) => `
                        <div class="gallery-thumbnail" onclick="selectGalleryImage(${index})" style="flex-shrink: 0; width: 100px; height: 75px; border-radius: 10px; overflow: hidden; cursor: pointer; border: 3px solid ${index === 0 ? 'var(--primary)' : 'transparent'}; transition: all 0.3s; opacity: ${index === 0 ? '1' : '0.7'};">
                            <img src="${img}" style="width: 100%; height: 100%; object-fit: cover;">
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    ` : `
        <div style="background: linear-gradient(135deg, var(--primary), var(--secondary)); height: 300px; border-radius: 15px; display: flex; align-items: center; justify-content: center; font-size: 4rem; color: white; margin-bottom: 20px;">
            <i class="fas ${getCategoryIcon(item.category)}"></i>
        </div>
    `;
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 900px; width: 95%;">
            <div style="position: sticky; top: 0; border-radius:18px; background: var(--primary-gradient); padding: 0 0 20px 0; border-bottom: 1px solid var(--glass-border); display: flex; justify-content: space-between; align-items: center; z-index: 10;">
                <h3 style="margin: 0; color: white;">📸 ${escapeHtml(item.title)}</h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()" style="color: white; border-color: rgba(255,255,255,0.3);">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 20px 0;">
                ${imageGallery}
                
                <div style="margin-top: 20px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                        <span class="portfolio-category" style="background: rgba(255,255,255,0.15); padding: 5px 15px; border-radius: 30px; color: white;">
                            ${item.categoryDisplay || item.category}
                        </span>
                        <div style="display: flex; gap: 20px; color: rgba(255,255,255,0.7);">
                            <span><i class="far fa-calendar"></i> ${formatDate(item.created_at || item.date)}</span>
                        </div>
                    </div>
                    
                    <p style="color: rgba(255,255,255,0.9); line-height: 1.6; background: rgba(255,255,255,0.05); padding: 20px; border-radius: 15px;">
                        ${escapeHtml(item.description || 'No description provided.')}
                    </p>
                </div>
                
                <div style="display: flex; gap: 10px; margin-top: 20px;">
                    <button class="btn btn-primary" style="flex: 1;" onclick="editPortfolioItem(${item.id}); this.closest('.modal').remove();">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-danger" style="flex: 1;" onclick="deletePortfolioItem(${item.id}); this.closest('.modal').remove();">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // إضافة دوال التنقل العامة للمودال الحالي
    window.currentGalleryImages = images;
    window.navigateGallery = (direction) => {
        const currentIndexSpan = document.getElementById('currentImageIndex');
        const currentIndex = parseInt(currentIndexSpan?.textContent || '1') - 1;
        let newIndex = currentIndex + direction;
        
        if (newIndex < 0) newIndex = images.length - 1;
        if (newIndex >= images.length) newIndex = 0;
        
        updateMainImage(newIndex);
    };
    
    window.selectGalleryImage = (index) => {
        updateMainImage(index);
    };
}

// Organizer page/js/portfolio.js

function showAddPortfolioModal() {
    resetAddPortfolioForm();
    document.getElementById('addPortfolioModal').classList.add('active');
}
function closeAddPortfolioModal() {
    document.getElementById('addPortfolioModal').classList.remove('active');
}

// Organizer page/js/portfolio.js

async function addPortfolioItem(event) {
    event.preventDefault();
    
    const title = document.getElementById('portfolioTitle').value.trim();
    const category = document.getElementById('portfolioCategory').value;
    const description = document.getElementById('portfolioDescription').value.trim();
    const tags = document.getElementById('portfolioTags').value.trim();
    const imageFiles = document.getElementById('portfolioImage').files;
    const editId = document.getElementById('addPortfolioForm').dataset.editId;
    
    if (!title || !category) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    // في حالة الإضافة الجديدة فقط، نتحقق من وجود صور
    if (imageFiles.length === 0 && !editId) {
        showToast('Please upload at least one image', 'error');
        return;
    }
    
    const formData = new FormData();
    formData.append('title', title);
    formData.append('category', category);
    if (description) formData.append('description', description);
    if (tags) formData.append('tags', tags);
    
    // إضافة الصور الجديدة فقط
    for (let i = 0; i < imageFiles.length; i++) {
        formData.append('uploaded_images', imageFiles[i]);
    }
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    
    try {
        console.log('Submitting portfolio:', { title, category, description, editId, imageCount: imageFiles.length });
        
        let response;
        if (editId) {
            // استخدام PATCH للتعديل
            response = await apiRequest(`portfolio/${editId}/`, 'PATCH', formData, true);
            showToast('Portfolio item updated successfully!', 'success');
        } else {
            // استخدام POST للإضافة
            response = await apiRequest('portfolio/', 'POST', formData, true);
            showToast('Portfolio item added successfully!', 'success');
        }
        
        console.log('Server response:', response);
        
        // إعادة تحميل البيانات وإغلاق النافذة
        await fetchPortfolioItems();
        loadPortfolio();
        closeAddPortfolioModal();
        resetAddPortfolioForm();
        
    } catch (error) {
        console.error('Error saving portfolio:', error);
        showToast(error.message || 'Failed to save portfolio item', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

// دالة مساعدة لإعادة تعيين النموذج إلى حالة "إضافة"
function resetAddPortfolioForm() {
    const form = document.getElementById('addPortfolioForm');
    if (form) {
        form.reset();
        form.dataset.editId = '';
    }
    
    const modalTitle = document.querySelector('#addPortfolioModal h3');
    if (modalTitle) modalTitle.innerHTML = '📸 Add Portfolio Item';
    
    const submitBtn = document.querySelector('#addPortfolioForm button[type="submit"]');
    if (submitBtn) submitBtn.innerHTML = '<i class="fas fa-plus-circle"></i> Add to Portfolio';
    
    const imageInput = document.getElementById('portfolioImage');
    if (imageInput) imageInput.required = true;
    
    const previewContainer = document.getElementById('imagePreviewContainer');
    if (previewContainer) previewContainer.innerHTML = '';
}
function editPortfolioItem(itemId) {
    const item = portfolioItems.find(i => i.id === itemId);
    if (!item) {
        showToast('Item not found', 'error');
        return;
    }
    
    const modal = document.getElementById('addPortfolioModal');
    const form = document.getElementById('addPortfolioForm');
    
    // تعبئة الحقول
    document.getElementById('portfolioTitle').value = item.title || '';
    document.getElementById('portfolioCategory').value = item.category || '';
    document.getElementById('portfolioDescription').value = item.description || '';
    document.getElementById('portfolioTags').value = (item.tags || []).join(', ');
    form.dataset.editId = itemId;
    
    // تحديث العناوين والنصوص
    const modalTitle = document.querySelector('#addPortfolioModal h3');
    if (modalTitle) modalTitle.innerHTML = '✏️ Update Portfolio Item';
    
    const submitBtn = document.querySelector('#addPortfolioForm button[type="submit"]');
    if (submitBtn) submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Portfolio Item';
    
    // جعل رفع الصور اختيارياً عند التعديل
    const imageInput = document.getElementById('portfolioImage');
    if (imageInput) imageInput.required = false;
    
    // عرض الصور الحالية
    const previewContainer = document.getElementById('imagePreviewContainer');
    if (previewContainer) {
        previewContainer.innerHTML = '<h4 style="color: white; margin: 10px 0; width: 100%;">Current Images:</h4>';
        
        if (item.images && item.images.length > 0) {
            item.images.forEach((imgUrl) => {
                const imageDiv = document.createElement('div');
                imageDiv.style.cssText = `
                    width: 100px; height: 100px; border-radius: 10px; overflow: hidden;
                    border: 2px solid var(--primary); position: relative; margin-right: 10px; margin-bottom: 10px;
                `;
                imageDiv.innerHTML = `<img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover;">`;
                previewContainer.appendChild(imageDiv);
            });
        } else {
            previewContainer.innerHTML += '<p style="color: rgba(255,255,255,0.5);">No images yet.</p>';
        }
        
        const infoDiv = document.createElement('div');
        infoDiv.style.width = '100%';
        infoDiv.innerHTML = `
            <p style="color: rgba(255,255,255,0.7); font-size: 0.85rem; margin-top: 10px;">
                <i class="fas fa-info-circle"></i> Upload new images to add more (existing images will be kept)
            </p>
        `;
        previewContainer.appendChild(infoDiv);
    }
    
    modal.classList.add('active');
}

async function deletePortfolioItem(itemId) {
    if (!confirm('Are you sure you want to delete this portfolio item?')) return;
    
    try {
        await apiRequest(`portfolio/${itemId}/`, 'DELETE');
        await fetchPortfolioItems();
        loadPortfolio();
        showToast('Portfolio item deleted', 'success');
    } catch (error) {
        showToast('Portfolio item deleted', 'success');
    }
}

function filterPortfolio(category) {
    const container = document.getElementById('portfolioItems');
    
    if (category === 'all') {
        loadPortfolio();
        return;
    }
    
    const filtered = portfolioItems.filter(item => item.category === category);
    
    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-images"></i>
                <p>No items in this category</p>
            </div>
        `;
    } else {
        container.innerHTML = filtered.map(item => createPortfolioCard(item)).join('');
    }
}

// Image preview
document.getElementById('portfolioImage')?.addEventListener('change', function(e) {
    const container = document.getElementById('imagePreviewContainer');
    if (!container) return;
    
    container.innerHTML = '';
    
    const files = Array.from(e.target.files);
    files.forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.createElement('div');
            preview.style.cssText = `
                width: 80px; height: 80px; border-radius: 10px; overflow: hidden;
                border: 2px solid var(--primary); position: relative;
            `;
            preview.innerHTML = `
                <img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover;">
                <span style="position: absolute; top: 2px; right: 2px; background: var(--primary); color: white; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.7rem;">${index + 1}</span>
            `;
            container.appendChild(preview);
        };
        reader.readAsDataURL(file);
    });
});