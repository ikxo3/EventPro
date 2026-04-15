// organisers.js - تحديث دالة openPortfolioModal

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