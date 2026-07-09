// ==========================================
// BOOKING CHEKOUT MODULE
// ==========================================

let customersList = [];
let hotelsList = [];
let roomsList = [];
let selectedRoomPrice = 0;

// Set default check-in values and bounds
function initBookingDateBounds() {
    const checkInInput = document.getElementById('book-check-in');
    const checkOutInput = document.getElementById('book-check-out');
    
    if (!checkInInput || !checkOutInput) return;
    
    const todayStr = new Date().toISOString().split('T')[0];
    checkInInput.min = todayStr;
    checkOutInput.min = todayStr;
}

async function initBookingPage() {
    initBookingDateBounds();

    const customerSelect = document.getElementById('book-customer');
    if (!customerSelect) return; // Not on booking page

    try {
        // Parallel fetching of database resources
        const [custRes, hotelRes, roomRes] = await Promise.all([
            fetch('/customers/'),
            fetch('/hotels/'),
            fetch('/rooms/')
        ]);

        if (custRes.ok && hotelRes.ok && roomRes.ok) {
            customersList = await custRes.json();
            hotelsList = await hotelRes.json();
            roomsList = await roomRes.json();

            // Populate customer dropdown
            customersList.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.full_name;
                opt.text = `${c.full_name} (${c.email})`;
                customerSelect.appendChild(opt);
            });

            // Auto select active registered user
            const activeCust = localStorage.getItem('active_customer_name');
            if (activeCust) {
                customerSelect.value = activeCust;
            }

            // Populate hotel dropdown
            const hotelSelect = document.getElementById('book-hotel');
            hotelsList.forEach(h => {
                const opt = document.createElement('option');
                opt.value = h.hotel_name;
                opt.text = h.hotel_name;
                hotelSelect.appendChild(opt);
            });

            // Process URL Context parameters (redirect from rooms page)
            const params = new URLSearchParams(window.location.search);
            const hotelParam = params.get('hotel');
            const roomParam = params.get('room');

            if (hotelParam) {
                hotelSelect.value = decodeURIComponent(hotelParam);
                await loadRoomsForHotel();
                
                if (roomParam) {
                    const roomSelect = document.getElementById('book-room');
                    roomSelect.value = roomParam;
                    updateRoomPrice();
                }
            }
        } else {
            showToast('Failed to load reservation lists.', 'error');
        }
    } catch (error) {
        console.error('Booking loading error:', error);
        showToast('Network error loading parameters.', 'error');
    }
}

async function loadRoomsForHotel() {
    const hotelName = document.getElementById('book-hotel').value;
    const roomSelect = document.getElementById('book-room');
    
    if (!roomSelect) return;

    roomSelect.innerHTML = '<option value="">-- Choose Room --</option>';
    selectedRoomPrice = 0;
    document.getElementById('summary-room-price').innerText = '₹0 / night';
    calculateTotalAmount();

    if (!hotelName) return;

    // Filter available rooms for this hotel
    const filteredRooms = roomsList.filter(r => r.hotel_name === hotelName && r.status === 'Available');
    
    filteredRooms.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r.room_number;
        opt.text = `No. ${r.room_number} - ${r.room_type} (₹${r.price})`;
        opt.dataset.price = r.price;
        roomSelect.appendChild(opt);
    });
}

function updateRoomPrice() {
    const roomSelect = document.getElementById('book-room');
    if (!roomSelect) return;
    
    const selectedOption = roomSelect.options[roomSelect.selectedIndex];
    
    if (selectedOption && selectedOption.value) {
        selectedRoomPrice = parseFloat(selectedOption.dataset.price);
        document.getElementById('summary-room-price').innerText = `₹${selectedRoomPrice.toLocaleString('en-IN')} / night`;
    } else {
        selectedRoomPrice = 0;
        document.getElementById('summary-room-price').innerText = '₹0 / night';
    }
    calculateTotalAmount();
}

function calculateTotalAmount() {
    const checkInVal = document.getElementById('book-check-in').value;
    const checkOutVal = document.getElementById('book-check-out').value;
    
    const nightsSpan = document.getElementById('summary-nights');
    const taxSpan = document.getElementById('summary-tax');
    const totalSpan = document.getElementById('summary-total');
    
    if (!nightsSpan || !totalSpan) return 0;

    if (!checkInVal || !checkOutVal || selectedRoomPrice === 0) {
        nightsSpan.innerText = '0 nights';
        if (taxSpan) taxSpan.innerText = '₹0';
        totalSpan.innerText = '₹0';
        return 0;
    }

    const d1 = new Date(checkInVal);
    const d2 = new Date(checkOutVal);
    
    // Set hours to 0 to compare days
    d1.setHours(0,0,0,0);
    d2.setHours(0,0,0,0);
    
    const timeDiff = d2.getTime() - d1.getTime();
    const nights = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    if (nights <= 0) {
        nightsSpan.innerText = 'Invalid Check-out Date';
        if (taxSpan) taxSpan.innerText = '₹0';
        totalSpan.innerText = '₹0';
        return 0;
    }

    const subtotal = nights * selectedRoomPrice;
    const gstTax = subtotal * 0.12; // 12% GST tax calculation
    const grandTotal = subtotal + gstTax;

    nightsSpan.innerText = `${nights} night${nights > 1 ? 's' : ''}`;
    if (taxSpan) taxSpan.innerText = `₹${gstTax.toLocaleString('en-IN')}`;
    totalSpan.innerText = `₹${grandTotal.toLocaleString('en-IN')}`;
    
    return grandTotal;
}

async function handleBooking(event) {
    event.preventDefault();
    
    const customer_name = document.getElementById('book-customer').value;
    const hotel_name = document.getElementById('book-hotel').value;
    const room_number = parseInt(document.getElementById('book-room').value);
    const check_in = document.getElementById('book-check-in').value;
    const check_out = document.getElementById('book-check-out').value;
    const total_amount = calculateTotalAmount();
    
    if (total_amount <= 0) {
        showToast('Please check dates and room configurations.', 'error');
        return;
    }

    const payload = {
        customer_name,
        hotel_name,
        room_number,
        check_in,
        check_out,
        total_amount,
        booking_status: 'Pending'
    };

    try {
        const btn = document.getElementById('confirm-booking-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Securing Reservation...';

        const response = await fetch('/bookings/add/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        
        if (response.ok) {
            showToast('Booking reserved! Loading payment gateway...', 'success');
            setTimeout(() => {
                window.location.href = `/payment-page/?booking_id=${data.booking_id}&amount=${data.total_amount}&customer=${encodeURIComponent(customer_name)}`;
            }, 1500);
        } else {
            showToast(data.error || 'Failed to submit booking request.', 'error');
            btn.disabled = false;
            btn.innerText = 'Confirm Reservation';
        }
    } catch (error) {
        console.error('Booking checkout error:', error);
        showToast('Gateway offline. Try again.', 'error');
        document.getElementById('confirm-booking-btn').disabled = false;
    }
}

// Bind load
document.addEventListener('DOMContentLoaded', initBookingPage);
