// ==========================================
// HOTELS PAGE MODULE
// ==========================================

let allHotels = [];
let allRooms = [];
let currentPage = 1;
const hotelsPerPage = 6;

async function initHotelsPage() {
    const grid = document.getElementById('hotels-grid');
    if (!grid) return;

    try {
        // Fetch hotels & rooms in parallel to compute starting prices
        const [hotelsRes, roomsRes] = await Promise.all([
            fetch('/hotels/'),
            fetch('/rooms/')
        ]);

        if (hotelsRes.ok && roomsRes.ok) {
            allHotels = await hotelsRes.json();
            allRooms = await roomsRes.json();
            
            // Sync starting price from room listings
            allHotels.forEach(hotel => {
                const hotelRooms = allRooms.filter(r => r.hotel_name === hotel.hotel_name);
                if (hotelRooms.length > 0) {
                    hotel.starting_price = Math.min(...hotelRooms.map(r => r.price));
                } else {
                    hotel.starting_price = null; // No price data
                }
            });

            // Parse URL Parameters (if coming from search bar)
            const params = new URLSearchParams(window.location.search);
            const cityParam = params.get('city');
            const ratingParam = params.get('rating');

            if (cityParam) {
                const cityInput = document.getElementById('filter-city');
                if (cityInput) cityInput.value = cityParam;
            }
            if (ratingParam) {
                const ratingSelect = document.getElementById('filter-rating');
                if (ratingSelect) ratingSelect.value = ratingParam;
            }

            filterHotels();
        } else {
            showToast('Failed to fetch hotels from the database.', 'error');
        }
    } catch (error) {
        console.error('Hotels init error:', error);
        showToast('Network error loading accommodations.', 'error');
    }
}

function filterHotels() {
    const nameVal = document.getElementById('filter-name')?.value.toLowerCase().trim() || '';
    const cityVal = document.getElementById('filter-city')?.value.toLowerCase().trim() || '';
    const ratingVal = document.getElementById('filter-rating')?.value || '';
    const sortVal = document.getElementById('sort-price')?.value || '';

    let filtered = allHotels.filter(hotel => {
        const matchesName = !nameVal || hotel.hotel_name.toLowerCase().includes(nameVal);
        const matchesCity = !cityVal || hotel.city.toLowerCase().includes(cityVal);
        const matchesRating = !ratingVal || hotel.rating >= parseFloat(ratingVal);
        return matchesName && matchesCity && matchesRating;
    });

    // Sorting by starting price
    if (sortVal === 'low-high') {
        filtered.sort((a, b) => {
            const priceA = a.starting_price ?? Infinity;
            const priceB = b.starting_price ?? Infinity;
            return priceA - priceB;
        });
    } else if (sortVal === 'high-low') {
        filtered.sort((a, b) => {
            const priceA = a.starting_price ?? -1;
            const priceB = b.starting_price ?? -1;
            return priceB - priceA;
        });
    }

    currentPage = 1; // Reset to page 1 on filter
    renderHotelsGrid(filtered);
}

function renderHotelsGrid(hotels) {
    const grid = document.getElementById('hotels-grid');
    if (!grid) return;

    if (hotels.length === 0) {
        grid.innerHTML = `
            <div class="glass-card" style="padding: 4rem; text-align: center; grid-column: span 3; width: 100%;">
                <p style="color: var(--text-secondary); font-size:1.15rem;">No premium hotels match your selection.</p>
            </div>
        `;
        renderPaginationControls(0);
        return;
    }

    // Pagination slice
    const startIndex = (currentPage - 1) * hotelsPerPage;
    const endIndex = startIndex + hotelsPerPage;
    const paginatedHotels = hotels.slice(startIndex, endIndex);

    const wishlist = getWishlist();

    grid.innerHTML = '';
    paginatedHotels.forEach(hotel => {
        const isWishlisted = wishlist.includes(hotel.hotel_name) ? 'active' : '';
        const priceLabel = hotel.starting_price ? `₹${hotel.starting_price.toLocaleString('en-IN')} <span>/ night</span>` : 'N/A <span>(No Rooms)</span>';

        grid.innerHTML += `
            <div class="glass-card hotel-card fade-in">
                <div class="card-img-placeholder">
                    ${hotel.city} Escape
                    <!-- Wishlist heart toggle -->
                    <button class="wishlist-heart-btn ${isWishlisted}" data-hotel="${hotel.hotel_name}" onclick="handleWishlistClick(event, '${hotel.hotel_name}')">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                    </button>
                    <!-- Rating indicator -->
                    <div class="rating-badge">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                        ${hotel.rating}
                    </div>
                </div>
                <div class="card-content">
                    <h3 class="card-title">${hotel.hotel_name}</h3>
                    <div class="card-location">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        ${hotel.location}, ${hotel.city}
                    </div>
                    
                    <div class="card-facilities">
                        <span class="facility-tag">Free Wi-Fi</span>
                        <span class="facility-tag">Swimming Pool</span>
                        <span class="facility-tag">Spa & Gym</span>
                    </div>
                    
                    <div style="font-size:0.85rem; color:var(--text-secondary); margin-bottom: 1.2rem; display:flex; flex-direction:column; gap:0.2rem;">
                        <div><strong>Phone:</strong> ${hotel.contact}</div>
                        <div><strong>Email:</strong> ${hotel.email}</div>
                    </div>

                    <div class="card-details">
                        <div class="card-price">
                            ${priceLabel}
                        </div>
                        <button class="card-btn" onclick="bookHotelRooms('${hotel.hotel_name}')">View Rooms</button>
                    </div>
                </div>
            </div>
        `;
    });

    renderPaginationControls(hotels.length);
}

function handleWishlistClick(event, hotelName) {
    event.stopPropagation();
    toggleWishlist(hotelName);
}

function renderPaginationControls(totalHotels) {
    let paginationDiv = document.getElementById('pagination-controls');
    if (!paginationDiv) {
        paginationDiv = document.createElement('div');
        paginationDiv.id = 'pagination-controls';
        paginationDiv.style.cssText = 'display:flex; justify-content:center; align-items:center; gap:1.5rem; margin-top:3rem; grid-column:span 3;';
        document.getElementById('hotels-grid').parentNode.appendChild(paginationDiv);
    }

    const totalPages = Math.ceil(totalHotels / hotelsPerPage);
    if (totalPages <= 1) {
        paginationDiv.innerHTML = '';
        return;
    }

    paginationDiv.innerHTML = `
        <button class="card-btn" style="background:rgba(255,255,255,0.06);" ${currentPage === 1 ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} onclick="changePage(-1)">
            Previous
        </button>
        <span style="font-weight:600; font-size:0.95rem;">Page ${currentPage} of ${totalPages}</span>
        <button class="card-btn" style="background:rgba(255,255,255,0.06);" ${currentPage === totalPages ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} onclick="changePage(1)">
            Next
        </button>
    `;
}

function changePage(direction) {
    currentPage += direction;
    // Re-filter/render with active criteria
    const nameVal = document.getElementById('filter-name')?.value.toLowerCase().trim() || '';
    const cityVal = document.getElementById('filter-city')?.value.toLowerCase().trim() || '';
    const ratingVal = document.getElementById('filter-rating')?.value || '';
    const sortVal = document.getElementById('sort-price')?.value || '';

    let filtered = allHotels.filter(hotel => {
        const matchesName = !nameVal || hotel.hotel_name.toLowerCase().includes(nameVal);
        const matchesCity = !cityVal || hotel.city.toLowerCase().includes(cityVal);
        const matchesRating = !ratingVal || hotel.rating >= parseFloat(ratingVal);
        return matchesName && matchesCity && matchesRating;
    });

    if (sortVal === 'low-high') {
        filtered.sort((a, b) => (a.starting_price ?? Infinity) - (b.starting_price ?? Infinity));
    } else if (sortVal === 'high-low') {
        filtered.sort((a, b) => (b.starting_price ?? -1) - (a.starting_price ?? -1));
    }

    renderHotelsGrid(filtered);
    window.scrollTo({ top: 150, behavior: 'smooth' });
}

function clearFilters() {
    const nameInput = document.getElementById('filter-name');
    const cityInput = document.getElementById('filter-city');
    const ratingSelect = document.getElementById('filter-rating');
    const sortSelect = document.getElementById('sort-price');

    if (nameInput) nameInput.value = '';
    if (cityInput) cityInput.value = '';
    if (ratingSelect) ratingSelect.value = '';
    if (sortSelect) sortSelect.value = '';

    filterHotels();
}

function bookHotelRooms(hotelName) {
    trackRecentlyViewed(hotelName);
    window.location.href = `/rooms-page/?hotel=${encodeURIComponent(hotelName)}`;
}

// Initial fire
document.addEventListener('DOMContentLoaded', initHotelsPage);
