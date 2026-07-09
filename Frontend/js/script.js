// ==========================================
// CORE COMMON UTILITIES (DARK MODE, TOASTS)
// ==========================================

// 1. Toast Notification Utility
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type} fade-in`;
    
    let icon = '';
    if (type === 'success') {
        icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color:#d4af37;"><polyline points="20 6 9 17 4 12"/></svg>';
    } else if (type === 'error') {
        icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color:#ef4444;"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
    } else {
        icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color:#f59e0b;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
    }
    
    toast.innerHTML = `${icon} <span style="margin-left:0.5rem;">${message}</span>`;
    container.appendChild(toast);
    
    // Auto remove toast
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(15px) scale(0.95)';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3500);
}

// 2. Dark/Light Theme Switching
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
    showToast(`Switched to ${newTheme === 'dark' ? 'Dark' : 'Light'} Mode`, 'success');
}

function updateThemeIcon(theme) {
    const iconBtn = document.getElementById('theme-toggle-btn');
    if (!iconBtn) return;
    
    if (theme === 'light') {
        // Moon icon for switching to dark
        iconBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    } else {
        // Sun icon for switching to light
        iconBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
    }
}

// 3. Back To Top scroll
function initBackToTop() {
    const btn = document.getElementById('back-to-top-btn');
    if (!btn) return;
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 400) {
            btn.classList.add('visible');
        } else {
            btn.classList.remove('visible');
        }
    });
    
    btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// 4. Wishlist & Favorites Management
function getWishlist() {
    return JSON.parse(localStorage.getItem('wishlist') || '[]');
}

function toggleWishlist(hotelName) {
    let wishlist = getWishlist();
    const index = wishlist.indexOf(hotelName);
    
    if (index === -1) {
        wishlist.push(hotelName);
        showToast(`${hotelName} added to favorites!`, 'success');
    } else {
        wishlist.splice(index, 1);
        showToast(`${hotelName} removed from favorites.`, 'success');
    }
    
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    
    // Toggle class on buttons in the view if present
    document.querySelectorAll(`.wishlist-heart-btn[data-hotel="${hotelName}"]`).forEach(btn => {
        btn.classList.toggle('active');
    });
}

// 5. Recently Viewed Hotels
function trackRecentlyViewed(hotelName) {
    let viewed = JSON.parse(localStorage.getItem('recently_viewed') || '[]');
    // Remove if already exists to move to front
    const index = viewed.indexOf(hotelName);
    if (index !== -1) {
        viewed.splice(index, 1);
    }
    viewed.unshift(hotelName);
    // Limit to 4 items
    if (viewed.length > 4) {
        viewed.pop();
    }
    localStorage.setItem('recently_viewed', JSON.stringify(viewed));
}

// Page load activations
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initBackToTop();
});
