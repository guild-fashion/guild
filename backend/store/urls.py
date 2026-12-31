from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    RegisterView, ProductViewSet, CategoryViewSet, MatchingOutfitViewSet, 
    OrderViewSet, DashboardStatsView, CustomAuthToken, CartViewSet,
    CreateRazorpayOrder, VerifyRazorpayPayment, GoogleLogin, AnalyticsView,
    SendOTPView, VerifyOTPView, SendRegistrationEmailOTPView, VerifyRegistrationEmailOTPView,
    ReturnRequestViewSet, ContactQueryViewSet, SuperAdminViewSet, OrderItemShipmentProofViewSet,
    AddressViewSet, UserProfileView, ReturnPolicyConfigViewSet, ReserveStockView, ReleaseStockView,
    InventoryAuditLogViewSet, OrderReturnRequestViewSet
)
from .whatsapp_webhook import whatsapp_webhook
from .golden_ticket.views import GoldenTicketView
from .golden_ticket.draw import GoldenTicketDrawView
from .prebooking import BookingPayView, BookingReturnView, BookingView, PreBookingView, razorpay_webhook
from dj_rest_auth.views import UserDetailsView

router = DefaultRouter()
router.register(r'products', ProductViewSet)
router.register(r'categories', CategoryViewSet)
router.register(r'matching-outfits', MatchingOutfitViewSet)
router.register(r'orders', OrderViewSet, basename='order')
router.register(r'cart', CartViewSet, basename='cart')
router.register(r'returns', ReturnRequestViewSet, basename='returnrequest')
router.register(r'post-order-requests', ReturnRequestViewSet, basename='post-order-requests')
router.register(r'order-return-requests', OrderReturnRequestViewSet, basename='order-return-requests')
router.register(r'inventory-logs', InventoryAuditLogViewSet, basename='inventory-logs')
router.register(r'return-policy-configs', ReturnPolicyConfigViewSet, basename='return-policy-configs')
router.register(r'return-policy-config', ReturnPolicyConfigViewSet, basename='return-policy-config')
router.register(r'queries', ContactQueryViewSet, basename='queries')
router.register(r'superadmin/users', SuperAdminViewSet, basename='superadmin-users')
router.register(r'shipment-proofs', OrderItemShipmentProofViewSet, basename='shipment-proofs')
router.register(r'addresses', AddressViewSet, basename='addresses')

urlpatterns = [
    path('pre-bookings/', PreBookingView.as_view(), name='pre-bookings'),
    path('pre-bookings/<str:token>/', BookingView.as_view(), name='pre-booking'),
    path('pre-bookings/<str:token>/pay/', BookingPayView.as_view(), name='pre-booking-pay'),
    path('pre-bookings/<str:token>/return/', BookingReturnView.as_view(), name='pre-booking-return'),
    path('razorpay/webhook/', razorpay_webhook, name='razorpay-webhook'),
    path('golden-ticket/', GoldenTicketView.as_view(), name='golden-ticket'),
    path('golden-ticket/draw/', GoldenTicketDrawView.as_view(), name='golden-ticket-draw'),
    path('whatsapp/webhook/', whatsapp_webhook, name='whatsapp-webhook'),
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', CustomAuthToken.as_view(), name='login'),
    path('dashboard/stats/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('payment/create/', CreateRazorpayOrder.as_view(), name='payment-create'),
    path('payment/verify/', VerifyRazorpayPayment.as_view(), name='payment-verify'),
    path('auth/google/', GoogleLogin.as_view(), name='google_login'),
    path('analytics/', AnalyticsView.as_view(), name='analytics'),
    path('auth/user/', UserDetailsView.as_view(), name='rest_user_details'),
    path('auth/profile/', UserProfileView.as_view(), name='user_profile'),
    path('checkout/send-otp/', SendOTPView.as_view(), name='send_otp'),
    path('checkout/verify-otp/', VerifyOTPView.as_view(), name='verify_otp'),
    path('checkout/reserve-stock/', ReserveStockView.as_view(), name='checkout_reserve_stock'),
    path('checkout/release-stock/', ReleaseStockView.as_view(), name='checkout_release_stock'),
    path('auth/send-email-otp/', SendRegistrationEmailOTPView.as_view(), name='send_email_otp'),
    path('auth/verify-email-otp/', VerifyRegistrationEmailOTPView.as_view(), name='verify_email_otp'),
    path('', include(router.urls)),
]
