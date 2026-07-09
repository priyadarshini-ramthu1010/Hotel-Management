// ==========================================
// ROOMS PAGE MODULE
// ==========================================

let allRooms = [];

async function initRoomsPage() {
    const grid = document.getElementById('rooms-grid');
    if (!grid) return;

    try {
        const response = await fetch('/rooms/');
        if (response.ok) {
            allRooms = await response.json();
            
            // Check for hotel query parameter to pre-fill filter
            const params = new URLSearchParams(window.location.search);
            const hotelParam = params.get('hotel');
            if (hotelParam) {
                const hotelInput = document.getElementById('filter-hotel');
                if (hotelInput) {
                    hotelInput.value = decodeURIComponent(hotelParam);
                    const pageTitle = document.getElementById('page-title');
                    if (pageTitle) pageTitle.innerText = `${decodeURIComponent(hotelParam)} - Rooms`;
                }
                
                // Set default status filter to empty to show all rooms for this hotel
                const statusSelect = document.getElementById('filter-status');
                if (statusSelect) statusSelect.value = '';
            }

            filterRooms();
        } else {
            showToast('Failed to fetch room directory.', 'error');
        }
    } catch (error) {
        console.error('Rooms loading error:', error);
        showToast('Network error loading room availability.', 'error');
    }
}

function filterRooms() {
    const hotelVal = document.getElementById('filter-hotel')?.value.toLowerCase().trim() || '';
    const typeVal = document.getElementById('filter-type')?.value || '';
    const statusVal = document.getElementById('filter-status')?.value || '';
    const capacityVal = document.getElementById('filter-capacity')?.value || '';
    const priceMaxVal = document.getElementById('filter-price-max')?.value || '';

    // If max price is specified, update label
    const priceLabel = document.getElementById('price-range-val');
    if (priceLabel && priceMaxVal) {
        priceLabel.innerText = `₹${parseFloat(priceMaxVal).toLocaleString('en-IN')}`;
    }

    let filtered = allRooms.filter(room => {
        const matchesHotel = !hotelVal || room.hotel_name.toLowerCase().includes(hotelVal);
        const matchesType = !typeVal || room.room_type === typeVal;
        const matchesStatus = !statusVal || room.status === statusVal;
        const matchesCapacity = !capacityVal || room.capacity >= parseInt(capacityVal);
        const matchesPrice = !priceMaxVal || room.price <= parseFloat(priceMaxVal);
        return matchesHotel && matchesType && matchesStatus && matchesCapacity && matchesPrice;
    });

    // Sort by price low-high by default
    filtered.sort((a, b) => a.price - b.price);

    renderRoomsGrid(filtered);
}

function renderRoomsGrid(rooms) {
    const grid = document.getElementById('rooms-grid');
    if (!grid) return;

    if (rooms.length === 0) {
        grid.innerHTML = `
            <div class="glass-card" style="padding: 4rem; text-align: center; grid-column: span 3; width: 100%;">
                <p style="color: var(--text-secondary); font-size:1.15rem;">No rooms available matching these filter rules.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = '';
    rooms.forEach(room => {
        const isBooked = room.status === 'Booked';
        const statusClass = isBooked ? 'booked' : 'available';

        grid.innerHTML += `
            <div class="glass-card room-card fade-in">
                <div class="card-img-placeholder">
                    Room No. ${room.room_number}
                    <div style="position: absolute; top: 1rem; right: 1rem;">
                        <span class="room-status-badge ${statusClass}">${room.status}</span>
                    </div>
                </div>
                <div class="card-content">
                    <span style="font-size: 0.8rem; color: var(--gold-color); font-weight:700; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:0.2rem;">
                        ${room.hotel_name}
                    </span>
                    <h3 class="card-title">${room.room_type} Room</h3>
                    
                    <div style="display:flex; flex-wrap:wrap; gap: 1rem; color:var(--text-secondary); font-size:0.9rem; margin-bottom: 1.5rem; margin-top:0.4rem;">
                        <div style="display:flex; align-items:center; gap:0.4rem;">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                            Cap: ${room.capacity} Guests
                        </div>
                        <div>•</div>
                        <div>ID: ${room.room_id}</div>
                    </div>

                    <div class="card-details" style="margin-top:auto;">
                        <div class="card-price">
                            ₹${room.price.toLocaleString('en-IN')}<span>/ night</span>
                        </div>
                        ${isBooked ? 
                            `<button class="card-btn" style="background:rgba(239, 68, 68, 0.1); color:rgba(239,68,68,0.5); cursor:not-allowed; border: 1px solid rgba(239, 68, 68, 0.2); box-shadow:none;" disabled>Booked</button>` : 
                            `<button class="card-btn" onclick="redirectToBooking('${encodeURIComponent(room.hotel_name)}', ${room.room_number}, ${room.price})">Book Now</button>`
                        }
                    </div>
                </div>
            </div>
        `;
    });
}

function redirectToBooking(hotel, number, price) {
    window.location.href = `/booking-page/?hotel=${hotel}&room=${number}&price=${price}`;
}

// Initial fire
document.addEventListener('DOMContentLoaded', initRoomsPage);
