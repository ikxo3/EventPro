// ==================== ORGANISER RATINGS FUNCTIONS - API INTEGRATED ====================
// File: Organizer page/js/ratings.js

function loadRatings() {
    const ratingCounts = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};
    reviews.forEach(r => {
        if (r.rating >= 1 && r.rating <= 5) ratingCounts[Math.floor(r.rating)]++;
    });
    
    const total = reviews.length;
    
    if (total > 0) {
        updateRatingBar(5, ratingCounts[5], total);
        updateRatingBar(4, ratingCounts[4], total);
        updateRatingBar(3, ratingCounts[3], total);
        updateRatingBar(2, ratingCounts[2], total);
        updateRatingBar(1, ratingCounts[1], total);
    }
    
    // Update rating display
    const avgRating = total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0;
    const ratingNumberEl = document.querySelector('.rating-number');
    const ratingStarsEl = document.querySelector('.rating-stars');
    const ratingCountEl = document.querySelector('.rating-count');
    
    if (ratingNumberEl) ratingNumberEl.textContent = avgRating.toFixed(1);
    if (ratingStarsEl) ratingStarsEl.innerHTML = getRatingStars(avgRating);
    if (ratingCountEl) ratingCountEl.textContent = `Based on ${total} reviews`;
}

function updateRatingBar(star, count, total) {
    const percentage = total > 0 ? (count / total * 100) : 0;
    const bars = document.querySelectorAll('.rating-bar-fill');
    const counts = document.querySelectorAll('.rating-bar-item span:last-child');
    
    // This is a simplified approach - in production, use proper selectors
    if (bars[5 - star]) bars[5 - star].style.width = percentage + '%';
    if (counts[5 - star]) counts[5 - star].textContent = count;
}

function loadReviews(filter = 'all') {
    const container = document.getElementById('reviewsList');
    if (!container) return;

    if (reviews.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: rgba(255,255,255,0.6);">
                <i class="fas fa-star" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                <p>No reviews yet</p>
            </div>
        `;
        return;
    }

    container.innerHTML = reviews.map(review => createReviewCard(review)).join('');
}

function createReviewCard(review) {
    return `
        <div class="review-card">
            <div class="review-header">
                <div class="reviewer-info">
                    <div class="reviewer-avatar">${review.avatar}</div>
                    <div class="reviewer-details">
                        <h4>${escapeHtml(review.client)}</h4>
                        <p>${escapeHtml(review.event)}</p>
                    </div>
                </div>
                <div class="review-rating">
                    ${Array(review.rating).fill('<i class="fas fa-star"></i>').join('')}
                    ${Array(5 - review.rating).fill('<i class="far fa-star"></i>').join('')}
                </div>
            </div>
            <div class="review-content">
                "${escapeHtml(review.comment)}"
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div class="review-date">
                    <i class="far fa-calendar"></i> ${formatDate(review.date)}
                </div>
                <div style="display: flex; gap: 10px;">
                    <button class="btn btn-outline btn-sm" onclick="markReviewHelpful(${review.id})">
                        <i class="far fa-thumbs-up"></i> Helpful (${review.helpful || 0})
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="reportReview(${review.id})">
                        <i class="far fa-flag"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

async function markReviewHelpful(reviewId) {
    try {
        await apiRequest(`reviews/${reviewId}/helpful/`, 'POST');
        
        const review = reviews.find(r => r.id === reviewId);
        if (review) {
            review.helpful = (review.helpful || 0) + 1;
            loadReviews();
        }
        showToast('Thank you for your feedback!', 'success');
    } catch (error) {
        console.error('Failed to mark helpful:', error);
        showToast('Failed to mark review', 'error');
    }
}

function reportReview(reviewId) {
    showToast('Review reported to admin', 'info');
}