// ==================== reviews.js - Rating & Reviews System ====================


async function showOrganiserReviews(organiserId) {
    const organiser = organisers.find(o => o.id === organiserId);
    if (!organiser) return;
    
    // Fetch fresh reviews
    let reviews = organiser.reviews || [];
    try {
        const fetchedReviews = await apiRequest(`providers/${organiserId}/reviews/`, 'GET', null, true);
        reviews = fetchedReviews || [];
        organiser.reviews = reviews;
        organiser.average_rating = reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1);
        organiser.total_reviews = reviews.length;
    } catch (error) {
        console.error('Failed to fetch reviews:', error);
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.style.display = 'flex';
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px; max-height: 80vh; overflow-y: auto;">
            <div style="position: sticky; top: 0; background: #034091; padding: 0 0 15px 0; border-bottom: 1px solid rgba(255,255,255,0.2); display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; color: white;">
                    <i class="fas fa-star" style="color: #fbbf24;"></i> 
                    ${organiser.name} - Reviews
                </h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="padding: 20px 0;">
                <!-- Rating Summary -->
                <div style="display: flex; gap: 30px; margin-bottom: 25px; padding: 20px; background: rgba(255,255,255,0.05); border-radius: 20px;">
                    <div style="text-align: center;">
                        <div style="font-size: 3rem; font-weight: bold; color: #fbbf24;">${organiser.average_rating.toFixed(1)}</div>
                        <div class="organiser-rating">${getRatingStars(organiser.average_rating)}</div>
                        <div style="color: rgba(255,255,255,0.6); font-size: 0.8rem;">Based on ${organiser.total_reviews} reviews</div>
                    </div>
                    
                    <!-- Rating Distribution -->
                    <div style="flex: 1;">
                        ${[5,4,3,2,1].map(star => {
                            const count = reviews.filter(r => r.rating === star).length;
                            const percentage = organiser.total_reviews > 0 ? (count / organiser.total_reviews * 100) : 0;
                            return `
                                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 5px;">
                                    <span style="width: 30px; color: white;">${star} ★</span>
                                    <div style="flex: 1; height: 8px; background: rgba(255,255,255,0.2); border-radius: 4px; overflow: hidden;">
                                        <div style="width: ${percentage}%; height: 100%; background: #fbbf24; border-radius: 4px;"></div>
                                    </div>
                                    <span style="width: 35px; color: rgba(255,255,255,0.6); font-size: 0.8rem;">${count}</span>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
                
                <!-- Write Review Button -->
                <div style="margin-bottom: 20px;">
                    <button class="btn btn-primary" style="width: 100%;" onclick="writeReview(${organiser.id})">
                        <i class="fas fa-edit"></i> Write a Review
                    </button>
                </div>
                
                <!-- Reviews List -->
                <h4 style="color: white; margin-bottom: 15px;">📝 All Reviews</h4>
                <div style="max-height: 400px; overflow-y: auto;">
                    ${reviews.length === 0 ? `
                        <div style="text-align: center; padding: 40px; color: rgba(255,255,255,0.5);">
                            <i class="fas fa-comment-dots" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                            No reviews yet. Be the first to review!
                        </div>
                    ` : reviews.map(review => `
                        <div style="background: rgba(255,255,255,0.05); border-radius: 15px; padding: 15px; margin-bottom: 15px;" data-review-id="${review.id}">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                                <div>
                                    <strong style="color: white;">${review.reviewer_name || 'Anonymous'}</strong>
                                    <div class="organiser-rating" style="font-size: 0.8rem;">${getRatingStars(review.rating)}</div>
                                </div>
                                <span style="color: rgba(255,255,255,0.5); font-size: 0.7rem;">${formatDate(review.created_at)}</span>
                            </div>
                            <p style="color: rgba(255,255,255,0.9); margin-bottom: 10px;">${review.comment || 'No comment provided.'}</p>
                            <div style="display: flex; gap: 15px;">
                                <button class="btn btn-outline btn-sm helpful-btn" data-review-id="${review.id}" data-helpful="${review.is_helpful || 0}" onclick="toggleHelpful(${review.id}, event)">
                                    <i class="far fa-thumbs-up"></i> Helpful (<span class="helpful-count">${review.is_helpful || 0}</span>)
                                </button>
                                <button class="btn btn-outline btn-sm" onclick="reportReview(${review.id})">
                                    <i class="far fa-flag"></i> Report
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div style="margin-top: 20px; text-align: center;">
                <button class="btn btn-outline" onclick="this.closest('.modal').remove()">Close</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Write review modal - نسخة محدثة
async function writeReview(organiserId) {
    const organiser = organisers.find(o => o.id === organiserId);
    if (!organiser) {
        showToast('Organiser not found', 'error');
        return;
    }
    
    // الحصول على المستخدم الحالي
    let currentUserId = null;
    try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        currentUserId = user.id;
    } catch (e) {
        console.error('Error getting current user:', e);
    }
    
    // جلب فعاليات المستخدم مع هذا المنظم
    let userEvents = [];
    try {
        const eventsData = await apiRequest('events/', 'GET', null, true);
        // تصفية الفعاليات المكتملة التي تحتوي على هذا المنظم
        userEvents = eventsData.filter(e => 
            e.event_providers?.some(ep => ep.provider === organiserId) && 
            (e.status === 'completed' || e.status === 'finished' || e.status === 'approved')
        );
        console.log('User events with this organiser:', userEvents);
    } catch (error) {
        console.error('Failed to fetch events:', error);
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.style.display = 'flex';
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <div style="position: sticky; top: 0; background: #034091; padding: 0 0 15px 0; border-bottom: 1px solid rgba(255,255,255,0.2); display: flex; justify-content: space-between; align-items: center;">
                <h3 style="margin: 0; color: white;">
                    <i class="fas fa-star" style="color: #fbbf24;"></i> 
                    Review ${organiser.name}
                </h3>
                <button class="btn btn-outline btn-sm" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <form id="reviewForm" onsubmit="submitReview(event, ${organiserId})">
                <div style="padding: 20px 0;">
                    <!-- Rating Stars -->
                    <div class="form-group">
                        <label style="color: white;">Your Rating</label>
                        <div class="rating-input" style="display: flex; gap: 10px; font-size: 2rem; cursor: pointer;">
                            ${[1,2,3,4,5].map(star => `
                                <i class="far fa-star" data-rating="${star}" onmouseover="previewRating(${star})" onmouseout="resetRatingPreview()" onclick="setRating(${star})" style="color: #fbbf24; transition: all 0.2s;"></i>
                            `).join('')}
                        </div>
                        <input type="hidden" id="reviewRating" required>
                    </div>
                    
                    <!-- Event Selection -->
                    <div class="form-group">
                        <label style="color: white;">Select Event</label>
                        <select id="reviewEventId" class="form-control" required>
                            <option value="">Select an event you worked on with ${organiser.name}</option>
                            ${userEvents.map(e => `
                                <option value="${e.id}">${e.title} - ${new Date(e.start_date).toLocaleDateString()}</option>
                            `).join('')}
                        </select>
                        ${userEvents.length === 0 ? `
                            <small style="color: #f59e0b; display: block; margin-top: 8px;">
                                <i class="fas fa-exclamation-triangle"></i> 
                                You haven't completed any events with this organiser yet. You can only review after an event is completed.
                            </small>
                        ` : ''}
                    </div>
                    
                    <!-- Review Comment -->
                    <div class="form-group">
                        <label style="color: white;">Your Review (Optional)</label>
                        <textarea id="reviewComment" class="form-control" rows="4" placeholder="Share your experience working with ${organiser.name}..."></textarea>
                    </div>
                    
                    <button type="submit" class="btn btn-primary" style="width: 100%; padding: 1rem;" ${userEvents.length === 0 ? 'disabled' : ''}>
                        <i class="fas fa-paper-plane"></i> Submit Review
                    </button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// اختبار إرسال مراجعة مباشرة من console
async function testReview() {
    try {
        const response = await apiRequest('reviews/', 'POST', {
            event: 24,  // استخدم ID حدث موجود لديك
            reviewee: 2,  // استخدم ID منظم موجود
            rating: 5,
            comment: "Test review from console"
        }, true);
        console.log('Success:', response);
    } catch (error) {
        console.error('Error:', error);
    }
}
// testReview();
// Rating preview functions
let currentRating = 0;

function previewRating(rating) {
    const stars = document.querySelectorAll('.rating-input i');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.className = 'fas fa-star';
        } else {
            star.className = 'far fa-star';
        }
    });
}

function resetRatingPreview() {
    const stars = document.querySelectorAll('.rating-input i');
    stars.forEach((star, index) => {
        if (index < currentRating) {
            star.className = 'fas fa-star';
        } else {
            star.className = 'far fa-star';
        }
    });
}

function setRating(rating) {
    currentRating = rating;
    document.getElementById('reviewRating').value = rating;
    resetRatingPreview();
}




// Mark review as helpful
async function markReviewHelpful(reviewId) {
    try {
        const response = await apiRequest(`reviews/${reviewId}/mark_helpful/`, 'POST', {}, true);
        showToast('Thank you for your feedback!', 'success');
        
        // Refresh the modal
        const modal = document.querySelector('#reviewsModal, .modal.active');
        if (modal && modal.querySelector('[data-org-id]')) {
            const orgId = parseInt(modal.getAttribute('data-org-id'));
            modal.remove();
            showOrganiserReviews(orgId);
        }
    } catch (error) {
        console.error('Failed to mark review as helpful:', error);
        showToast('Failed to mark review', 'error');
    }
}

// Report review
async function reportReview(reviewId) {
    const reason = prompt('Why are you reporting this review?');
    if (!reason) return;
    
    try {
        await apiRequest(`reviews/${reviewId}/report_review/`, 'POST', { reason: reason }, true);
        showToast('Review reported to admin', 'info');
    } catch (error) {
        console.error('Failed to report review:', error);
        showToast('Failed to report review', 'error');
    }
}
let userLikedReviews = new Set(); // لتخزين IDs المراجعات التي أعجب بها المستخدم
let processingReviews = new Set(); // لتخزين IDs المراجعات التي تتم معالجتها حالياً

async function toggleHelpful(reviewId, event) {
    if (event) event.stopPropagation();
    
    // منع الضغط المتكرر على نفس الزر
    if (processingReviews.has(reviewId)) {
        console.log('Processing, please wait...');
        return;
    }
    
    // الحصول على الزر وتعطيله مؤقتاً
    const btn = document.querySelector(`.helpful-btn[data-review-id="${reviewId}"]`);
    if (btn) {
        btn.disabled = true;
        btn.style.opacity = '0.6';
        btn.style.cursor = 'wait';
    }
    
    // إضافة إلى قيد المعالجة
    processingReviews.add(reviewId);
    
    // التحقق مما إذا كان المستخدم قد أعجب بهذه المراجعة بالفعل
    const hasLiked = userLikedReviews.has(reviewId);
    
    try {
        if (hasLiked) {
            // إزالة الـ Like (Unlike)
            const response = await apiRequest(`reviews/${reviewId}/unmark_helpful/`, 'POST', {}, true);
            userLikedReviews.delete(reviewId);
            showToast('You removed your like', 'info');
        } else {
            // إضافة Like
            const response = await apiRequest(`reviews/${reviewId}/mark_helpful/`, 'POST', {}, true);
            userLikedReviews.add(reviewId);
            showToast('Thank you for your feedback!', 'success');
        }
        
        // تحديث العداد في الواجهة
        const helpfulCountSpan = document.querySelector(`.helpful-btn[data-review-id="${reviewId}"] .helpful-count`);
        if (helpfulCountSpan) {
            const currentCount = parseInt(helpfulCountSpan.textContent) || 0;
            helpfulCountSpan.textContent = hasLiked ? currentCount - 1 : currentCount + 1;
        }
        
        // تحديث لون الزر
        if (btn) {
            if (hasLiked) {
                btn.classList.remove('active');
                const icon = btn.querySelector('i');
                if (icon) icon.className = 'far fa-thumbs-up';
            } else {
                btn.classList.add('active');
                const icon = btn.querySelector('i');
                if (icon) icon.className = 'fas fa-thumbs-up';
            }
            btn.setAttribute('data-helpful', hasLiked ? '0' : '1');
        }
        
    } catch (error) {
        console.error('Error toggling helpful:', error);
        showToast(error.message || 'Failed to update', 'error');
    } finally {
        // إعادة تمكين الزر بعد 500ms
        setTimeout(() => {
            if (btn) {
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.style.cursor = 'pointer';
            }
            processingReviews.delete(reviewId);
        }, 500);
    }
}
// ==================== Submit Review Function - النسخة النهائية ====================

async function submitReview(event, organiserId) {
    event.preventDefault();
    
    const rating = parseInt(document.getElementById('reviewRating').value);
    const eventId = parseInt(document.getElementById('reviewEventId').value);
    const comment = document.getElementById('reviewComment').value.trim();
    
    if (!rating || rating < 1 || rating > 5) {
        showToast('Please select a rating (1-5 stars)', 'error');
        return;
    }
    
    if (!eventId || isNaN(eventId)) {
        showToast('Please select a valid event', 'error');
        return;
    }
    
    // التحقق من المستخدم الحالي
    let currentUserData = null;
    try {
        currentUserData = JSON.parse(localStorage.getItem('user') || '{}');
        console.log('Current user from localStorage:', currentUserData);
    } catch (e) {
        console.error('Error parsing user data:', e);
    }
    
    // إذا لم يكن هناك مستخدم، حاول جلبه من API
    if (!currentUserData || !currentUserData.id) {
        try {
            const user = await apiRequest('auth/profile/', 'GET', null, true);
            if (user && user.id) {
                currentUserData = user;
                localStorage.setItem('user', JSON.stringify(user));
                console.log('Fetched user from API:', currentUserData);
            } else {
                showToast('Please login again to submit a review', 'error');
                return;
            }
        } catch (err) {
            console.error('Failed to fetch user:', err);
            showToast('Session expired. Please refresh the page.', 'error');
            return;
        }
    }
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn?.innerHTML;
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
    }
    
    try {
        // تجربة إرسال البيانات مع reviewer بشكل صريح
        const payload = {
            event: eventId,
            reviewee: organiserId,
            rating: rating,
            comment: comment,
            reviewer: currentUserData.id  // إضافة reviewer بشكل صريح
        };
        
        console.log('Submitting review with payload:', payload);
        
        const response = await apiRequest('reviews/', 'POST', payload, true);
        
        console.log('Response:', response);
        
        if (response && response.id) {
            showToast('Review submitted successfully!', 'success');
            
            // إغلاق المودال
            const modal = document.querySelector('.modal.active');
            if (modal) modal.remove();
            
            // تحديث البيانات
            await fetchOrganisers();
            await showOrganiserReviews(organiserId);
        } else {
            throw new Error(response?.message || 'Failed to submit review');
        }
        
    } catch (error) {
        console.error('Error:', error);
        
        let errorMessage = 'Failed to submit review';
        
        // محاولة الحصول على تفاصيل الخطأ
        if (error.message) {
            errorMessage = error.message;
        }
        
        if (errorMessage.includes('unique') || errorMessage.includes('already') || errorMessage.includes('duplicate')) {
            errorMessage = 'You have already reviewed this organiser for this event. You can only review once per event.';
        } else if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
            errorMessage = 'Your session has expired. Please refresh the page and try again.';
        } else if (errorMessage.includes('403')) {
            errorMessage = 'You do not have permission to review this organiser.';
        }
        
        showToast(errorMessage, 'error');
        
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    }
}
// Export functions
window.showOrganiserReviews = showOrganiserReviews;
window.writeReview = writeReview;
window.submitReview = submitReview;
window.markReviewHelpful = markReviewHelpful;
window.reportReview = reportReview;
window.previewRating = previewRating;
window.resetRatingPreview = resetRatingPreview;
window.setRating = setRating;
window.toggleHelpful = toggleHelpful;