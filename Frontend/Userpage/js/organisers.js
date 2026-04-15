// ==================== ORGANISERS.JS - CONNECTED TO BACKEND ====================

let currentPortfolioIndex = 0;
let currentPortfolioImages = [];
let currentPortfolioItems = [];

// Load organisers list
async function loadOrganisersList() {
    const container = document.getElementById('organisersList');
    if (!container) return;
    
    await fetchOrganisers();
    
    if (organisers.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-users"></i><p>No organisers available</p></div>';
        return;
    }
    
    container.innerHTML = organisers.map(org => createOrganiserCard(org, false)).join('');
}


// Load available organisers for manual selection
async function loadAvailableOrganisers() {
    const container = document.getElementById('availableOrganisers');
    if (!container) return;
    
    await fetchOrganisers();
    
    if (organisers.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-users"></i><p>No organisers available</p></div>';
        return;
    }
    
    container.innerHTML = organisers.map(org => {
        const isSelected = selectedOrganisers.includes(org.id);
        const statusColor = {
            'active': '#10b981',
            'busy': '#f59e0b',
            'away': '#ef4444'
        };
        const rating = org.rating || 0;
        const hourlyRate = org.hourlyRate || 0;
        const events = org.events || 0;
        const specialty = org.specialty || org.service || 'Service Provider';
        const status = org.status || 'active';
        
        return `
            <div class="organiser-card ${isSelected ? 'selected' : ''}" onclick="toggleSelectOrganiser(${org.id})">
                <div class="organiser-avatar">
                    ${org.name.charAt(0).toUpperCase()}
                </div>
                <div class="organiser-info">
                    <h4>${org.name}</h4>
                    <div class="organiser-rating">
                        ${getRatingStars(rating)} (${rating.toFixed(1)})
                    </div>
                    <span class="organiser-specialty">${specialty}</span>
                    <div class="organiser-stats">
                        <span><i class="fas fa-calendar-check"></i> ${events} events</span>
                        <span><i class="fas fa-circle" style="color: ${statusColor[status]};"></i> ${status}</span>
                    </div>
                </div>
                
                <div class="organiser-cost-info">
                    <div class="cost-row">
                        <span>Hourly Rate:</span>
                        <span style="color: #667eea;">${hourlyRate} Coins</span>
                    </div>
                    <div class="cost-row">
                        <span>Default Hours:</span>
                        <span>4</span>
                    </div>
                    <div class="cost-row total">
                        <span>Est. Total:</span>
                        <span>${hourlyRate * 4} Coins</span>
                    </div>
                </div>
                
                <button class="btn ${isSelected ? 'btn-success' : 'btn-outline'}" style="width: 100%; margin-top: 0.5rem;" onclick="toggleSelectOrganiser(${org.id}); event.stopPropagation();">
                    ${isSelected ? '✓ Selected' : 'Select Organiser'}
                </button>
                
                <button class="btn btn-outline" style="width: 100%; margin-top: 0.3rem;" onclick="openPortfolioModal(${org.id}); event.stopPropagation();">
                    <i class="fas fa-images"></i> Portfolio
                </button>
                <button class="btn btn-outline btn-sm" style="margin-top: 0.3rem;" onclick="showOrganiserReviews(${org.id}); event.stopPropagation();">
                    <i class="fas fa-star"></i> View Reviews (${org.total_reviews || 0})
                </button>
            </div>
        `;
    }).join('');
}
// Load available organisers filtered by requirements
async function loadAvailableOrganisersByRequirements() {
    const container = document.getElementById('availableOrganisers');
    if (!container) {
        console.error('availableOrganisers container not found');
        return;
    }
    
    // ========== DEBUG: اطبع بيانات المنظمين ==========
    console.log('=== DEBUG loadAvailableOrganisersByRequirements ===');
    console.log('Current organisers:', organisers.map(o => ({name: o.name, specialty: o.specialty, id: o.id})));
    console.log('Current organiserRequirements:', organiserRequirements);
    // =================================================
    // First, get all available services from backend
    let availableServices = [];
    try {
        availableServices = await fetchServices();
        console.log('Available services from API:', availableServices);
    } catch (error) {
        console.error('Failed to fetch services:', error);
    }
    
    // Get required roles from organiserRequirements
    const requiredRoles = (organiserRequirements || [])
        .filter(req => req.type && req.type.trim() !== '')
        .map(req => req.type);
    
    console.log('Required roles:', requiredRoles);
    
    if (requiredRoles.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 2rem;">
                <i class="fas fa-filter" style="font-size: 2rem; color: var(--primary); margin-bottom: 1rem;"></i>
                <p style="color: white;">Please select required roles first</p>
            </div>
        `;
        return;
    }
    
    // تأكد من تحميل المنظمين
    if (organisers.length === 0) {
        await fetchOrganisers();
    }
    
    console.log('Total organisers loaded:', organisers.length);
    
    // Filter organisers by required roles (only show roles that exist in platform)
    const filteredOrganisers = organisers.filter(org => 
        requiredRoles.includes(org.specialty) && org.status === 'active'
    );
    
    console.log('Filtered organisers:', filteredOrganisers.length);
    
    if (filteredOrganisers.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 2rem;">
                <i class="fas fa-exclamation-circle" style="font-size: 2rem; color: #f59e0b; margin-bottom: 1rem;"></i>
                <p style="color: white;">No available organisers found for the selected roles</p>
                <p style="color: rgba(255,255,255,0.6); font-size: 0.9rem;">Available roles in platform: ${availableServices.map(s => s.name).join(', ') || 'Loading...'}</p>
            </div>
        `;
        return;
    }
    
    // Group organisers by specialty
    const groupedOrganisers = {};
    filteredOrganisers.forEach(org => {
        if (!groupedOrganisers[org.specialty]) {
            groupedOrganisers[org.specialty] = [];
        }
        groupedOrganisers[org.specialty].push(org);
    });
    
    let html = '';
    
    // Display organisers grouped by role
    for (const role of requiredRoles) {
        const roleOrganisers = groupedOrganisers[role] || [];
        const requirement = organiserRequirements.find(req => req.type === role);
        const hours = requirement ? requirement.hours : 4;
        
        html += `
            <div style="grid-column: 1/-1; margin: 1rem 0 0.5rem 0;">
                <h4 style="color: white; border-bottom: 2px solid var(--primary); padding-bottom: 0.5rem;">
                    ${role} (${hours} hours) - Select ONE
                </h4>
            </div>
        `;
        
        if (roleOrganisers.length === 0) {
            html += `
                <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 1rem;">
                    <p style="color: #f59e0b;">No ${role} available at the moment</p>
                </div>
            `;
        } else {
            for (const org of roleOrganisers) {
                const roleHasSelected = selectedOrganisers.some(id => {
                    const selectedOrg = organisers.find(o => o.id === id);
                    return selectedOrg && selectedOrg.specialty === role;
                });
                
                const isSelected = selectedOrganisers.includes(org.id);
                const disabled = roleHasSelected && !isSelected;
                const rating = org.rating || 0;
                const hourlyRate = org.hourlyRate || 0;
                const events = org.events || 0;
                
                html += `
                    <div class="organiser-card ${isSelected ? 'selected' : ''} ${disabled ? 'disabled' : ''}" 
                         onclick="${!disabled ? `toggleSelectOrganiser(${org.id})` : ''}"
                         style="${disabled ? 'opacity: 0.5; cursor: not-allowed;' : ''}">
                        <div class="organiser-avatar">
                            ${org.name.charAt(0).toUpperCase()}
                        </div>
                        <div class="organiser-info">
                            <h4>${org.name}</h4>
                            <div class="organiser-rating">
                                ${getRatingStars(rating)} (${rating.toFixed(1)})
                            </div>
                            <span class="organiser-specialty">${org.specialty}</span>
                            <div class="organiser-stats">
                                <span><i class="fas fa-calendar-check"></i> ${events} events</span>
                                <span><i class="fas fa-circle" style="color: #10b981;"></i> Available</span>
                            </div>
                        </div>
                        
                        <div class="organiser-cost-info" style="background: rgba(102, 126, 234, 0.1);">
                            <div class="cost-row">
                                <span>Hourly Rate:</span>
                                <span style="color: #667eea;">${hourlyRate} Coins</span>
                            </div>
                            <div class="cost-row">
                                <span>Hours:</span>
                                <span>${hours}</span>
                            </div>
                            <div class="cost-row total" style="border-top: 1px dashed #667eea; margin-top: 0.3rem; padding-top: 0.3rem;">
                                <span style="font-weight: bold;">Total Cost:</span>
                                <span style="color: #10b981; font-weight: bold;">${hourlyRate * hours} Coins</span>
                            </div>
                        </div>
                        
                        <button class="btn ${isSelected ? 'btn-success' : (disabled ? 'btn-outline' : 'btn-outline')}" 
                                style="width: 100%; margin-top: 0.5rem;" 
                                onclick="${!disabled ? `toggleSelectOrganiser(${org.id}); event.stopPropagation();` : ''}"
                                ${disabled ? 'disabled' : ''}>
                            ${isSelected ? '✓ Selected' : (disabled ? 'Already selected' : 'Select Organiser')}
                        </button>
                        
                        <button class="btn btn-outline" style="width: 100%; margin-top: 0.3rem;" onclick="openPortfolioModal(${org.id}); event.stopPropagation();">
                            <i class="fas fa-images"></i> View Portfolio
                        </button>
                    </div>
                `;
            }
        }
    }
    
    container.innerHTML = html;
    console.log('Available organisers displayed');
    
    // تحديث التكلفة الإجمالية
    if (typeof updateTotalCost === 'function') {
        updateTotalCost();
    }
}
async function refreshAvailableOrganisers() {
    showToast('Refreshing available organisers...', 'info');
    if (typeof loadAvailableOrganisersByRequirements === 'function') {
        await loadAvailableOrganisersByRequirements();
    } else if (typeof loadAvailableOrganisers === 'function') {
        await loadAvailableOrganisers();
    }
    showToast('Organisers refreshed!', 'success');
 
}
// ==================== UPDATED createOrganiserCard in organisers.js ====================

function createOrganiserCard(org, selectable = false) {
    const isSelected = selectedOrganisers.includes(org.id);
    const statusColor = {
        'active': '#10b981',
        'busy': '#f59e0b',
        'away': '#ef4444'
    };
    
    // التأكد من وجود جميع البيانات
    const rating = org.rating || org.average_rating || 0;
    const hourlyRate = org.hourlyRate || 0;
    const events = org.events || 0;
    const specialty = org.specialty || org.service || 'Service Provider';
    const status = org.status || 'active';
    const totalReviews = org.total_reviews || 0;
    
    return `
        <div class="organiser-card ${isSelected ? 'selected' : ''}" 
             onclick="${selectable ? `toggleSelectOrganiser(${org.id})` : `openPortfolioModal(${org.id})`}">
            <div class="organiser-avatar" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                ${org.name.charAt(0).toUpperCase()}
            </div>
            <h4>${org.name}</h4>
            <div class="organiser-rating" onclick="event.stopPropagation(); showOrganiserReviews(${org.id})" style="cursor: pointer;">
                ${getRatingStars(rating)} (${rating.toFixed(1)})
                <span style="font-size: 0.7rem; color: rgba(255,255,255,0.6);">(${totalReviews} reviews)</span>
            </div>
            <span class="organiser-specialty">${specialty}</span>
            
            <!-- عرض الإحصائيات بشكل واضح -->
            <div style="display: flex; justify-content: center; gap: 15px; margin: 0.8rem 0;">
                <div style="text-align: center;">
                    <div style="font-weight: bold; color: #10b981;">${hourlyRate}</div>
                    <div style="font-size: 0.7rem; color: rgba(255,255,255,0.6);">Coins/hr</div>
                </div>
                <div style="width: 1px; background: rgba(255,255,255,0.2);"></div>
                <div style="text-align: center;">
                    <div style="font-weight: bold; color: #667eea;">${events}</div>
                    <div style="font-size: 0.7rem; color: rgba(255,255,255,0.6);">Projects</div>
                </div>
                <div style="width: 1px; background: rgba(255,255,255,0.2);"></div>
                <div style="text-align: center;">
                    <div style="font-weight: bold; color: ${statusColor[status]};">●</div>
                    <div style="font-size: 0.7rem; color: rgba(255,255,255,0.6);">${status}</div>
                </div>
            </div>
            
${selectable ? `
    <button class="btn ${isSelected ? 'btn-success' : 'btn-outline'}" style="margin-top: 1rem; width: 100%;" 
            onclick="toggleSelectOrganiser(${org.id}); event.stopPropagation();">
        ${isSelected ? '✓ Selected' : 'Select'}
    </button>
` : `
    <div style="display: flex; gap: 10px; margin-top: 1rem;">
        <button class="btn btn-primary" style="flex: 1;" onclick="openPortfolioModal(${org.id}); event.stopPropagation();">
            <i class="fas fa-images"></i> Portfolio
        </button>
        <button class="btn btn-outline" style="flex: 1;" onclick="showOrganiserReviews(${org.id}); event.stopPropagation();">
            <i class="fas fa-star"></i> Reviews (${org.total_reviews || 0})
        </button>
    </div>
`}
        </div>
    `;
}
async function ensureOrganisersLoaded() {
    if (organisers.length === 0) {
        await fetchOrganisers();
    }
    return organisers;
}
async function openPortfolioModal(orgId) {
    const org = organisers.find(o => o.id === orgId);
    if (!org) return;
    
    // Fetch portfolio from API
    let portfolioData = [];
    try {
        portfolioData = await fetchOrganiserPortfolio(orgId);
        console.log('Portfolio data received:', portfolioData); // Debug
    } catch (error) {
        console.error('Failed to fetch portfolio:', error);
    }
    
    const existingModals = document.querySelectorAll('.modal.active');
    existingModals.forEach(modal => modal.classList.remove('active'));
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.id = 'portfolioModal';
    modal.setAttribute('data-org-id', orgId);
    
    modal.addEventListener('click', function(e) {
        if (e.target === this) {
            this.classList.remove('active');
            setTimeout(() => this.remove(), 300);
        }
    });
    
    modal.innerHTML = createEnhancedPortfolioModalHTML(org, portfolioData);
    document.body.appendChild(modal);
    
    setTimeout(() => {
        initPortfolioGallery(orgId, portfolioData);
    }, 100);
}
function initPortfolioGallery(orgId, portfolioData) {
    const org = organisers.find(o => o.id === orgId);
    if (!org) return;
    
    if (portfolioData && portfolioData.length > 0) {
        currentPortfolioItems = portfolioData.map((item, index) => {
            // محاولة استخراج الصورة من عدة مصادر محتملة
            let imageUrl = null;
            
            // المصدر 1: من images array في الاستجابة
            if (item.images && item.images.length > 0) {
                imageUrl = item.images[0].image_url || item.images[0].image;
            }
            // المصدر 2: من حقل image المباشر
            else if (item.image) {
                imageUrl = item.image.url || item.image;
            }
            // المصدر 3: من حقل cover_image
            else if (item.cover_image) {
                imageUrl = item.cover_image.url || item.cover_image;
            }
            // المصدر 4: من حقل thumbnail
            else if (item.thumbnail) {
                imageUrl = item.thumbnail.url || item.thumbnail;
            }
            
            // إذا لم يتم العثور على صورة، استخدم صورة افتراضية بناءً على التخصص
            if (!imageUrl) {
                imageUrl = getPortfolioImageUrl(org.specialty, index);
            }
            
            console.log(`Item ${index} image URL:`, imageUrl); // Debug
            
            return {
                id: item.id,
                title: item.title || `Work ${index + 1}`,
                description: item.description || '',
                category: item.category || org.specialty,
                imageUrl: imageUrl
            };
        });
    } else {
        // استخدام بيانات وهمية إذا لم تكن هناك بيانات حقيقية
        currentPortfolioItems = [
            {
                id: 1,
                title: `${org.specialty} Work 1`,
                description: `Sample ${org.specialty} work`,
                imageUrl: getPortfolioImageUrl(org.specialty, 0)
            },
            {
                id: 2,
                title: `${org.specialty} Work 2`,
                description: `Another sample work`,
                imageUrl: getPortfolioImageUrl(org.specialty, 1)
            },
            {
                id: 3,
                title: `${org.specialty} Work 3`,
                description: `More sample work`,
                imageUrl: getPortfolioImageUrl(org.specialty, 2)
            }
        ];
    }
    
    currentPortfolioIndex = 0;
    updatePortfolioDisplay();
}
function updatePortfolioDisplay() {
    const mainImage = document.getElementById('portfolioMainImage');
    const currentIndexSpan = document.getElementById('currentImageIndex');
    const totalImagesSpan = document.getElementById('totalImages');
    const imageTitle = document.getElementById('portfolioImageTitle');
    const imageDescription = document.getElementById('portfolioImageDescription');
    
    if (!mainImage || !currentPortfolioItems[currentPortfolioIndex]) return;
    
    const currentItem = currentPortfolioItems[currentPortfolioIndex];
    
    mainImage.src = currentItem.imageUrl;
    mainImage.alt = currentItem.title;
    if (currentIndexSpan) currentIndexSpan.textContent = currentPortfolioIndex + 1;
    if (totalImagesSpan) totalImagesSpan.textContent = currentPortfolioItems.length;
    if (imageTitle) imageTitle.textContent = currentItem.title;
    if (imageDescription) imageDescription.textContent = currentItem.description;
    
    document.querySelectorAll('.thumbnail-item').forEach((thumb, index) => {
        if (index === currentPortfolioIndex) {
            thumb.style.borderColor = '#fbbf24';
            thumb.style.transform = 'scale(1.05)';
        } else {
            thumb.style.borderColor = 'transparent';
            thumb.style.transform = 'scale(1)';
        }
    });
}

function navigatePortfolio(direction) {
    currentPortfolioIndex += direction;
    
    if (currentPortfolioIndex < 0) {
        currentPortfolioIndex = currentPortfolioItems.length - 1;
    } else if (currentPortfolioIndex >= currentPortfolioItems.length) {
        currentPortfolioIndex = 0;
    }
    
    updatePortfolioDisplay();
}

function selectPortfolioImage(index) {
    currentPortfolioIndex = index;
    updatePortfolioDisplay();
}

function getPortfolioImageUrl(specialty, index) {
    const imageSets = {
        'Photographer': [
            'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800',
            'https://images.unsplash.com/photo-1554048612-b76aec5f86eb?w=800',
            'https://images.unsplash.com/photo-1628744448840-55bdb2497cda?w=800',
            'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800'
        ],
        'Host': [
            'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800',
            'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800',
            'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=800'
        ],
        'Caterer': [
            'https://images.unsplash.com/photo-1555244162-803834f70033?w=800',
            'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=800',
            'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800'
        ],
        'Decorator': [
            'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800',
            'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800',
            'https://images.unsplash.com/photo-1519741497674-611481863552?w=800'
        ],
        'Makeup Artist': [
            'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=800',
            'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800',
            'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800'
        ],
        'Sound Engineer': [
            'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?w=800',
            'https://images.unsplash.com/photo-1571266028243-e4733b0f0bb6?w=800',
            'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800'
        ]
    };
    
    const images = imageSets[specialty] || [
        'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800',
        'https://images.unsplash.com/photo-1531058020387-3be344556be6?w=800',
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800'
    ];
    
    return images[index % images.length];
}

function createEnhancedPortfolioModalHTML(org, portfolioData = []) {
    const items = [];
    
    if (portfolioData && portfolioData.length > 0) {
        for (let i = 0; i < portfolioData.length; i++) {
            const item = portfolioData[i];
            let imageUrl = null;
            
            if (item.cover_image_url) {
                imageUrl = item.cover_image_url;
            } else if (item.images && item.images.length > 0) {
                imageUrl = item.images[0].image_url;
            } else if (item.image_url) {
                imageUrl = item.image_url;
            }
            
            // إذا لم توجد صورة، استخدم صورة افتراضية
            if (!imageUrl) {
                imageUrl = getPortfolioImageUrl(org.specialty, i);
            }
            
            items.push({
                id: item.id,
                title: item.title || `Work ${i + 1}`,
                description: item.description || '',
                imageUrl: imageUrl
            });
        }
    }
    
    if (items.length === 0) {
        for (let i = 0; i < 3; i++) {
            items.push({
                id: i + 1,
                title: `${org.specialty} Sample ${i + 1}`,
                description: `Sample ${org.specialty} work portfolio item`,
                imageUrl: getPortfolioImageUrl(org.specialty, i)
            });
        }
    }
    return `
        <div class="modal-content portfolio-modal-enhanced" style="max-width: 1000px; width: 95%; max-height: 90vh; overflow-y: auto; position: relative; padding: 0; background: linear-gradient(135deg, #034091, #09997a);">
            
            <div class="portfolio-modal-header" style="position: sticky; top: 0; z-index: 100; background: rgba(3, 64, 145, 0.95); backdrop-filter: blur(10px); padding: 1.5rem 2rem; border-bottom: 1px solid rgba(255,255,255,0.2); display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 15px;">
                    <div class="organiser-avatar" style="width: 60px; height: 60px; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 1.8rem; font-weight: 600; border: 3px solid white;">
                        ${org.name.charAt(0)}
                    </div>
                    <div>
                        <h2 style="color: white; margin: 0; font-size: 1.8rem;">${org.name}</h2>
                        <div style="display: flex; gap: 15px; color: rgba(255,255,255,0.9); margin-top: 5px;">
                            <span><i class="fas fa-star" style="color: #fbbf24;"></i> ${org.rating}</span>
                            <span><i class="fas fa-calendar-check"></i> ${org.events} events</span>
                            <span><i class="fas fa-tag"></i> ${org.specialty}</span>
                        </div>
                    </div>
                </div>
                <button class="btn btn-outline btn-sm" onclick="closePortfolioModal()" style="border-radius: 50%; width: 40px; height: 40px; padding: 0; font-size: 1.2rem;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 2rem;">
                <div class="portfolio-gallery-enhanced">
                    <div class="portfolio-main-image" style="margin-bottom: 20px;">
                        <div class="main-image-container" style="position: relative; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.3);">
                            <img id="portfolioMainImage" src="${items[0]?.imageUrl || ''}" alt="${items[0]?.title || 'Portfolio'}" style="width: 100%; height: 400px; object-fit: cover; display: block;">
                            <div class="image-counter" style="position: absolute; bottom: 20px; right: 20px; background: rgba(0,0,0,0.7); color: white; padding: 0.5rem 1rem; border-radius: 30px; font-size: 0.9rem; backdrop-filter: blur(5px);">
                                <span id="currentImageIndex">1</span> / <span id="totalImages">${items.length}</span>
                            </div>
                            <button class="nav-btn prev-btn" onclick="navigatePortfolio(-1)" style="position: absolute; left: 20px; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.2); border: none; width: 50px; height: 50px; border-radius: 50%; color: white; font-size: 1.5rem; cursor: pointer; backdrop-filter: blur(5px); transition: all 0.3s;">
                                <i class="fas fa-chevron-left"></i>
                            </button>
                            <button class="nav-btn next-btn" onclick="navigatePortfolio(1)" style="position: absolute; right: 20px; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.2); border: none; width: 50px; height: 50px; border-radius: 50%; color: white; font-size: 1.5rem; cursor: pointer; backdrop-filter: blur(5px); transition: all 0.3s;">
                                <i class="fas fa-chevron-right"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="portfolio-thumbnails" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 15px; margin-bottom: 30px;">
                        ${items.map((item, index) => `
                            <div class="thumbnail-item" onclick="selectPortfolioImage(${index})" style="cursor: pointer; border-radius: 12px; overflow: hidden; border: 3px solid transparent; transition: all 0.3s; ${index === 0 ? 'border-color: #fbbf24;' : ''}" data-index="${index}">
                                <img src="${item.imageUrl}" alt="${item.title}" style="width: 100%; height: 80px; object-fit: cover; display: block;">
                            </div>
                        `).join('')}
                    </div>
                    
                    <div class="portfolio-image-info" style="background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border-radius: 20px; padding: 1.5rem; margin-bottom: 30px;">
                        <h3 id="portfolioImageTitle" style="color: white; margin-bottom: 10px;">${items[0]?.title || ''}</h3>
                        <p id="portfolioImageDescription" style="color: rgba(255,255,255,0.9); line-height: 1.6;">${items[0]?.description || ''}</p>
                    </div>
                    
                    <div class="portfolio-about-section" style="background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border-radius: 20px; padding: 2rem;">
                        <h3 style="color: white; margin-bottom: 1.5rem;">📋 About ${org.name}</h3>
                        <p style="color: rgba(255,255,255,0.9); line-height: 1.8; margin-bottom: 2rem;">${org.bio || 'Experienced professional with a passion for delivering exceptional service.'}</p>
                        
                        <div class="stats-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 2rem;">
                            <div class="stat-item" style="text-align: center; background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 15px;">
                                <span style="font-size: 2rem; color: #fbbf24;">⭐</span>
                                <h4 style="color: white; margin: 10px 0 5px;">${org.rating}</h4>
                                <p style="color: rgba(255,255,255,0.7);">Rating</p>
                            </div>
                            <div class="stat-item" style="text-align: center; background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 15px;">
                                <span style="font-size: 2rem; color: #667eea;">📸</span>
                                <h4 style="color: white; margin: 10px 0 5px;">${org.events}</h4>
                                <p style="color: rgba(255,255,255,0.7);">Projects</p>
                            </div>
                            <div class="stat-item" style="text-align: center; background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 15px;">
                                <span style="font-size: 2rem; color: #10b981;">💰</span>
                                <h4 style="color: white; margin: 10px 0 5px;">${org.hourlyRate}</h4>
                                <p style="color: rgba(255,255,255,0.7);">Coins/hr</p>
                            </div>
                        </div>
                        
                        <div style="display: flex; gap: 15px;">
                            <button class="btn btn-primary" style="flex: 1; padding: 1.2rem;" onclick="hireOrganiser(${org.id}); this.closest('.modal').remove();">
                                <i class="fas fa-handshake"></i> Hire ${org.name}
                            </button>
                            <button class="btn btn-outline" style="flex: 1; padding: 1.2rem;" onclick="contactOrganiser(${org.id}); this.closest('.modal').remove();">
                                <i class="fas fa-comment"></i> Contact
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function closePortfolioModal() {
    const modal = document.getElementById('portfolioModal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => {
            if (modal.parentNode) {
                modal.remove();
            }
        }, 300);
    }
}

function toggleSelectOrganiser(orgId) {
    const index = selectedOrganisers.indexOf(orgId);
    if (index === -1) {
        selectedOrganisers.push(orgId);
        showToast('Organiser selected', 'success');
    } else {
        selectedOrganisers.splice(index, 1);
        showToast('Organiser removed', 'info');
    }
    
    if (typeof loadAvailableOrganisersByRequirements === 'function') {
        loadAvailableOrganisersByRequirements();
    } else {
        loadAvailableOrganisers();
    }
    
    if (typeof updateTotalCost === 'function') {
        updateTotalCost();
    }
}

function hireOrganiser(orgId) {
    const org = organisers.find(o => o.id === orgId);
    if (!org) return;
    
    toggleSelectOrganiser(orgId);
    showSection('newEvent');
    showToast(`${org.name} added to your event`, 'success');
}

function contactOrganiser(orgId) {
    const org = organisers.find(o => o.id === orgId);
    if (!org) return;
    
    const existingRoom = chatRooms.find(r => r.participants.includes(orgId) && r.participants.includes(JSON.parse(localStorage.getItem('user') || '{}').id));
    
    if (existingRoom) {
        if (typeof openChatRoom === 'function') {
            openChatRoom(existingRoom.id);
        }
    } else {
        const newRoom = {
            id: chatRooms.length + 1,
            event: `Chat with ${org.name}`,
            eventId: null,
            participants: [orgId],
            lastMessage: "Start your conversation",
            unread: 0,
            messages: [
                {
                    sender: "System",
                    senderId: 'system',
                    content: `You can now chat with ${org.name}`,
                    time: new Date().toLocaleTimeString(),
                    sent: false
                }
            ]
        };
        chatRooms.push(newRoom);
        if (typeof openChatRoom === 'function') {
            openChatRoom(newRoom.id);
        }
    }
    
    showSection('chat');
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const portfolioModal = document.getElementById('portfolioModal');
        if (portfolioModal && portfolioModal.classList.contains('active')) {
            closePortfolioModal();
        }
    }
});

window.openPortfolioModal = openPortfolioModal;
window.closePortfolioModal = closePortfolioModal;
window.navigatePortfolio = navigatePortfolio;
window.selectPortfolioImage = selectPortfolioImage;
window.initPortfolioGallery = initPortfolioGallery;
window.toggleSelectOrganiser = toggleSelectOrganiser;
window.hireOrganiser = hireOrganiser;
window.contactOrganiser = contactOrganiser;
window.loadOrganisersList = loadOrganisersList;
window.loadAvailableOrganisers = loadAvailableOrganisers;
window.loadAvailableOrganisersByRequirements = loadAvailableOrganisersByRequirements;
