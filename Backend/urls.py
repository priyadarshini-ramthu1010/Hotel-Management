from django.contrib import admin
from django.urls import path
from . import views

urlpatterns = [
    path('admin/', admin.site.urls),

    # Frontend Page Routes
    path('', views.home_page, name='home_page'),
    path('hotels-page/', views.hotels_page, name='hotels_page'),
    path('rooms-page/', views.rooms_page, name='rooms_page'),
    path('register-page/', views.register_page, name='register_page'),
    path('booking-page/', views.booking_page, name='booking_page'),
    path('payment-page/', views.payment_page, name='payment_page'),
    path('admin-dashboard/', views.admin_dashboard, name='admin_dashboard'),

    # REST API Routes - Hotels
    path('hotels/add/', views.hotel_list_or_add, name='hotel_add'),
    path('hotels/', views.hotel_list_or_add, name='hotel_list'),
    path('hotels/update/<int:hotel_id>/', views.hotel_update_or_delete, name='hotel_update'),
    path('hotels/delete/<int:hotel_id>/', views.hotel_update_or_delete, name='hotel_delete'),

    # REST API Routes - Rooms
    path('rooms/add/', views.room_list_or_add, name='room_add'),
    path('rooms/', views.room_list_or_add, name='room_list'),
    path('rooms/update/<int:room_id>/', views.room_update_or_delete, name='room_update'),
    path('rooms/delete/<int:room_id>/', views.room_update_or_delete, name='room_delete'),

    # REST API Routes - Customers
    path('customers/add/', views.customer_list_or_add, name='customer_add'),
    path('customers/', views.customer_list_or_add, name='customer_list'),
    path('customers/update/<int:customer_id>/', views.customer_update_or_delete, name='customer_update'),
    path('customers/delete/<int:customer_id>/', views.customer_update_or_delete, name='customer_delete'),

    # REST API Routes - Bookings
    path('bookings/add/', views.booking_list_or_add, name='booking_add'),
    path('bookings/', views.booking_list_or_add, name='booking_list'),
    path('bookings/update/<int:booking_id>/', views.booking_update_or_delete, name='booking_update'),
    path('bookings/delete/<int:booking_id>/', views.booking_update_or_delete, name='booking_delete'),

    # REST API Routes - Payments
    path('payments/add/', views.payment_list_or_add, name='payment_add'),
    path('payments/', views.payment_list_or_add, name='payment_list'),
    path('payments/update/<int:payment_id>/', views.payment_update_or_delete, name='payment_update'),
    path('payments/delete/<int:payment_id>/', views.payment_update_or_delete, name='payment_delete'),
]
