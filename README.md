# Premium Hotel Booking Management System

A world-class, production-quality Hotel Booking Management System simulated like Airbnb, Booking.com, and OYO. The platform features responsive layouts, a dark/light mode toggle, analytics statistics charts, dynamic checks, and receipt printing options.

Serving 20 REST APIs built in Python/Django communicating via JavaScript Fetch API to a MongoDB Atlas cluster database.

---

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3 (Vanilla grids/flexbox), JavaScript ES6 (Fetch API, Async/Await)
- **Backend**: Django (RESTful Controllers)
- **Database**: MongoDB Atlas using PyMongo (configured with sequential auto-incrementing IDs)
- **Visuals & Charts**: Chart.js (Monthly Revenue, Bookings Distribution, Occupancy Ratio, Category Share)
- **Icons & Typography**: Font Awesome v6, Google Fonts (Poppins)
- **Testing**: Django TestCase Suite, Postman

---

## 📂 Project Directory Structure

```
HotelBookingSystem/
├── Backend/
│   ├── __init__.py
│   ├── db.py               # PyMongo Atlas connection & counter sequence generator
│   ├── settings.py         # Configured to serve Frontend/ templates and assets
│   ├── urls.py             # Route definitions for all pages and APIs
│   ├── views.py            # REST APIs and Page routers
│   └── tests.py            # TestCase for all 20 API endpoints
├── Frontend/
│   ├── index.html          # Hero section, Destinations, Wishlist, FAQs
│   ├── hotels.html         # Live searches, rating filters, price sorting, and pagination
│   ├── rooms.html          # Availability checklists and capacity slider filters
│   ├── customers.html      # Email and Phone formatted guest registration
│   ├── booking.html        # Night counters and 12% GST tax calculators
│   ├── payment.html        # Animated success checks and receipts
│   ├── dashboard.html      # Stats dashboard widgets and Chart.js integration
│   ├── css/
│   │   ├── style.css       # Core dark/light mode parameters and design systems
│   │   ├── responsive.css  # Mobile and tablet viewport adapters
│   │   └── animations.css  # Shimmer loaders, fade-ins, and checks
│   └── js/
│       ├── script.js       # Shared toasts, theme switchers, and local storage wishlists
│       ├── hotels.js       # Live catalog controllers
│       ├── rooms.js        # Rooms availability checklist
│       ├── booking.js      # Booking fee calculation and POST trigger
│       ├── payment.js      # Card numbers validator, printing, and receipts
│       └── dashboard.js    # Statistics canvas drawer and CRUD modal toggles
├── db.json                 # Automatic fallback local Database storage
├── requirements.txt        # Package configuration list
├── .env                    # Active environment variables
├── README.md               # Documentation guide
└── HotelBookingManagementSystem.postman_collection.json
```

---

## 💡 Fail-Safe Database Fallback

To make this project runnable instantly out of the box without requiring manual database creation, we built a database manager (`Backend/db.py`):
1. When `USE_MOCK_DB=True` in `.env` (or if MongoDB Atlas is unconfigured), the system automatically operates on a local JSON file database (`db.json` in the workspace root).
2. All PyMongo operations (like `find`, `find_one`, `insert_one`, `update_one`, `delete_one`, and atomic auto-increment sequences) are emulated in-memory and persisted on the local JSON file.
3. Once you insert your `MONGO_URI` in `.env` and set `USE_MOCK_DB=False`, the system connects to MongoDB Atlas.

---

## ⚙️ Setup and Installation

### 1. Prerequisite
Ensure Python (version 3.10 or higher) is installed on your system.

### 2. Install Packages
Run the following command to install the required Django, PyMongo, dnspython, and python-dotenv packages:
```bash
pip install -r requirements.txt
```

### 3. Configure Environments
Copy the template environment variables to a new `.env` file in the root workspace folder:
```ini
SECRET_KEY=django-insecure-hotel-booking-secret-key-123456
DEBUG=True
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/?retryWrites=true&w=majority
DB_NAME=hotel_booking_db
USE_MOCK_DB=True
```
*Note: Set `USE_MOCK_DB=True` to run locally instantly, or set to `False` and enter your `MONGO_URI` to connect to MongoDB Atlas.*

### 4. Run Django Automated API Test Suite
Run the test suite to verify the logic of all 20 API endpoints:
```bash
python manage.py test
```

### 5. Launch the Server
Start the Django development server:
```bash
python manage.py runserver
```
Visit the platform in your browser at `http://127.0.0.1:8000/`.

---

## 🔗 Complete REST API Directory (20 CRUD Endpoints)

| Module | Create (POST) | Read (GET) | Update (PUT) | Delete (DELETE) |
|---|---|---|---|---|
| **Hotel** | `/hotels/add/` | `/hotels/` | `/hotels/update/<hotel_id>/` | `/hotels/delete/<hotel_id>/` |
| **Room** | `/rooms/add/` | `/rooms/` | `/rooms/update/<room_id>/` | `/rooms/delete/<room_id>/` |
| **Customer** | `/customers/add/` | `/customers/` | `/customers/update/<customer_id>/` | `/customers/delete/<customer_id>/` |
| **Booking** | `/bookings/add/` | `/bookings/` | `/bookings/update/<booking_id>/` | `/bookings/delete/<booking_id>/` |
| **Payment** | `/payments/add/` | `/payments/` | `/payments/update/<payment_id>/` | `/payments/delete/<payment_id>/` |

---

## 📊 Sample Database Dataset

### 1. Hotels Collection (`hotels`)
```json
{
    "hotel_id": 101,
    "hotel_name": "Grand Palace",
    "location": "MG Road",
    "city": "Bangalore",
    "rating": 4.5,
    "contact": "9876543210",
    "email": "grand@gmail.com"
}
```

### 2. Rooms Collection (`rooms`)
```json
{
    "room_id": 201,
    "hotel_name": "Grand Palace",
    "room_number": 301,
    "room_type": "Deluxe",
    "price": 3500,
    "capacity": 2,
    "status": "Available"
}
```

### 3. Customers Collection (`customers`)
```json
{
    "customer_id": 501,
    "full_name": "Rahul Sharma",
    "email": "rahul@gmail.com",
    "phone": "9876543210",
    "city": "Hyderabad",
    "address": "KPHB Colony"
}
```

### 4. Bookings Collection (`bookings`)
```json
{
    "booking_id": 9001,
    "customer_name": "Rahul Sharma",
    "hotel_name": "Grand Palace",
    "room_number": 301,
    "check_in": "2026-08-01",
    "check_out": "2026-08-03",
    "total_amount": 7000,
    "booking_status": "Confirmed"
}
```

### 5. Payments Collection (`payments`)
```json
{
    "payment_id": 7001,
    "booking_id": 9001,
    "customer_name": "Rahul Sharma",
    "amount": 7000,
    "payment_method": "UPI",
    "payment_status": "Success"
}
```

---

## 🎨 UI/UX Features and Flow
1. **Adaptive Navigation Bar**: Direct routers to Home, Hotels, Rooms, registration, checkout, payments and dashboard views with sticky blur backdrops.
2. **Light/Dark Toggle**: Adjusts theme variables instantly, caching preference in `localStorage`.
3. **Live Counter Stats**: Real-time aggregation of inventory metrics (Total hotels, active rooms, guests, bookings, and revenue).
4. **Wishlist & History**: Saves bookmarked hotels and recently viewed properties inside client cache databases.
5. **Simulated Invoicing & Printing**: Renders checkout summary grids and payment checkmarks, prompting users to print receipt invoices directly to PDF.
