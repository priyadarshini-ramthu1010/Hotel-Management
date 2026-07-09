import json
import logging
from django.shortcuts import render
from django.http import JsonResponse, HttpResponseNotAllowed
from django.views.decorators.csrf import csrf_exempt
from .db import get_collection, get_next_sequence_value

logger = logging.getLogger(__name__)

# Helper to parse JSON request body
def get_json_body(request):
    try:
        return json.loads(request.body.decode('utf-8'))
    except Exception:
        return None

# ==========================================
# FRONTEND PAGES VIEWS
# ==========================================

def home_page(request):
    return render(request, 'index.html') # Resolves to Frontend/index.html

def hotels_page(request):
    return render(request, 'hotels.html') # Resolves to Frontend/hotels.html

def rooms_page(request):
    return render(request, 'rooms.html') # Resolves to Frontend/rooms.html

def register_page(request):
    return render(request, 'customers.html') # Resolves to Frontend/customers.html

def booking_page(request):
    return render(request, 'booking.html') # Resolves to Frontend/booking.html

def payment_page(request):
    return render(request, 'payment.html') # Resolves to Frontend/payment.html

def admin_dashboard(request):
    return render(request, 'dashboard.html') # Resolves to Frontend/dashboard.html


# ==========================================
# MODULE 1: HOTEL MANAGEMENT APIs
# ==========================================

@csrf_exempt
def hotel_list_or_add(request):
    coll = get_collection("hotels")
    
    if request.method == 'GET':
        hotels = coll.find()
        return JsonResponse(hotels, safe=False)
        
    elif request.method == 'POST':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        required_fields = ["hotel_name", "location", "city", "rating", "contact", "email"]
        for f in required_fields:
            if f not in body:
                return JsonResponse({"error": f"Missing required field: {f}"}, status=400)
                
        hotel_id = get_next_sequence_value("hotel_id", start_value=101)
        
        document = {
            "hotel_id": int(hotel_id),
            "hotel_name": str(body["hotel_name"]),
            "location": str(body["location"]),
            "city": str(body["city"]),
            "rating": float(body["rating"]),
            "contact": str(body["contact"]),
            "email": str(body["email"])
        }
        
        coll.insert_one(document)
        if "_id" in document:
            document["_id"] = str(document["_id"])
        return JsonResponse(document, status=201)
        
    return HttpResponseNotAllowed(['GET', 'POST'])


@csrf_exempt
def hotel_update_or_delete(request, hotel_id):
    coll = get_collection("hotels")
    hotel_id = int(hotel_id)
    
    existing = coll.find_one({"hotel_id": hotel_id})
    if not existing:
        return JsonResponse({"error": f"Hotel with id {hotel_id} not found"}, status=404)
        
    if request.method == 'PUT':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        update_fields = {}
        for f in ["hotel_name", "location", "city", "rating", "contact", "email"]:
            if f in body:
                if f == "rating":
                    update_fields[f] = float(body[f])
                else:
                    update_fields[f] = str(body[f])
                    
        if update_fields:
            coll.update_one({"hotel_id": hotel_id}, {"$set": update_fields})
            
        updated = coll.find_one({"hotel_id": hotel_id})
        return JsonResponse(updated)
        
    elif request.method == 'DELETE':
        coll.delete_one({"hotel_id": hotel_id})
        return JsonResponse({"message": f"Hotel with id {hotel_id} deleted successfully"})
        
    return HttpResponseNotAllowed(['PUT', 'DELETE'])


# ==========================================
# MODULE 2: ROOM MANAGEMENT APIs
# ==========================================

@csrf_exempt
def room_list_or_add(request):
    coll = get_collection("rooms")
    
    if request.method == 'GET':
        rooms = coll.find()
        return JsonResponse(rooms, safe=False)
        
    elif request.method == 'POST':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        required_fields = ["hotel_name", "room_number", "room_type", "price", "capacity", "status"]
        for f in required_fields:
            if f not in body:
                return JsonResponse({"error": f"Missing required field: {f}"}, status=400)
                
        room_id = get_next_sequence_value("room_id", start_value=201)
        
        document = {
            "room_id": int(room_id),
            "hotel_name": str(body["hotel_name"]),
            "room_number": int(body["room_number"]),
            "room_type": str(body["room_type"]),
            "price": float(body["price"]),
            "capacity": int(body["capacity"]),
            "status": str(body["status"]) # "Available" or "Booked"
        }
        
        coll.insert_one(document)
        if "_id" in document:
            document["_id"] = str(document["_id"])
        return JsonResponse(document, status=201)
        
    return HttpResponseNotAllowed(['GET', 'POST'])


@csrf_exempt
def room_update_or_delete(request, room_id):
    coll = get_collection("rooms")
    room_id = int(room_id)
    
    existing = coll.find_one({"room_id": room_id})
    if not existing:
        return JsonResponse({"error": f"Room with id {room_id} not found"}, status=404)
        
    if request.method == 'PUT':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        update_fields = {}
        for f in ["hotel_name", "room_number", "room_type", "price", "capacity", "status"]:
            if f in body:
                if f in ["room_number", "capacity"]:
                    update_fields[f] = int(body[f])
                elif f == "price":
                    update_fields[f] = float(body[f])
                else:
                    update_fields[f] = str(body[f])
                    
        if update_fields:
            coll.update_one({"room_id": room_id}, {"$set": update_fields})
            
        updated = coll.find_one({"room_id": room_id})
        return JsonResponse(updated)
        
    elif request.method == 'DELETE':
        coll.delete_one({"room_id": room_id})
        return JsonResponse({"message": f"Room with id {room_id} deleted successfully"})
        
    return HttpResponseNotAllowed(['PUT', 'DELETE'])


# ==========================================
# MODULE 3: CUSTOMER MANAGEMENT APIs
# ==========================================

@csrf_exempt
def customer_list_or_add(request):
    coll = get_collection("customers")
    
    if request.method == 'GET':
        customers = coll.find()
        return JsonResponse(customers, safe=False)
        
    elif request.method == 'POST':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        required_fields = ["full_name", "email", "phone", "city", "address"]
        for f in required_fields:
            if f not in body:
                return JsonResponse({"error": f"Missing required field: {f}"}, status=400)
                
        customer_id = get_next_sequence_value("customer_id", start_value=501)
        
        document = {
            "customer_id": int(customer_id),
            "full_name": str(body["full_name"]),
            "email": str(body["email"]),
            "phone": str(body["phone"]),
            "city": str(body["city"]),
            "address": str(body["address"])
        }
        
        coll.insert_one(document)
        if "_id" in document:
            document["_id"] = str(document["_id"])
        return JsonResponse(document, status=201)
        
    return HttpResponseNotAllowed(['GET', 'POST'])


@csrf_exempt
def customer_update_or_delete(request, customer_id):
    coll = get_collection("customers")
    customer_id = int(customer_id)
    
    existing = coll.find_one({"customer_id": customer_id})
    if not existing:
        return JsonResponse({"error": f"Customer with id {customer_id} not found"}, status=404)
        
    if request.method == 'PUT':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        update_fields = {}
        for f in ["full_name", "email", "phone", "city", "address"]:
            if f in body:
                update_fields[f] = str(body[f])
                
        if update_fields:
            coll.update_one({"customer_id": customer_id}, {"$set": update_fields})
            
        updated = coll.find_one({"customer_id": customer_id})
        return JsonResponse(updated)
        
    elif request.method == 'DELETE':
        coll.delete_one({"customer_id": customer_id})
        return JsonResponse({"message": f"Customer with id {customer_id} deleted successfully"})
        
    return HttpResponseNotAllowed(['PUT', 'DELETE'])


# ==========================================
# MODULE 4: BOOKING MANAGEMENT APIs
# ==========================================

@csrf_exempt
def booking_list_or_add(request):
    coll = get_collection("bookings")
    
    if request.method == 'GET':
        bookings = coll.find()
        return JsonResponse(bookings, safe=False)
        
    elif request.method == 'POST':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        required_fields = ["customer_name", "hotel_name", "room_number", "check_in", "check_out", "total_amount", "booking_status"]
        for f in required_fields:
            if f not in body:
                return JsonResponse({"error": f"Missing required field: {f}"}, status=400)
                
        booking_id = get_next_sequence_value("booking_id", start_value=9001)
        
        document = {
            "booking_id": int(booking_id),
            "customer_name": str(body["customer_name"]),
            "hotel_name": str(body["hotel_name"]),
            "room_number": int(body["room_number"]),
            "check_in": str(body["check_in"]),
            "check_out": str(body["check_out"]),
            "total_amount": float(body["total_amount"]),
            "booking_status": str(body["booking_status"])
        }
        
        coll.insert_one(document)
        
        if document["booking_status"] != "Cancelled":
            rooms_coll = get_collection("rooms")
            rooms_coll.update_one(
                {"hotel_name": document["hotel_name"], "room_number": document["room_number"]},
                {"$set": {"status": "Booked"}}
            )
            
        if "_id" in document:
            document["_id"] = str(document["_id"])
        return JsonResponse(document, status=201)
        
    return HttpResponseNotAllowed(['GET', 'POST'])


@csrf_exempt
def booking_update_or_delete(request, booking_id):
    coll = get_collection("bookings")
    booking_id = int(booking_id)
    
    existing = coll.find_one({"booking_id": booking_id})
    if not existing:
        return JsonResponse({"error": f"Booking with id {booking_id} not found"}, status=404)
        
    if request.method == 'PUT':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        update_fields = {}
        for f in ["customer_name", "hotel_name", "room_number", "check_in", "check_out", "total_amount", "booking_status"]:
            if f in body:
                if f == "room_number":
                    update_fields[f] = int(body[f])
                elif f == "total_amount":
                    update_fields[f] = float(body[f])
                else:
                    update_fields[f] = str(body[f])
                    
        if update_fields:
            coll.update_one({"booking_id": booking_id}, {"$set": update_fields})
            
            if "booking_status" in update_fields:
                rooms_coll = get_collection("rooms")
                if update_fields["booking_status"] == "Cancelled":
                    rooms_coll.update_one(
                        {"hotel_name": existing["hotel_name"], "room_number": existing["room_number"]},
                        {"$set": {"status": "Available"}}
                    )
                elif update_fields["booking_status"] in ["Confirmed", "Pending"]:
                    rooms_coll.update_one(
                        {"hotel_name": existing["hotel_name"], "room_number": existing["room_number"]},
                        {"$set": {"status": "Booked"}}
                    )
            
        updated = coll.find_one({"booking_id": booking_id})
        return JsonResponse(updated)
        
    elif request.method == 'DELETE':
        rooms_coll = get_collection("rooms")
        rooms_coll.update_one(
            {"hotel_name": existing["hotel_name"], "room_number": existing["room_number"]},
            {"$set": {"status": "Available"}}
        )
        
        coll.delete_one({"booking_id": booking_id})
        return JsonResponse({"message": f"Booking with id {booking_id} deleted successfully"})
        
    return HttpResponseNotAllowed(['PUT', 'DELETE'])


# ==========================================
# MODULE 5: PAYMENT MANAGEMENT APIs
# ==========================================

@csrf_exempt
def payment_list_or_add(request):
    coll = get_collection("payments")
    
    if request.method == 'GET':
        payments = coll.find()
        return JsonResponse(payments, safe=False)
        
    elif request.method == 'POST':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        required_fields = ["booking_id", "customer_name", "amount", "payment_method", "payment_status"]
        for f in required_fields:
            if f not in body:
                return JsonResponse({"error": f"Missing required field: {f}"}, status=400)
                
        payment_id = get_next_sequence_value("payment_id", start_value=7001)
        
        document = {
            "payment_id": int(payment_id),
            "booking_id": int(body["booking_id"]),
            "customer_name": str(body["customer_name"]),
            "amount": float(body["amount"]),
            "payment_method": str(body["payment_method"]),
            "payment_status": str(body["payment_status"])
        }
        
        coll.insert_one(document)
        
        if document["payment_status"] == "Success":
            bookings_coll = get_collection("bookings")
            bookings_coll.update_one(
                {"booking_id": document["booking_id"]},
                {"$set": {"booking_status": "Confirmed"}}
            )
            
        if "_id" in document:
            document["_id"] = str(document["_id"])
        return JsonResponse(document, status=201)
        
    return HttpResponseNotAllowed(['GET', 'POST'])


@csrf_exempt
def payment_update_or_delete(request, payment_id):
    coll = get_collection("payments")
    payment_id = int(payment_id)
    
    existing = coll.find_one({"payment_id": payment_id})
    if not existing:
        return JsonResponse({"error": f"Payment with id {payment_id} not found"}, status=404)
        
    if request.method == 'PUT':
        body = get_json_body(request)
        if not body:
            return JsonResponse({"error": "Invalid JSON body"}, status=400)
            
        update_fields = {}
        for f in ["booking_id", "customer_name", "amount", "payment_method", "payment_status"]:
            if f in body:
                if f == "booking_id":
                    update_fields[f] = int(body[f])
                elif f == "amount":
                    update_fields[f] = float(body[f])
                else:
                    update_fields[f] = str(body[f])
                    
        if update_fields:
            coll.update_one({"payment_id": payment_id}, {"$set": update_fields})
            
            if "payment_status" in update_fields and update_fields["payment_status"] == "Success":
                b_id = update_fields.get("booking_id", existing["booking_id"])
                bookings_coll = get_collection("bookings")
                bookings_coll.update_one(
                    {"booking_id": b_id},
                    {"$set": {"booking_status": "Confirmed"}}
                )
                
        updated = coll.find_one({"payment_id": payment_id})
        return JsonResponse(updated)
        
    elif request.method == 'DELETE':
        coll.delete_one({"payment_id": payment_id})
        return JsonResponse({"message": f"Payment with id {payment_id} deleted successfully"})
        
    return HttpResponseNotAllowed(['PUT', 'DELETE'])
