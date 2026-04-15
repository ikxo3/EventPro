# ==================== ROUTER CONFIGURATION ====================
# provider/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework.routers import DefaultRouter
from .views import *

router = DefaultRouter()
router.register(r'portfolio', PortfolioViewSet, basename='portfolio')
router.register(r'events', EventProviderViewSet, basename='event-provider')
router.register(r'earnings', EarningsViewSet, basename='earnings')
router.register(r'reviews', ReviewsViewSet, basename='reviews')
router.register(r'settings', ProviderSettingsViewSet, basename='provider-settings')
router.register(r'chat', ChatViewSet, basename='chat')
router.register(r'messages', MessageViewSet, basename='messages')
router.register(r'notifications', NotificationsViewSet, basename='notifications')
router.register(r'dashboard', DashboardStatsViewSet, basename='dashboard')
router.register(r'search', SearchViewSet, basename='search')
urlpatterns = [
    path('provider/', include(router.urls)), 
]