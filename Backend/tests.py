import json
from django.test import TestCase, Client
from django.urls import reverse
from .db import get_collection, init_mock_db

class HotelBookingAPITests(TestCase):
    def setUp(self):
        self.client = Client()
        init_mock_db()

    def test_01_hotel_crud(self):
        # 1. Add Hotel (POST)
        payload = {
            "hotel_name": "Test Hotel Palace",
            "location": "Avenue 45",
            "city": "Mumbai",
            "rating": 4.8,
            "contact": "9112233445",
            "email": "test.hotel@gmail.com"
        }
        response = self.client.post(
            reverse('hotel_add'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("hotel_id", data)
        hotel_id = data["hotel_id"]
        self.assertEqual(data["hotel_name"], "Test Hotel Palace")

        # 2. View All Hotels (GET)
        response = self.client.get(reverse('hotel_list'))
        self.assertEqual(response.status_code, 200)
        hotels = response.json()
        self.assertTrue(len(hotels) > 0)
        self.assertTrue(any(h["hotel_id"] == hotel_id for h in hotels))

        # 3. Update Hotel (PUT)
        update_payload = {"rating": 4.9, "contact": "9999999999"}
        response = self.client.put(
            reverse('hotel_update', kwargs={"hotel_id": hotel_id}),
            data=json.dumps(update_payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["rating"], 4.9)
        self.assertEqual(data["contact"], "9999999999")

        # 4. Delete Hotel (DELETE)
        response = self.client.delete(reverse('hotel_delete', kwargs={"hotel_id": hotel_id}))
        self.assertEqual(response.status_code, 200)
        self.assertIn("deleted successfully", response.json()["message"])

    def test_02_room_crud(self):
        # 1. Add Room (POST)
        payload = {
            "hotel_name": "Grand Palace",
            "room_number": 505,
            "room_type": "Suite",
            "price": 6000.0,
            "capacity": 3,
            "status": "Available"
        }
        response = self.client.post(
            reverse('room_add'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("room_id", data)
        room_id = data["room_id"]
        self.assertEqual(data["room_number"], 505)

        # 2. View Rooms (GET)
        response = self.client.get(reverse('room_list'))
        self.assertEqual(response.status_code, 200)
        rooms = response.json()
        self.assertTrue(any(r["room_id"] == room_id for r in rooms))

        # 3. Update Room (PUT)
        update_payload = {"price": 6500.0, "status": "Booked"}
        response = self.client.put(
            reverse('room_update', kwargs={"room_id": room_id}),
            data=json.dumps(update_payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["price"], 6500.0)
        self.assertEqual(data["status"], "Booked")

        # 4. Delete Room (DELETE)
        response = self.client.delete(reverse('room_delete', kwargs={"room_id": room_id}))
        self.assertEqual(response.status_code, 200)
        self.assertIn("deleted successfully", response.json()["message"])

    def test_03_customer_crud(self):
        # 1. Add Customer (POST)
        payload = {
            "full_name": "Amit Kumar",
            "email": "amit@gmail.com",
            "phone": "9876540000",
            "city": "Delhi",
            "address": "Connaught Place"
        }
        response = self.client.post(
            reverse('customer_add'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("customer_id", data)
        customer_id = data["customer_id"]
        self.assertEqual(data["full_name"], "Amit Kumar")

        # 2. View Customers (GET)
        response = self.client.get(reverse('customer_list'))
        self.assertEqual(response.status_code, 200)
        customers = response.json()
        self.assertTrue(any(c["customer_id"] == customer_id for c in customers))

        # 3. Update Customer (PUT)
        update_payload = {"city": "Noida", "phone": "9999988888"}
        response = self.client.put(
            reverse('customer_update', kwargs={"customer_id": customer_id}),
            data=json.dumps(update_payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["city"], "Noida")
        self.assertEqual(data["phone"], "9999988888")

        # 4. Delete Customer (DELETE)
        response = self.client.delete(reverse('customer_delete', kwargs={"customer_id": customer_id}))
        self.assertEqual(response.status_code, 200)
        self.assertIn("deleted successfully", response.json()["message"])

    def test_04_booking_crud(self):
        # Setup pre-requisite: Add Room
        room_payload = {
            "hotel_name": "Grand Palace",
            "room_number": 302,
            "room_type": "Deluxe",
            "price": 3500,
            "capacity": 2,
            "status": "Available"
        }
        self.client.post(reverse('room_add'), data=json.dumps(room_payload), content_type='application/json')

        # 1. Add Booking (POST)
        payload = {
            "customer_name": "Amit Kumar",
            "hotel_name": "Grand Palace",
            "room_number": 302,
            "check_in": "2026-08-01",
            "check_out": "2026-08-03",
            "total_amount": 7000.0,
            "booking_status": "Pending"
        }
        response = self.client.post(
            reverse('booking_add'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("booking_id", data)
        booking_id = data["booking_id"]
        self.assertEqual(data["booking_status"], "Pending")

        # Verify side effect: Room status updated to "Booked"
        rooms = self.client.get(reverse('room_list')).json()
        target_room = next((r for r in rooms if r["room_number"] == 302 and r["hotel_name"] == "Grand Palace"), None)
        self.assertIsNotNone(target_room)
        self.assertEqual(target_room["status"], "Booked")

        # 2. View Bookings (GET)
        response = self.client.get(reverse('booking_list'))
        self.assertEqual(response.status_code, 200)
        bookings = response.json()
        self.assertTrue(any(b["booking_id"] == booking_id for b in bookings))

        # 3. Update Booking (PUT)
        update_payload = {"booking_status": "Confirmed"}
        response = self.client.put(
            reverse('booking_update', kwargs={"booking_id": booking_id}),
            data=json.dumps(update_payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["booking_status"], "Confirmed")

        # 4. Delete Booking (DELETE)
        response = self.client.delete(reverse('booking_delete', kwargs={"booking_id": booking_id}))
        self.assertEqual(response.status_code, 200)
        self.assertIn("deleted successfully", response.json()["message"])

        # Verify side-effect: Room status is restored back to "Available"
        rooms = self.client.get(reverse('room_list')).json()
        target_room = next((r for r in rooms if r["room_number"] == 302 and r["hotel_name"] == "Grand Palace"), None)
        self.assertEqual(target_room["status"], "Available")

    def test_05_payment_crud(self):
        # Setup pre-requisite: Add Booking
        booking_payload = {
            "customer_name": "Amit Kumar",
            "hotel_name": "Grand Palace",
            "room_number": 302,
            "check_in": "2026-08-01",
            "check_out": "2026-08-03",
            "total_amount": 7000.0,
            "booking_status": "Pending"
        }
        b_res = self.client.post(reverse('booking_add'), data=json.dumps(booking_payload), content_type='application/json').json()
        booking_id = b_res["booking_id"]

        # 1. Add Payment (POST)
        payload = {
            "booking_id": booking_id,
            "customer_name": "Amit Kumar",
            "amount": 7000.0,
            "payment_method": "UPI",
            "payment_status": "Success"
        }
        response = self.client.post(
            reverse('payment_add'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("payment_id", data)
        payment_id = data["payment_id"]
        self.assertEqual(data["payment_status"], "Success")

        # Verify side effect: Booking status updated to "Confirmed" on successful payment
        bookings = self.client.get(reverse('booking_list')).json()
        target_booking = next((b for b in bookings if b["booking_id"] == booking_id), None)
        self.assertIsNotNone(target_booking)
        self.assertEqual(target_booking["booking_status"], "Confirmed")

        # 2. View Payments (GET)
        response = self.client.get(reverse('payment_list'))
        self.assertEqual(response.status_code, 200)
        payments = response.json()
        self.assertTrue(any(p["payment_id"] == payment_id for p in payments))

        # 3. Update Payment (PUT)
        update_payload = {"payment_status": "Failed"}
        response = self.client.put(
            reverse('payment_update', kwargs={"payment_id": payment_id}),
            data=json.dumps(update_payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["payment_status"], "Failed")

        # 4. Delete Payment (DELETE)
        response = self.client.delete(reverse('payment_delete', kwargs={"payment_id": payment_id}))
        self.assertEqual(response.status_code, 200)
        self.assertIn("deleted successfully", response.json()["message"])
