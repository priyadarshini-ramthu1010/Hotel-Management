// ==========================================
// PAYMENT MODULE
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    initPaymentPage();
});

function initPaymentPage() {
    const payForm = document.getElementById('payment-form');
    if (!payForm) return; // Not on payment page

    const params = new URLSearchParams(window.location.search);
    const bookingId = params.get('booking_id') || '9001';
    const amount = params.get('amount') || '7000';
    const customer = params.get('customer') || 'Rahul Sharma';

    // Populate billing values
    document.getElementById('details-booking-id').innerText = `#${bookingId}`;
    document.getElementById('details-customer-name').innerText = decodeURIComponent(customer);
    document.getElementById('details-amount').innerText = `₹${parseFloat(amount).toLocaleString('en-IN')}`;
    
    // Autofill credit card name preview
    const cardNamePreview = document.getElementById('card-holder-name');
    if (cardNamePreview) cardNamePreview.innerText = decodeURIComponent(customer);

    // Save to hidden forms
    document.getElementById('pay-booking-id').value = bookingId;
    document.getElementById('pay-customer').value = customer;
    document.getElementById('pay-amount').value = amount;

    togglePaymentInputs();
}

function updateCardNumber(input) {
    let val = input.value.replace(/\s?/g, '').trim();
    let formatted = '';
    for (let i = 0; i < val.length; i++) {
        if (i > 0 && i % 4 === 0) formatted += ' ';
        formatted += val[i];
    }
    input.value = formatted;

    const cardNumPreview = document.querySelector('.card-num');
    if (cardNumPreview) {
        cardNumPreview.innerText = formatted.length > 0 ? formatted : '•••• •••• •••• ••••';
    }
}

function togglePaymentInputs() {
    const method = document.getElementById('pay-method').value;
    const extraFields = document.getElementById('extra-payment-fields');
    const cardGraphic = document.getElementById('card-graphic-section');
    
    if (!extraFields) return;

    if (method === 'Credit Card' || method === 'Debit Card') {
        if (cardGraphic) cardGraphic.style.display = 'flex';
        extraFields.innerHTML = `
            <div class="form-group form-full-width">
                <label for="card-number-input">Card Number</label>
                <input type="text" id="card-number-input" placeholder="4111 2222 3333 4444" minlength="16" maxlength="19" oninput="updateCardNumber(this)" required>
            </div>
            <div class="form-group">
                <label>Expiry Date</label>
                <input type="text" placeholder="MM/YY" maxlength="5" required>
            </div>
            <div class="form-group">
                <label>CVV</label>
                <input type="password" placeholder="•••" maxlength="3" required>
            </div>
        `;
    } else if (method === 'UPI') {
        if (cardGraphic) cardGraphic.style.display = 'none';
        extraFields.innerHTML = `
            <div class="form-group form-full-width" style="text-align:center;">
                <div style="background:white; padding:0.8rem; display:inline-block; border-radius:12px; margin-bottom:0.5rem;">
                    <div style="width:120px; height:120px; background:repeating-linear-gradient(45deg, #f3f4f6, #f3f4f6 10px, #e5e7eb 10px, #e5e7eb 20px); display:flex; align-items:center; justify-content:center; color:#1e293b; font-weight:700; font-size:0.75rem; border:1px solid #d1d5db;">UPI QR SCANNER</div>
                </div>
                <p style="color:var(--text-secondary); font-size:0.85rem;">Scan this simulated UPI QR code with GPay, PhonePe, or BHIM.</p>
            </div>
        `;
    } else {
        if (cardGraphic) cardGraphic.style.display = 'none';
        extraFields.innerHTML = `
            <div class="form-group form-full-width">
                <p style="color:var(--text-secondary); font-size:0.9rem; text-align:center; padding:1rem; border:1px dashed var(--border-color); border-radius:10px;">Simulation doesn't require card input details. Proceed by checking out below.</p>
            </div>
        `;
    }
}

async function handlePaymentSubmit(event) {
    event.preventDefault();

    const booking_id = parseInt(document.getElementById('pay-booking-id').value);
    const customer_name = document.getElementById('pay-customer').value;
    const amount = parseFloat(document.getElementById('pay-amount').value);
    const payment_method = document.getElementById('pay-method').value;
    const payment_status = document.getElementById('pay-status').value;

    const payload = {
        booking_id,
        customer_name,
        amount,
        payment_method,
        payment_status
    };

    try {
        const btn = document.getElementById('pay-now-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Contacting Bank Server...';

        const response = await fetch('/payments/add/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (response.ok) {
            if (payment_status === 'Success') {
                showSuccessAnimation(data);
            } else {
                showToast(`Payment registered: Status is ${payment_status}`, 'warning');
                setTimeout(() => {
                    window.location.href = '/admin-dashboard/';
                }, 2000);
            }
        } else {
            showToast(data.error || 'Payment transaction rejected.', 'error');
            btn.disabled = false;
            btn.innerText = 'Pay & Confirm Booking';
        }
    } catch (e) {
        console.error(e);
        showToast('Gateway transaction timed out.', 'error');
        document.getElementById('pay-now-btn').disabled = false;
    }
}

function showSuccessAnimation(paymentDetails) {
    // Hide payment checkout view
    const mainSection = document.getElementById('payment-form').parentNode;
    mainSection.innerHTML = `
        <div style="text-align:center; padding: 2rem 0;" class="fade-in">
            <!-- Animated SVG Checkmark -->
            <svg width="80" height="80" viewBox="0 0 52 52" style="margin: 0 auto 1.5rem auto; display:block;">
                <circle cx="26" cy="26" r="25" fill="none" class="checkmark-circle" />
                <path fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" class="checkmark-check" />
            </svg>
            <h2 style="font-size:2.2rem; font-weight:800; color:#14b8a6; margin-bottom:0.5rem;">Booking Confirmed!</h2>
            <p style="color:var(--text-secondary); margin-bottom:2rem;">Your payment was processed successfully. Have a wonderful stay!</p>
            
            <!-- Receipt Card -->
            <div class="receipt-wrapper text-left" id="receipt-card" style="text-align:left; max-width:500px; margin:0 auto 2rem auto;">
                <div class="receipt-header">
                    <h3>LUXSTAY BOOKING INVOICE</h3>
                    <p style="font-size:0.85rem; color:var(--text-secondary); margin-top:0.2rem;">Receipt No: #LXR-${paymentDetails.payment_id}</p>
                </div>
                <div class="receipt-row">
                    <span>Booking ID</span>
                    <strong>#${paymentDetails.booking_id}</strong>
                </div>
                <div class="receipt-row">
                    <span>Customer Name</span>
                    <strong>${paymentDetails.customer_name}</strong>
                </div>
                <div class="receipt-row">
                    <span>Payment Method</span>
                    <strong>${paymentDetails.payment_method}</strong>
                </div>
                <div class="receipt-row">
                    <span>Transaction Status</span>
                    <strong style="color:#14b8a6;">Success / Paid</strong>
                </div>
                <div class="receipt-row total">
                    <span>Amount Paid</span>
                    <span>₹${paymentDetails.amount.toLocaleString('en-IN')}</span>
                </div>
            </div>

            <!-- Download and Print buttons -->
            <div style="display:flex; justify-content:center; gap:1rem;">
                <button class="card-btn" onclick="printReceipt()" style="background:#1e3a8a; color:white; display:flex; align-items:center; gap:0.5rem;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                    Print Receipt
                </button>
                <button class="card-btn" onclick="downloadInvoice(${paymentDetails.payment_id})" style="display:flex; align-items:center; gap:0.5rem;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Download Invoice (PDF)
                </button>
            </div>
            
            <a href="/admin-dashboard/" class="submit-btn" style="display:inline-block; width:auto; padding: 0.75rem 2rem; margin-top:2rem;">
                Go to Admin Dashboard
            </a>
        </div>
    `;
}

function printReceipt() {
    window.print();
}

function downloadInvoice(paymentId) {
    const element = document.getElementById('receipt-card');
    
    // Simple mock PDF download logic: create formatted HTML and trigger download
    const invoiceContent = element.outerHTML;
    const styleBlock = `
        <style>
            body { font-family: sans-serif; padding: 40px; background: white; color: black; }
            .receipt-wrapper { border: 1px solid #ccc; border-radius: 8px; padding: 30px; max-width: 500px; margin: 0 auto; }
            .receipt-header { text-align: center; border-bottom: 2px dashed #eee; padding-bottom: 20px; margin-bottom: 20px; }
            .receipt-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f9f9f9; }
            .receipt-row.total { font-size: 20px; font-weight: bold; border-top: 2px solid #ccc; padding-top: 15px; margin-top: 15px; }
        </style>
    `;
    
    const blob = new Blob([`<html><head><title>Invoice_${paymentId}</title>${styleBlock}</head><body>${invoiceContent}</body></html>`], { type: 'text/html' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Invoice_LuxStay_${paymentId}.html`;
    link.click();
    showToast('Invoice downloaded as HTML. Select print → save as PDF in browser if needed.', 'success');
}
