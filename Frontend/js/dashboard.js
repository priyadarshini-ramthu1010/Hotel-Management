// ==========================================
// ADMIN DASHBOARD CORE MODULE
// ==========================================

let cache = {
    hotels: [],
    rooms: [],
    customers: [],
    bookings: [],
    payments: []
};

let activeSection = 'hotels';

// Chart instances tracker to destroy and reconstruct when dashboard updates
let charts = {
    revenue: null,
    bookings: null,
    occupancy: null,
    availability: null
};

// Initial Dashboard Refresh
async function initDashboardPage() {
    if (!document.getElementById('stat-hotels')) return; // Not on dashboard page
    
    // Setup listeners for modal forms
    const crudForm = document.getElementById('crud-form');
    if (crudForm) {
        crudForm.addEventListener('submit', handleModalSubmit);
    }
    
    await refreshDashboard();
}

async function refreshDashboard() {
    try {
        await Promise.all([
            fetchData('hotels'),
            fetchData('rooms'),
            fetchData('customers'),
            fetchData('bookings'),
            fetchData('payments')
        ]);
        
        updateStats();
        renderActiveTable();
        initCharts();
    } catch (e) {
        console.error("Dashboard refresh error:", e);
        showToast("Error updating administration workspace.", "error");
    }
}

async function fetchData(scope) {
    const res = await fetch(`/${scope}/`);
    if (res.ok) {
        cache[scope] = await res.json();
    } else {
        throw new Error(`API error fetching ${scope}`);
    }
}

function updateStats() {
    document.getElementById('stat-hotels').innerText = cache.hotels.length;
    
    const availableRooms = cache.rooms.filter(r => r.status === 'Available').length;
    document.getElementById('stat-rooms').innerText = availableRooms;
    
    document.getElementById('stat-customers').innerText = cache.customers.length;
    document.getElementById('stat-bookings').innerText = cache.bookings.length;
    
    const totalRev = cache.payments
        .filter(p => p.payment_status === 'Success')
        .reduce((sum, p) => sum + p.amount, 0);
    document.getElementById('stat-revenue').innerText = `₹${totalRev.toLocaleString('en-IN')}`;
}

function switchSection(section) {
    activeSection = section;
    
    // Sidebar highlight
    document.querySelectorAll('.admin-nav-item').forEach(item => item.classList.remove('active'));
    document.getElementById(`btn-sec-${section}`)?.classList.add('active');
    
    // Toggle block sections
    document.querySelectorAll('.admin-section').forEach(sec => sec.style.display = 'none');
    const targetSection = document.getElementById(`sec-${section}`);
    if (targetSection) targetSection.style.display = 'block';
    
    renderActiveTable();
}

function renderActiveTable() {
    const list = cache[activeSection];
    const tbody = document.getElementById(`table-body-${activeSection}`);
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (list.length === 0) {
        const colspan = tbody.closest('table').querySelectorAll('th').length;
        tbody.innerHTML = `<tr><td colspan="${colspan}" style="text-align:center; color:var(--text-secondary); padding: 2rem;">No items found in this catalog.</td></tr>`;
        return;
    }

    list.forEach(item => {
        let rowHtml = '';
        if (activeSection === 'hotels') {
            rowHtml = `
                <td>${item.hotel_id}</td>
                <td><strong>${item.hotel_name}</strong></td>
                <td>${item.location}</td>
                <td>${item.city}</td>
                <td>★ ${item.rating}</td>
                <td>${item.contact}</td>
                <td>${item.email}</td>
                <td>${renderActionButtons('hotels', item.hotel_id)}</td>
            `;
        } else if (activeSection === 'rooms') {
            const statusClass = item.status === 'Booked' ? 'booked' : 'available';
            rowHtml = `
                <td>${item.room_id}</td>
                <td>${item.hotel_name}</td>
                <td><strong>${item.room_number}</strong></td>
                <td>${item.room_type}</td>
                <td>₹${item.price.toLocaleString('en-IN')}</td>
                <td>${item.capacity} Guests</td>
                <td><span class="room-status-badge ${statusClass}">${item.status}</span></td>
                <td>${renderActionButtons('rooms', item.room_id)}</td>
            `;
        } else if (activeSection === 'customers') {
            rowHtml = `
                <td>${item.customer_id}</td>
                <td><strong>${item.full_name}</strong></td>
                <td>${item.email}</td>
                <td>${item.phone}</td>
                <td>${item.city}</td>
                <td>${item.address}</td>
                <td>${renderActionButtons('customers', item.customer_id)}</td>
            `;
        } else if (activeSection === 'bookings') {
            let badgeClass = 'room-status-badge ';
            if (item.booking_status === 'Confirmed') badgeClass += 'available';
            else if (item.booking_status === 'Pending') badgeClass += 'warning';
            else badgeClass += 'booked';
            
            rowHtml = `
                <td>${item.booking_id}</td>
                <td><strong>${item.customer_name}</strong></td>
                <td>${item.hotel_name}</td>
                <td>No. ${item.room_number}</td>
                <td>${item.check_in}</td>
                <td>${item.check_out}</td>
                <td>₹${item.total_amount.toLocaleString('en-IN')}</td>
                <td><span class="${badgeClass}">${item.booking_status}</span></td>
                <td>${renderActionButtons('bookings', item.booking_id)}</td>
            `;
        } else if (activeSection === 'payments') {
            let badgeClass = 'room-status-badge ';
            if (item.payment_status === 'Success') badgeClass += 'available';
            else if (item.payment_status === 'Pending') badgeClass += 'warning';
            else badgeClass += 'booked';
            
            rowHtml = `
                <td>${item.payment_id}</td>
                <td>#${item.booking_id}</td>
                <td><strong>${item.customer_name}</strong></td>
                <td>₹${item.amount.toLocaleString('en-IN')}</td>
                <td>${item.payment_method}</td>
                <td><span class="${badgeClass}">${item.payment_status}</span></td>
                <td>${renderActionButtons('payments', item.payment_id)}</td>
            `;
        }
        
        const tr = document.createElement('tr');
        tr.className = 'fade-in';
        tr.innerHTML = rowHtml;
        tbody.appendChild(tr);
    });
}

function renderActionButtons(scope, id) {
    return `
        <div class="action-btn-group">
            <button class="action-btn edit" onclick="openEditModal('${scope}', ${id})">Edit</button>
            <button class="action-btn delete" onclick="deleteRecord('${scope}', ${id})">Delete</button>
        </div>
    `;
}

// REST CRUD - DELETE
async function deleteRecord(scope, id) {
    if (!confirm(`Confirm deletion of ${scope.slice(0, -1)} ID #${id}?`)) return;

    try {
        const response = await fetch(`/${scope}/delete/${id}/`, {
            method: 'DELETE',
            headers: {
                'X-CSRFToken': getCookie('csrftoken')
            }
        });

        if (response.ok) {
            showToast('Record deleted successfully!', 'success');
            refreshDashboard();
        } else {
            const err = await response.json();
            showToast(err.error || 'Failed to delete record.', 'error');
        }
    } catch (e) {
        console.error(e);
        showToast('Network error during deletion check.', 'error');
    }
}

// REST CRUD - OPEN MODALS
function openAddModal(scope) {
    document.getElementById('modal-title').innerText = `Add ${scope.slice(0, -1).toUpperCase()}`;
    document.getElementById('modal-scope').value = scope;
    document.getElementById('modal-action').value = 'add';
    document.getElementById('modal-submit-btn').innerText = 'Add Record';
    
    populateFormFields(scope);
    document.getElementById('crud-modal').classList.add('active');
}

function openEditModal(scope, id) {
    document.getElementById('modal-title').innerText = `Edit ${scope.slice(0, -1).toUpperCase()} #${id}`;
    document.getElementById('modal-scope').value = scope;
    document.getElementById('modal-action').value = 'edit';
    document.getElementById('modal-record-id').value = id;
    document.getElementById('modal-submit-btn').innerText = 'Update Record';
    
    const record = cache[scope].find(item => {
        const key = `${scope.slice(0, -1)}_id`;
        return item[key] === id;
    });
    
    populateFormFields(scope, record);
    document.getElementById('crud-modal').classList.add('active');
}

function closeModal() {
    document.getElementById('crud-modal').classList.remove('active');
}

function populateFormFields(scope, record = null) {
    const container = document.getElementById('modal-form-fields');
    container.innerHTML = '';
    
    const setVal = (field) => record ? record[field] : '';
    
    if (scope === 'hotels') {
        container.innerHTML = `
            <div class="form-group"><label>Hotel Name</label><input type="text" id="f-hotel_name" value="${setVal('hotel_name')}" required></div>
            <div class="form-group"><label>Location</label><input type="text" id="f-location" value="${setVal('location')}" required></div>
            <div class="form-group"><label>City</label><input type="text" id="f-city" value="${setVal('city')}" required></div>
            <div class="form-group"><label>Rating (0.0 - 5.0)</label><input type="number" step="0.1" min="0" max="5" id="f-rating" value="${setVal('rating')}" required></div>
            <div class="form-group"><label>Contact</label><input type="text" id="f-contact" value="${setVal('contact')}" required></div>
            <div class="form-group"><label>Email</label><input type="email" id="f-email" value="${setVal('email')}" required></div>
        `;
    } else if (scope === 'rooms') {
        let hotelOptions = cache.hotels.map(h => `<option value="${h.hotel_name}" ${record && record.hotel_name === h.hotel_name ? 'selected' : ''}>${h.hotel_name}</option>`).join('');
        container.innerHTML = `
            <div class="form-group">
                <label>Hotel Name</label>
                <select id="f-hotel_name" required>${hotelOptions ? hotelOptions : '<option value="">-- Add a hotel first --</option>'}</select>
            </div>
            <div class="form-group"><label>Room Number</label><input type="number" id="f-room_number" value="${setVal('room_number')}" required></div>
            <div class="form-group">
                <label>Room Type</label>
                <select id="f-room_type" required>
                    <option value="Deluxe" ${record && record.room_type==='Deluxe' ? 'selected':''}>Deluxe</option>
                    <option value="Suite" ${record && record.room_type==='Suite' ? 'selected':''}>Suite</option>
                    <option value="Standard" ${record && record.room_type==='Standard' ? 'selected':''}>Standard</option>
                    <option value="Executive" ${record && record.room_type==='Executive' ? 'selected':''}>Executive</option>
                </select>
            </div>
            <div class="form-group"><label>Price per Night (₹)</label><input type="number" id="f-price" value="${setVal('price')}" required></div>
            <div class="form-group"><label>Capacity (Guests)</label><input type="number" id="f-capacity" value="${setVal('capacity')}" required></div>
            <div class="form-group">
                <label>Status</label>
                <select id="f-status" required>
                    <option value="Available" ${record && record.status==='Available' ? 'selected':''}>Available</option>
                    <option value="Booked" ${record && record.status==='Booked' ? 'selected':''}>Booked</option>
                </select>
            </div>
        `;
    } else if (scope === 'customers') {
        container.innerHTML = `
            <div class="form-group"><label>Full Name</label><input type="text" id="f-full_name" value="${setVal('full_name')}" required></div>
            <div class="form-group"><label>Email</label><input type="email" id="f-email" value="${setVal('email')}" required></div>
            <div class="form-group"><label>Phone</label><input type="text" id="f-phone" value="${setVal('phone')}" required></div>
            <div class="form-group"><label>City</label><input type="text" id="f-city" value="${setVal('city')}" required></div>
            <div class="form-group"><label>Address</label><input type="text" id="f-address" value="${setVal('address')}" required></div>
        `;
    } else if (scope === 'bookings') {
        let custOptions = cache.customers.map(c => `<option value="${c.full_name}" ${record && record.customer_name === c.full_name ? 'selected' : ''}>${c.full_name}</option>`).join('');
        let hotelOptions = cache.hotels.map(h => `<option value="${h.hotel_name}" ${record && record.hotel_name === h.hotel_name ? 'selected' : ''}>${h.hotel_name}</option>`).join('');
        container.innerHTML = `
            <div class="form-group"><label>Customer Name</label><select id="f-customer_name" required>${custOptions}</select></div>
            <div class="form-group"><label>Hotel Name</label><select id="f-hotel_name" required>${hotelOptions}</select></div>
            <div class="form-group"><label>Room Number</label><input type="number" id="f-room_number" value="${setVal('room_number')}" required></div>
            <div class="form-group"><label>Check-In Date</label><input type="date" id="f-check_in" value="${setVal('check_in')}" required></div>
            <div class="form-group"><label>Check-Out Date</label><input type="date" id="f-check_out" value="${setVal('check_out')}" required></div>
            <div class="form-group"><label>Total Amount (₹)</label><input type="number" id="f-total_amount" value="${setVal('total_amount')}" required></div>
            <div class="form-group">
                <label>Booking Status</label>
                <select id="f-booking_status" required>
                    <option value="Confirmed" ${record && record.booking_status==='Confirmed'?'selected':''}>Confirmed</option>
                    <option value="Pending" ${record && record.booking_status==='Pending'?'selected':''}>Pending</option>
                    <option value="Cancelled" ${record && record.booking_status==='Cancelled'?'selected':''}>Cancelled</option>
                </select>
            </div>
        `;
    } else if (scope === 'payments') {
        container.innerHTML = `
            <div class="form-group"><label>Booking ID</label><input type="number" id="f-booking_id" value="${setVal('booking_id')}" required></div>
            <div class="form-group"><label>Customer Name</label><input type="text" id="f-customer_name" value="${setVal('customer_name')}" required></div>
            <div class="form-group"><label>Amount Paid (₹)</label><input type="number" id="f-amount" value="${setVal('amount')}" required></div>
            <div class="form-group">
                <label>Payment Method</label>
                <select id="f-payment_method" required>
                    <option value="UPI" ${record && record.payment_method==='UPI'?'selected':''}>UPI</option>
                    <option value="Credit Card" ${record && record.payment_method==='Credit Card'?'selected':''}>Credit Card</option>
                    <option value="Debit Card" ${record && record.payment_method==='Debit Card'?'selected':''}>Debit Card</option>
                    <option value="Net Banking" ${record && record.payment_method==='Net Banking'?'selected':''}>Net Banking</option>
                    <option value="Cash" ${record && record.payment_method==='Cash'?'selected':''}>Cash</option>
                </select>
            </div>
            <div class="form-group">
                <label>Payment Status</label>
                <select id="f-payment_status" required>
                    <option value="Success" ${record && record.payment_status==='Success'?'selected':''}>Success</option>
                    <option value="Pending" ${record && record.payment_status==='Pending'?'selected':''}>Pending</option>
                    <option value="Failed" ${record && record.payment_status==='Failed'?'selected':''}>Failed</option>
                </select>
            </div>
        `;
    }
}

// REST CRUD - CREATE / UPDATE SUBMIT
async function handleModalSubmit(event) {
    event.preventDefault();
    
    const scope = document.getElementById('modal-scope').value;
    const action = document.getElementById('modal-action').value;
    const id = document.getElementById('modal-record-id').value;
    
    const payload = {};
    if (scope === 'hotels') {
        payload.hotel_name = document.getElementById('f-hotel_name').value.trim();
        payload.location = document.getElementById('f-location').value.trim();
        payload.city = document.getElementById('f-city').value.trim();
        payload.rating = parseFloat(document.getElementById('f-rating').value);
        payload.contact = document.getElementById('f-contact').value.trim();
        payload.email = document.getElementById('f-email').value.trim();
    } else if (scope === 'rooms') {
        payload.hotel_name = document.getElementById('f-hotel_name').value;
        payload.room_number = parseInt(document.getElementById('f-room_number').value);
        payload.room_type = document.getElementById('f-room_type').value;
        payload.price = parseFloat(document.getElementById('f-price').value);
        payload.capacity = parseInt(document.getElementById('f-capacity').value);
        payload.status = document.getElementById('f-status').value;
    } else if (scope === 'customers') {
        payload.full_name = document.getElementById('f-full_name').value.trim();
        payload.email = document.getElementById('f-email').value.trim();
        payload.phone = document.getElementById('f-phone').value.trim();
        payload.city = document.getElementById('f-city').value.trim();
        payload.address = document.getElementById('f-address').value.trim();
    } else if (scope === 'bookings') {
        payload.customer_name = document.getElementById('f-customer_name').value;
        payload.hotel_name = document.getElementById('f-hotel_name').value;
        payload.room_number = parseInt(document.getElementById('f-room_number').value);
        payload.check_in = document.getElementById('f-check_in').value;
        payload.check_out = document.getElementById('f-check_out').value;
        payload.total_amount = parseFloat(document.getElementById('f-total_amount').value);
        payload.booking_status = document.getElementById('f-booking_status').value;
    } else if (scope === 'payments') {
        payload.booking_id = parseInt(document.getElementById('f-booking_id').value);
        payload.customer_name = document.getElementById('f-customer_name').value.trim();
        payload.amount = parseFloat(document.getElementById('f-amount').value);
        payload.payment_method = document.getElementById('f-payment_method').value;
        payload.payment_status = document.getElementById('f-payment_status').value;
    }

    let url = `/${scope}/add/`;
    let method = 'POST';
    
    if (action === 'edit') {
        url = `/${scope}/update/${id}/`;
        method = 'PUT';
    }

    try {
        const submitBtn = document.getElementById('modal-submit-btn');
        submitBtn.disabled = true;
        submitBtn.innerText = 'Syncing...';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            showToast(`Record synced with ${scope} database.`, 'success');
            closeModal();
            refreshDashboard();
        } else {
            const err = await response.json();
            showToast(err.error || 'Server processing error.', 'error');
            submitBtn.disabled = false;
            submitBtn.innerText = action === 'edit' ? 'Update Record' : 'Add Record';
        }
    } catch (e) {
        console.error(e);
        showToast('Network error saving records.', 'error');
        document.getElementById('modal-submit-btn').disabled = false;
    }
}

// Helper CSRF extraction
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// ==========================================
// VISUAL GRAPHICS AND STAT CHARTS (CHART.JS)
// ==========================================
function initCharts() {
    if (typeof Chart === 'undefined') return; // Skip if CDN didn't load
    
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#475569';

    // 1. Chart: Monthly Revenue
    const ctxRevenue = document.getElementById('chart-revenue')?.getContext('2d');
    if (ctxRevenue) {
        if (charts.revenue) charts.revenue.destroy();
        
        // Sum revenue by month (mock dates map)
        let revenueMap = { "Jan": 0, "Feb": 0, "Mar": 0, "Apr": 0, "May": 0, "Jun": 0, "Jul": 14000, "Aug": 0, "Sep": 0, "Oct": 0, "Nov": 0, "Dec": 0 };
        cache.payments.filter(p => p.payment_status === 'Success').forEach(p => {
            // Assume payments belong to active billing month
            revenueMap["Jul"] += p.amount;
        });

        charts.revenue = new Chart(ctxRevenue, {
            type: 'line',
            data: {
                labels: Object.keys(revenueMap),
                datasets: [{
                    label: 'Monthly Revenue (₹)',
                    data: Object.values(revenueMap),
                    borderColor: '#d4af37',
                    backgroundColor: 'rgba(212, 175, 55, 0.15)',
                    fill: true,
                    tension: 0.35,
                    borderWidth: 2.5
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { color: gridColor }, ticks: { color: textColor } },
                    y: { grid: { color: gridColor }, ticks: { color: textColor } }
                }
            }
        });
    }

    // 2. Chart: Booking Statistics
    const ctxBookings = document.getElementById('chart-bookings')?.getContext('2d');
    if (ctxBookings) {
        if (charts.bookings) charts.bookings.destroy();
        
        const confirmed = cache.bookings.filter(b => b.booking_status === 'Confirmed').length;
        const pending = cache.bookings.filter(b => b.booking_status === 'Pending').length;
        const cancelled = cache.bookings.filter(b => b.booking_status === 'Cancelled').length;

        charts.bookings = new Chart(ctxBookings, {
            type: 'bar',
            data: {
                labels: ['Confirmed', 'Pending', 'Cancelled'],
                datasets: [{
                    data: [confirmed, pending, cancelled],
                    backgroundColor: ['#0d9488', '#f59e0b', '#ef4444'],
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { display: false }, ticks: { color: textColor } },
                    y: { grid: { color: gridColor }, ticks: { color: textColor } }
                }
            }
        });
    }

    // 3. Chart: Occupancy Rate
    const ctxOccupancy = document.getElementById('chart-occupancy')?.getContext('2d');
    if (ctxOccupancy) {
        if (charts.occupancy) charts.occupancy.destroy();
        
        const bookedRooms = cache.rooms.filter(r => r.status === 'Booked').length;
        const availableRooms = cache.rooms.filter(r => r.status === 'Available').length;

        charts.occupancy = new Chart(ctxOccupancy, {
            type: 'doughnut',
            data: {
                labels: ['Booked', 'Available'],
                datasets: [{
                    data: [bookedRooms, availableRooms],
                    backgroundColor: ['#ef4444', '#0d9488'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { position: 'bottom', labels: { color: textColor } } },
                cutout: '70%'
            }
        });
    }

    // 4. Chart: Room Type Availability
    const ctxAvailability = document.getElementById('chart-availability')?.getContext('2d');
    if (ctxAvailability) {
        if (charts.availability) charts.availability.destroy();

        // Count room categories
        const deluxeCount = cache.rooms.filter(r => r.room_type === 'Deluxe').length;
        const suiteCount = cache.rooms.filter(r => r.room_type === 'Suite').length;
        const standardCount = cache.rooms.filter(r => r.room_type === 'Standard').length;
        const execCount = cache.rooms.filter(r => r.room_type === 'Executive').length;

        charts.availability = new Chart(ctxAvailability, {
            type: 'pie',
            data: {
                labels: ['Deluxe', 'Suite', 'Standard', 'Executive'],
                datasets: [{
                    data: [deluxeCount, suiteCount, standardCount, execCount],
                    backgroundColor: ['#d4af37', '#1e3a8a', '#0d9488', '#8b5cf6'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
            }
        });
    }
}

// Re-draw charts when theme toggle finishes
window.addEventListener('click', (e) => {
    if (e.target.closest('#theme-toggle-btn')) {
        setTimeout(initCharts, 350);
    }
});

// Bind initiation
document.addEventListener('DOMContentLoaded', initDashboardPage);
