# client/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import *

router = DefaultRouter()
router.register(r'services', ServiceViewSet, basename='services')
router.register(r'providers', ProviderViewSet, basename='providers')
router.register(r'events', EventViewSet, basename='events')
router.register(r'forms', FormViewSet, basename='forms')
router.register(r'attendance', AttendanceViewSet, basename='attendance')
router.register(r'certificates', CertificateViewSet, basename='certificates')
router.register(r'wallet', WalletViewSet, basename='wallet')
router.register(r'payment-proofs', PaymentProofViewSet, basename='payment-proofs')
router.register(r'packages', PackagesViewSet, basename='packages')
router.register(r'conversations', ConversationViewSet, basename='conversations')
router.register(r'messages', MessageViewSet, basename='messages')
router.register(r'reviews', ReviewViewSet, basename='reviews')
router.register(r'reports', ReportViewSet, basename='reports')
router.register(r'notifications', NotificationViewSet, basename='notifications')
router.register(r'dashboard', DashboardViewSet, basename='dashboard')
router.register(r'search', SearchViewSet, basename='search')
router.register(r'history', HistoryViewSet, basename='history')
urlpatterns = [ 
    path('', include(router.urls)),
    path('register-form/<str:token>/', PublicFormRegistrationView.as_view(), name='public-form-registration'),

] 