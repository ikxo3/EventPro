        // Initialize AOS
        AOS.init({
            duration: 1000,
            once: true,
            offset: 100,
            disable: window.innerWidth < 768
        });

        // Loader
        window.addEventListener('load', function() {
            setTimeout(function() {
                document.querySelector('.loader-wrapper').classList.add('fade-out');
            }, 1500);
        });

        // Navbar Scroll Effect
        window.addEventListener('scroll', function() {
            const navbar = document.querySelector('.navbar');
            const backToTop = document.querySelector('.back-to-top');
            
            if (window.scrollY > 100) {
                navbar.classList.add('scrolled');
                backToTop.classList.add('show');
            } else {
                navbar.classList.remove('scrolled');
                backToTop.classList.remove('show');
            }
        });

        // Smooth Scroll
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });

        // Mobile Menu Toggle
        function toggleMobileMenu() {
            const menu = document.getElementById('mobileMenu');
            const overlay = document.getElementById('menuOverlay');
            menu.classList.toggle('active');
            overlay.classList.toggle('active');
            
            if (menu.classList.contains('active')) {
                document.body.style.overflow = 'hidden';
            } else {
                document.body.style.overflow = '';
            }
        }

        // Close mobile menu on escape key
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                const menu = document.getElementById('mobileMenu');
                const overlay = document.getElementById('menuOverlay');
                if (menu.classList.contains('active')) {
                    menu.classList.remove('active');
                    overlay.classList.remove('active');
                    document.body.style.overflow = '';
                }
            }
        });

        // Scroll to features
        function scrollToFeatures() {
            document.querySelector('#features').scrollIntoView({
                behavior: 'smooth'
            });
        }

        // Scroll to top
        function scrollToTop() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }

        // Testimonials Slider
        let currentSlide = 0;
        const slides = document.querySelectorAll('.testimonial-card');
        const track = document.getElementById('testimonialsTrack');
        const dots = document.querySelectorAll('.slider-dot');

        function slideTestimonials(direction) {
            currentSlide += direction;
            if (currentSlide < 0) currentSlide = slides.length - 1;
            if (currentSlide >= slides.length) currentSlide = 0;
            
            track.style.transform = `translateX(-${currentSlide * 100}%)`;
            
            dots.forEach((dot, index) => {
                dot.classList.toggle('active', index === currentSlide);
            });
        }

        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                currentSlide = index;
                track.style.transform = `translateX(-${currentSlide * 100}%)`;
                
                dots.forEach(d => d.classList.remove('active'));
                dot.classList.add('active');
            });
        });

        // Auto slide
        setInterval(() => {
            slideTestimonials(1);
        }, 5000);

        // Counter Animation
        function animateNumbers() {
            const numbers = document.querySelectorAll('[data-count]');
            
            numbers.forEach(number => {
                const target = parseInt(number.getAttribute('data-count'));
                const current = parseInt(number.innerText);
                
                if (current !== target) {
                    const increment = target / 50;
                    let currentCount = 0;
                    
                    const updateCount = () => {
                        currentCount += increment;
                        if (currentCount < target) {
                            number.innerText = Math.ceil(currentCount) + '+';
                            requestAnimationFrame(updateCount);
                        } else {
                            number.innerText = target + '+';
                        }
                    };
                    
                    updateCount();
                }
            });
        }

        // Trigger counter when stats section is in view
        const statsSection = document.querySelector('.stats-section');
        let animated = false;

        window.addEventListener('scroll', function() {
            const statsPosition = statsSection.getBoundingClientRect().top;
            const screenPosition = window.innerHeight / 1.3;
            
            if (statsPosition < screenPosition && !animated) {
                animateNumbers();
                animated = true;
            }
        });

        // Newsletter subscription
        function subscribeNewsletter() {
            const email = document.querySelector('.newsletter-input').value;
            if (email) {
                showNotification('Successfully subscribed to newsletter!', 'success');
                document.querySelector('.newsletter-input').value = '';
            }
        }

        // Notification system
        function showNotification(message, type = 'info') {
            const notification = document.createElement('div');
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 1rem 2rem;
                background: ${type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #667eea, #764ba2)'};
                color: white;
                border-radius: 50px;
                box-shadow: 0 10px 30px rgba(0,0,0,0.2);
                z-index: 10000;
                animation: slideIn 0.3s ease;
                font-weight: 600;
                font-size: 0.9rem;
            `;
            notification.textContent = message;
            
            document.body.appendChild(notification);
            
            setTimeout(() => {
                notification.style.animation = 'slideOut 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }, 3000);
        }

        // Handle window resize
        window.addEventListener('resize', function() {
            if (window.innerWidth > 992) {
                const menu = document.getElementById('mobileMenu');
                const overlay = document.getElementById('menuOverlay');
                if (menu && menu.classList.contains('active')) {
                    menu.classList.remove('active');
                    overlay.classList.remove('active');
                    document.body.style.overflow = '';
                }
            }
            
            // Refresh AOS
            AOS.refresh();
        });

        // Add keyframe animations
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            
            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
            
            @keyframes rotate {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
            
            @keyframes slide {
                from { transform: translateX(-100%); }
                to { transform: translateX(100%); }
            }
        `;
        document.head.appendChild(style);
