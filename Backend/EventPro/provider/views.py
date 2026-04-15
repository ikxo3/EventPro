# provider/views.py
"""
Provider (Organizer) Views
All APIs for service providers using ModelViewSet with @action
"""

from django.db.models import Q, F, Sum, Avg, Count, Case, When, Value, IntegerField
from django.db.models.functions import Coalesce
from django.utils import timezone
from datetime import timedelta
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework_simplejwt.tokens import RefreshToken

from app.models import (
    User, Event, EventProvider, Requirement, ProviderService, Service,
    PortfolioItem, PortfolioImage, Transaction, Wallet, Review, Report,
    Notification, Message, Conversation, ConversationParticipant,
    PaymentProof, Form, FormResponse, AttendanceRecord
)
from app.serializers import (
    UserSerializer, EventSerializer, EventProviderSerializer,
    PortfolioItemSerializer, PortfolioImageSerializer, TransactionSerializer,
    ReviewSerializer, NotificationSerializer, MessageSerializer,
    ConversationSerializer, FormSerializer, FormResponseSerializer
)
from app.permissions import *

import json
from decimal import Decimal


# ==================== PAGINATION ====================

class ProviderPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


# ==================== HELPER FUNCTIONS ====================

def get_category_icon(category):
    """Get icon class for event category"""
    icons = {
        'wedding': 'fa-ring',
        'conference': 'fa-users',
        'workshop': 'fa-chalkboard-teacher',
        'party': 'fa-glass-cheers',
        'corporate': 'fa-building',
        'seminar': 'fa-chalkboard',
        'concert': 'fa-music',
        'birthday': 'fa-birthday-cake',
        'graduation': 'fa-graduation-cap',
        'networking': 'fa-handshake'
    }
    return icons.get(category, 'fa-calendar-check')


def get_status_color(event):
    """Get color for event status"""
    colors = {
        'pending': '#f59e0b',
        'approved': '#10b981',
        'in_progress': '#3b82f6',
        'completed': '#667eea',
        'cancelled': '#ef4444',
        'draft': '#94a3b8'
    }
    return colors.get(event.status, '#667eea')


def get_status_text(status):
    """Get display text for status"""
    texts = {
        'invited': 'Pending',
        'accepted': '✅ Accepted',
        'declined': '❌ Declined',
        'worked': '✓ Completed',
        'upcoming': 'Upcoming',
        'ongoing': 'Ongoing',
        'completed': 'Completed'
    }
    return texts.get(status, status)


# ==================== 1. PORTFOLIO VIEWSET ====================

class PortfolioViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing provider portfolio items
    """
    serializer_class = PortfolioItemSerializer
    permission_classes = [IsAuthenticated, IsProvider]
    pagination_class = ProviderPagination
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'views']
    filterset_fields = ['category']
    
    def get_queryset(self):
        return PortfolioItem.objects.filter(
            provider=self.request.user
        ).prefetch_related('images').order_by('-created_at')
    
    def perform_create(self, serializer):
        serializer.save(provider=self.request.user)
    
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context.update({"request": self.request})
        return context
    
    @action(detail=True, methods=['post'], url_path='upload-images', permission_classes=[IsAuthenticated, IsProvider])
    def upload_images(self, request, pk=None):
        """Upload multiple images for a portfolio item"""
        portfolio_item = self.get_object()
        images = request.FILES.getlist('images')
        
        if not images:
            return Response({'error': 'No images provided'}, status=status.HTTP_400_BAD_REQUEST)
        
        uploaded = []
        current_count = portfolio_item.images.count()
        
        for idx, img in enumerate(images):
            if img.size > 5 * 1024 * 1024:
                return Response({'error': f'Image exceeds 5MB limit'}, status=status.HTTP_400_BAD_REQUEST)
            
            portfolio_image = PortfolioImage.objects.create(
                portfolio_item=portfolio_item,
                image=img,
                order_index=current_count + idx
            )
            uploaded.append({
                'id': portfolio_image.id,
                'image_url': request.build_absolute_uri(portfolio_image.image.url) if hasattr(request, 'build_absolute_uri') else portfolio_image.image.url,
                'order_index': portfolio_image.order_index
            })
        
        return Response({
            'message': f'Uploaded {len(uploaded)} images',
            'images': uploaded
        }, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['delete'], url_path='images/(?P<image_id>[^/.]+)', permission_classes=[IsAuthenticated, IsProvider])
    def delete_image(self, request, pk=None, image_id=None):
        """Delete a specific image from portfolio item"""
        portfolio_item = self.get_object()
        try:
            image = PortfolioImage.objects.get(id=image_id, portfolio_item=portfolio_item)
            image.delete()
            return Response({'message': 'Image deleted successfully'})
        except PortfolioImage.DoesNotExist:
            return Response({'error': 'Image not found'}, status=status.HTTP_404_NOT_FOUND)


# ==================== 2. EVENT PROVIDER VIEWSET ====================

class EventProviderViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing provider's events and requests
    """
    serializer_class = EventProviderSerializer
    permission_classes = [IsAuthenticated, IsProvider]
    pagination_class = ProviderPagination
    
    def get_queryset(self):
        return EventProvider.objects.filter(
            provider=self.request.user
        ).select_related('event', 'event__client', 'service').order_by('-invited_at')
    
    @action(detail=False, methods=['get'], url_path='requests', permission_classes=[IsAuthenticated, IsProvider])
    def requests(self, request):
        """Get all requests (invitations) for the provider"""
        status_filter = request.query_params.get('status')
        
        queryset = self.get_queryset().filter(
            status__in=['invited', 'accepted', 'declined']
        )
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'], url_path='details', permission_classes=[IsAuthenticated, IsProvider])
    def event_details(self, request, pk=None):
        """
        Get detailed event information
        GET /api/events/{id}/details/
        """
        try:
            event = Event.objects.get(id=pk)
        except Event.DoesNotExist:
            return Response({'error': 'Event not found'}, status=status.HTTP_404_NOT_FOUND)
        
        event_provider = EventProvider.objects.filter(
            event=event,
            provider=request.user
        ).first()
        
        if not event_provider:
            return Response({'error': 'You are not part of this event'}, status=status.HTTP_403_FORBIDDEN)
        
        hours = 0
        if event.end_date and event.start_date:
            hours = int((event.end_date - event.start_date).total_seconds() / 3600)
        
        return Response({
            'id': event.id,
            'title': event.title,
            'description': event.description,
            'type': event.category,
            'type_icon': get_category_icon(event.category),
            'date': event.start_date.strftime('%Y-%m-%d'),
            'time': f"{event.start_date.strftime('%H:%M')} - {event.end_date.strftime('%H:%M')}" if event.end_date else '',
            'location': event.location,
            'status': event.status,
            'status_color': get_status_color(event),
            'client': {
                'id': event.client.id,
                'name': f"{event.client.first_name} {event.client.last_name}",
                'avatar': event.client.avatar.url if event.client.avatar else None
            },
            'payment': float(event_provider.payment_amount) if event_provider.payment_amount else 0,
            'hours': hours,
            'attendees': event.current_attendees,
            'requirements': event.description,
            'notes': event_provider.feedback or ''
        })
    
    @action(detail=True, methods=['post'], url_path='accept', permission_classes=[IsAuthenticated, IsProvider])
    def accept_request(self, request, pk=None):
        """Accept an invitation/request"""
        event_provider = self.get_object()
        
        if event_provider.status != 'invited':
            return Response({'error': 'This request cannot be accepted'}, status=status.HTTP_400_BAD_REQUEST)
        
        event_provider.status = 'accepted'
        event_provider.responded_at = timezone.now()
        event_provider.save()
        
        if hasattr(request.user, 'provider_profile'):
            profile = request.user.provider_profile
            profile.total_events += 1
            profile.save()
        
        Notification.objects.create(
            user=event_provider.event.client,
            type='event',
            title='Request Accepted',
            content=f'{request.user.first_name} accepted your invitation for {event_provider.event.title}',
            link=f'/events/{event_provider.event.id}',
            metadata={'event_id': event_provider.event.id, 'provider_id': request.user.id}
        )
        
        conversation, _ = Conversation.objects.get_or_create(
            type='event',
            event=event_provider.event
        )
        ConversationParticipant.objects.get_or_create(
            conversation=conversation,
            user=request.user,
            defaults={'last_read_at': timezone.now()}
        )
        
        note = request.data.get('note')
        if note:
            Message.objects.create(
                conversation=conversation,
                sender=request.user,
                content=f"✅ I've accepted your invitation! {note}"
            )
        
        return Response({
            'message': 'Request accepted successfully',
            'event_provider': EventProviderSerializer(event_provider).data
        })
    
    @action(detail=True, methods=['post'], url_path='reject', permission_classes=[IsAuthenticated, IsProvider])
    def reject_request(self, request, pk=None):
        """Reject an invitation/request with reason"""
        event_provider = self.get_object()
        
        if event_provider.status != 'invited':
            return Response({'error': 'This request cannot be rejected'}, status=status.HTTP_400_BAD_REQUEST)
        
        event_provider.status = 'declined'
        event_provider.responded_at = timezone.now()
        event_provider.save()
        
        reason = request.data.get('reason', '')
        
        Notification.objects.create(
            user=event_provider.event.client,
            type='event',
            title='Request Declined',
            content=f'{request.user.first_name} declined your invitation for {event_provider.event.title}',
            link=f'/events/{event_provider.event.id}',
            metadata={'event_id': event_provider.event.id, 'reason': reason}
        )
        
        if reason:
            conversation = Conversation.objects.filter(
                type='event',
                event=event_provider.event
            ).first()
            if conversation:
                Message.objects.create(
                    conversation=conversation,
                    sender=request.user,
                    content=f"❌ I'm unable to participate. Reason: {reason}"
                )
        
        return Response({
            'message': 'Request rejected',
            'event_provider': EventProviderSerializer(event_provider).data
        })
    
    @action(detail=False, methods=['get'], url_path='my-events', permission_classes=[IsAuthenticated, IsProvider])
    def my_events(self, request):
        """Get all events where provider is accepted"""
        status_filter = request.query_params.get('status')
        
        event_providers = EventProvider.objects.filter(
            provider=request.user,
            status__in=['accepted', 'worked']
        ).select_related('event', 'event__client')
        
        event_ids = event_providers.values_list('event_id', flat=True).distinct()
        events = Event.objects.filter(id__in=event_ids).order_by('-start_date')
        
        now = timezone.now()
        if status_filter == 'upcoming':
            events = events.filter(start_date__gt=now, status='approved')
        elif status_filter == 'ongoing':
            events = events.filter(
                start_date__lte=now,
                end_date__gte=now,
                status='in_progress'
            )
        elif status_filter == 'completed':
            events = events.filter(status='completed')
        
        results = []
        for event in events:
            ep = event_providers.filter(event=event).first()
            hours = 0
            if event.end_date and event.start_date:
                hours = int((event.end_date - event.start_date).total_seconds() / 3600)
            
            results.append({
                'id': event.id,
                'title': event.title,
                'type': event.category,
                'type_icon': get_category_icon(event.category),
                'date': event.start_date.strftime('%Y-%m-%d'),
                'time': f"{event.start_date.strftime('%H:%M')} - {event.end_date.strftime('%H:%M')}" if event.end_date else '',
                'location': event.location,
                'status': 'upcoming' if event.start_date > now else 'ongoing' if event.status == 'in_progress' else 'completed',
                'status_color': get_status_color(event),
                'client': f"{event.client.first_name} {event.client.last_name}",
                'client_id': event.client.id,
                'client_avatar': event.client.avatar.url if event.client.avatar else None,
                'payment': float(ep.payment_amount) if ep.payment_amount else 0,
                'hours': hours,
                'attendees': event.current_attendees,
                'requirements': event.description[:100] if event.description else '',
                'notes': ep.feedback or ''
            })
        
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 20))
        start = (page - 1) * page_size
        end = start + page_size
        
        return Response({
            'events': results[start:end],
            'total': len(results),
            'page': page,
            'page_size': page_size,
            'total_pages': (len(results) + page_size - 1) // page_size
        })
    
    @action(detail=True, methods=['post'], url_path='complete', permission_classes=[IsAuthenticated, IsProvider])
    def complete_event(self, request, pk=None):
        """Mark an event as completed (for provider)"""
        try:
            event = Event.objects.get(id=pk)
        except Event.DoesNotExist:
            return Response({'error': 'Event not found'}, status=status.HTTP_404_NOT_FOUND)
        
        event_provider = EventProvider.objects.filter(
            event=event,
            provider=request.user
        ).first()
        
        if not event_provider:
            return Response({'error': 'You are not part of this event'}, status=status.HTTP_403_FORBIDDEN)
        
        if event_provider.status != 'accepted':
            return Response({'error': 'Event cannot be marked as completed'}, status=status.HTTP_400_BAD_REQUEST)
        
        event_provider.status = 'worked'
        event_provider.save()
        
        all_worked = EventProvider.objects.filter(
            event=event,
            status__in=['accepted', 'worked']
        ).exclude(status='worked').count() == 0
        
        released = False
        if all_worked:
            event.status = 'completed'
            event.save()
            
            for ep in EventProvider.objects.filter(event=event, status='worked', is_paid=False):
                if ep.payment_amount and ep.payment_amount > 0:
                    wallet = ep.provider.wallet
                    wallet.balance += ep.payment_amount
                    wallet.pending_balance = F('pending_balance') - ep.payment_amount
                    wallet.total_earned = F('total_earned') + ep.payment_amount
                    wallet.save()
                    wallet.refresh_from_db()
                    
                    ep.is_paid = True
                    ep.paid_at = timezone.now()
                    ep.save()
                    
                    Transaction.objects.create(
                        wallet=wallet,
                        amount=ep.payment_amount,
                        type='provider_payment',
                        status='completed',
                        description=f'Payment for event: {event.title}',
                        reference_type='event',
                        reference_id=str(event.id),
                        metadata={'event_title': event.title}
                    )
                    
                    released = True
        
        return Response({
            'message': 'Event marked as completed',
            'payment_released': released,
            'event_status': event.status
        })


# ==================== 3. EARNINGS VIEWSET ====================

class EarningsViewSet(viewsets.ViewSet):
    """
    ViewSet for provider earnings and wallet
    """
    permission_classes = [IsAuthenticated, IsProvider]
    
    @action(detail=False, methods=['get'], url_path='info', permission_classes=[IsAuthenticated, IsProvider])
    def info(self, request):
        """Get wallet info"""
        wallet = request.user.wallet
        return Response({
            'balance': float(wallet.balance),
            'total_earned': float(wallet.total_earned),
            'pending_balance': float(wallet.pending_balance),
            'total_withdrawn': float(wallet.total_withdrawn),
            'available_balance': float(wallet.balance - wallet.pending_balance) if wallet.pending_balance else float(wallet.balance)
        })
    
    @action(detail=False, methods=['get'], url_path='transactions', permission_classes=[IsAuthenticated, IsProvider])
    def transactions(self, request):
        """Get transaction history"""
        trans_type = request.query_params.get('type')
        
        transactions = Transaction.objects.filter(wallet=request.user.wallet).order_by('-created_at')
        
        if trans_type == 'payment':
            transactions = transactions.filter(type='provider_payment')
        elif trans_type == 'withdrawal':
            transactions = transactions.filter(type='withdrawal')
        elif trans_type == 'deposit':
            transactions = transactions.filter(type='deposit')
        
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 20))
        start = (page - 1) * page_size
        end = start + page_size
        total = transactions.count()
        
        results = []
        for t in transactions[start:end]:
            results.append({
                'id': t.id,
                'date': t.created_at.strftime('%Y-%m-%d'),
                'time': t.created_at.strftime('%H:%M'),
                'type': t.type,
                'type_display': t.get_type_display(),
                'amount': float(t.amount),
                'status': t.status,
                'status_display': t.get_status_display(),
                'event': t.metadata.get('event_title', '') if t.metadata else '',
                'event_id': t.reference_id if t.reference_type == 'event' else None,
                'method': t.metadata.get('method', 'Platform Transfer') if t.metadata else 'Platform Transfer',
                'reference': t.reference_id or f"TRX-{t.id}",
                'description': t.description
            })
        
        return Response({
            'transactions': results,
            'total': total,
            'page': page,
            'page_size': page_size,
            'total_pages': (total + page_size - 1) // page_size
        })
    
    @action(detail=False, methods=['post'], url_path='withdraw', permission_classes=[IsAuthenticated, IsProvider])
    def withdraw(self, request):
        """Request withdrawal"""
        amount = request.data.get('amount')
        method = request.data.get('method')
        account_details = request.data.get('account_details')
        
        if not amount or not method or not account_details:
            return Response({
                'error': 'Amount, method, and account details are required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            amount = float(amount)
        except ValueError:
            return Response({'error': 'Invalid amount'}, status=status.HTTP_400_BAD_REQUEST)
        
        wallet = request.user.wallet
        available_balance = float(wallet.balance - (wallet.pending_balance or 0))
        
        if amount < 100:
            return Response({'error': 'Minimum withdrawal is 100 Coins'}, status=status.HTTP_400_BAD_REQUEST)
        
        if amount > available_balance:
            return Response({'error': f'Insufficient balance. Available: {available_balance} Coins'}, status=status.HTTP_400_BAD_REQUEST)
        
        withdrawal = Transaction.objects.create(
            wallet=wallet,
            amount=-amount,
            type='withdrawal',
            status='pending',
            description=f'Withdrawal request of {amount} Coins via {method}',
            metadata={
                'method': method,
                'account_details': account_details,
                'requested_at': timezone.now().isoformat()
            }
        )
        
        wallet.balance -= amount
        wallet.total_withdrawn = F('total_withdrawn') + amount
        wallet.save()
        wallet.refresh_from_db()
        
        Notification.objects.create(
            user=request.user,
            type='payment',
            title='Withdrawal Request Submitted',
            content=f'Your withdrawal request of {amount} Coins has been submitted for processing',
            link='/earnings',
            metadata={'withdrawal_id': withdrawal.id, 'amount': amount}
        )
        
        return Response({
            'message': 'Withdrawal request submitted successfully',
            'withdrawal_id': withdrawal.id,
            'amount': amount,
            'new_balance': float(wallet.balance),
            'status': 'pending'
        })


# ==================== 4. REVIEWS VIEWSET ====================

class ReviewsViewSet(viewsets.ViewSet):
    """
    ViewSet for provider reviews
    """
    permission_classes = [IsAuthenticated, IsProviderOrReadOnly]
    
    @action(detail=False, methods=['get'], url_path='', permission_classes=[IsAuthenticated, IsProviderOrReadOnly])
    def list_reviews(self, request):
        """Get all reviews for the provider"""
        reviews = Review.objects.filter(
            reviewee=request.user
        ).select_related('reviewer', 'event').order_by('-created_at')
        
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 10))
        start = (page - 1) * page_size
        end = start + page_size
        total = reviews.count()
        
        results = []
        for r in reviews[start:end]:
            results.append({
                'id': r.id,
                'client': f"{r.reviewer.first_name} {r.reviewer.last_name}",
                'client_avatar': r.reviewer.avatar.url if r.reviewer.avatar else None,
                'rating': r.rating,
                'comment': r.comment,
                'event': r.event.title,
                'event_id': r.event.id,
                'date': r.created_at.strftime('%Y-%m-%d'),
                'helpful': r.is_helpful
            })
        
        return Response({
            'reviews': results,
            'total': total,
            'page': page,
            'page_size': page_size,
            'total_pages': (total + page_size - 1) // page_size
        })
    
    @action(detail=False, methods=['get'], url_path='stats', permission_classes=[IsAuthenticated, IsProviderOrReadOnly])
    def stats(self, request):
        """Get review statistics"""
        reviews = Review.objects.filter(reviewee=request.user)
        total = reviews.count()
        
        if total == 0:
            return Response({
                'average_rating': 0,
                'total_reviews': 0,
                'rating_distribution': []
            })
        
        rating_counts = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0}
        for r in reviews:
            rating_counts[r.rating] += 1
        
        rating_distribution = []
        for i in range(5, 0, -1):
            rating_distribution.append({
                'rating': i,
                'count': rating_counts[i],
                'percentage': round((rating_counts[i] / total * 100), 1)
            })
        
        avg_rating = sum([r.rating for r in reviews]) / total
        
        return Response({
            'average_rating': round(avg_rating, 1),
            'total_reviews': total,
            'rating_distribution': rating_distribution
        })
    
    @action(detail=True, methods=['post'], url_path='helpful', permission_classes=[IsAuthenticated, IsProviderOrReadOnly])
    def mark_helpful(self, request, pk=None):
        """Mark a review as helpful"""
        try:
            review = Review.objects.get(id=pk, reviewee=request.user)
            review.is_helpful = F('is_helpful') + 1
            review.save()
            review.refresh_from_db()
            return Response({'helpful_count': review.is_helpful})
        except Review.DoesNotExist:
            return Response({'error': 'Review not found'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=True, methods=['post'], url_path='report', permission_classes=[IsAuthenticated, IsProviderOrReadOnly])
    def report_review(self, request, pk=None):
        """Report a review"""
        reason = request.data.get('reason', 'Inappropriate review')
        
        try:
            review = Review.objects.get(id=pk, reviewee=request.user)
            
            existing_report = Report.objects.filter(
                reporter=request.user,
                reported_user=review.reviewer,
                event=review.event
            ).first()
            
            if existing_report:
                return Response({'message': 'Review already reported'}, status=status.HTTP_200_OK)
            
            Report.objects.create(
                reporter=request.user,
                reported_user=review.reviewer,
                event=review.event,
                reason=reason,
                description=f'Review ID: {review.id}\nRating: {review.rating}\nComment: {review.comment}',
                status='open'
            )
            
            return Response({'message': 'Review reported successfully'})
        except Review.DoesNotExist:
            return Response({'error': 'Review not found'}, status=status.HTTP_404_NOT_FOUND)


# ==================== 5. SETTINGS VIEWSET ====================

class ProviderSettingsViewSet(viewsets.ViewSet):
    """
    ViewSet for provider settings
    """
    permission_classes = [IsAuthenticated, IsProvider]
    
    @action(detail=False, methods=['get'], url_path='profile', permission_classes=[IsAuthenticated, IsProvider])
    def get_profile(self, request):
        """Get provider profile"""
        user = request.user
        return Response({
            'id': user.id,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'full_name': f"{user.first_name} {user.last_name}",
            'email': user.email,
            'phone': user.phone,
            'avatar': user.avatar.url if user.avatar else None,
            'bio': user.provider_profile.bio if hasattr(user, 'provider_profile') else '',
            'profession': user.provider_profile.profession if hasattr(user, 'provider_profile') else '',
            'hourly_rate': user.provider_services.first().hourly_rate if user.provider_services.exists() else 0,
            'rating': user.provider_profile.rating if hasattr(user, 'provider_profile') else 0,
            'total_events': user.provider_profile.total_events if hasattr(user, 'provider_profile') else 0,
            'joined_at': user.date_joined.strftime('%Y-%m-%d')
        })
    
    @action(detail=False, methods=['put'], url_path='profile', permission_classes=[IsAuthenticated, IsProvider])
    def update_profile(self, request):
        """Update provider profile"""
        user = request.user
        user.first_name = request.data.get('first_name', user.first_name)
        user.last_name = request.data.get('last_name', user.last_name)
        user.phone = request.data.get('phone', user.phone)
        
        if request.data.get('bio') and hasattr(user, 'provider_profile'):
            user.provider_profile.bio = request.data.get('bio')
            user.provider_profile.save()
        
        user.save()
        
        return Response({
            'message': 'Profile updated successfully',
            'profile': {
                'first_name': user.first_name,
                'last_name': user.last_name,
                'full_name': f"{user.first_name} {user.last_name}",
                'phone': user.phone,
                'bio': user.provider_profile.bio if hasattr(user, 'provider_profile') else ''
            }
        })
    
    @action(detail=False, methods=['post'], url_path='upload-avatar', permission_classes=[IsAuthenticated, IsProvider])
    def upload_avatar(self, request):
        """Upload profile avatar"""
        if 'avatar' not in request.FILES:
            return Response({'error': 'No avatar file provided'}, status=status.HTTP_400_BAD_REQUEST)
        
        avatar = request.FILES['avatar']
        
        if avatar.size > 2 * 1024 * 1024:
            return Response({'error': 'Avatar must be less than 2MB'}, status=status.HTTP_400_BAD_REQUEST)
        
        user = request.user
        if user.avatar:
            user.avatar.delete()
        user.avatar = avatar
        user.save()
        
        return Response({
            'message': 'Avatar uploaded successfully',
            'avatar_url': user.avatar.url if user.avatar else None
        })
    
    @action(detail=False, methods=['delete'], url_path='remove-avatar', permission_classes=[IsAuthenticated, IsProvider])
    def remove_avatar(self, request):
        """Remove profile avatar"""
        user = request.user
        if user.avatar:
            user.avatar.delete()
            user.avatar = None
            user.save()
            return Response({'message': 'Avatar removed successfully'})
        return Response({'message': 'No avatar to remove'}, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['put'], url_path='pricing', permission_classes=[IsAuthenticated, IsProvider])
    def update_pricing(self, request):
        """Update provider's hourly rate"""
        hourly_rate = request.data.get('hourly_rate')
        
        if not hourly_rate:
            return Response({'error': 'hourly_rate is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            hourly_rate = float(hourly_rate)
            if hourly_rate < 10 or hourly_rate > 1000:
                return Response({'error': 'Hourly rate must be between 10 and 1000'}, status=status.HTTP_400_BAD_REQUEST)
        except ValueError:
            return Response({'error': 'Invalid hourly rate'}, status=status.HTTP_400_BAD_REQUEST)
        
        updated = ProviderService.objects.filter(provider=request.user).update(hourly_rate=hourly_rate)
        
        return Response({
            'message': 'Pricing updated successfully',
            'hourly_rate': hourly_rate,
            'services_updated': updated
        })
    
    @action(detail=False, methods=['post'], url_path='change-password', permission_classes=[IsAuthenticated, IsProvider])
    def change_password(self, request):
        """Change password for provider"""
        current = request.data.get('current_password')
        new = request.data.get('new_password')
        confirm = request.data.get('confirm_password')
        
        if not all([current, new, confirm]):
            return Response({'error': 'Current password, new password, and confirm password are required'}, status=status.HTTP_400_BAD_REQUEST)
        
        if new != confirm:
            return Response({'error': 'New passwords do not match'}, status=status.HTTP_400_BAD_REQUEST)
        
        user = request.user
        if not user.check_password(current):
            return Response({'error': 'Current password is incorrect'}, status=status.HTTP_400_BAD_REQUEST)
        
        user.set_password(new)
        user.save()
        
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'message': 'Password changed successfully',
            'access': str(refresh.access_token),
            'refresh': str(refresh)
        })
    
    @action(detail=False, methods=['get'], url_path='notifications', permission_classes=[IsAuthenticated, IsProvider])
    def get_notification_settings(self, request):
        """Get notification settings"""
        return Response({
            'email': True,
            'push': True,
            'sms': False,
            'requests': True,
            'payments': True,
            'messages': True
        })
    
    @action(detail=False, methods=['put'], url_path='notifications', permission_classes=[IsAuthenticated, IsProvider])
    def update_notification_settings(self, request):
        """Update notification settings"""
        return Response({'message': 'Notification settings updated'})


# ==================== 6. CHAT VIEWSET ====================

class ChatViewSet(viewsets.ModelViewSet):
    """
    ViewSet for chat conversations
    """
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated, IsProvider]
    pagination_class = ProviderPagination
    
    def get_queryset(self):
        return Conversation.objects.filter(
            participants__user=self.request.user
        ).order_by('-updated_at')
    
    @action(detail=True, methods=['get'], url_path='messages', permission_classes=[IsAuthenticated, IsProvider])
    def get_messages(self, request, pk=None):
        """Get messages in conversation"""
        conversation = self.get_object()
        messages = Message.objects.filter(conversation=conversation).order_by('sent_at')
        
        Message.objects.filter(
            conversation=conversation,
            is_read=False
        ).exclude(sender=request.user).update(is_read=True, read_at=timezone.now())
        
        participant = ConversationParticipant.objects.filter(
            conversation=conversation,
            user=request.user
        ).first()
        if participant:
            participant.last_read_at = timezone.now()
            participant.save()
        
        results = []
        for msg in messages:
            results.append({
                'id': msg.id,
                'sender': msg.sender.id,
                'sender_name': f"{msg.sender.first_name} {msg.sender.last_name}",
                'sender_avatar': msg.sender.avatar.url if msg.sender.avatar else None,
                'content': msg.content,
                'time': msg.sent_at.isoformat(),
                'is_read': msg.is_read,
                'sent': msg.sender == request.user
            })
        
        return Response(results)
    
    @action(detail=False, methods=['get'], url_path='unread-total', permission_classes=[IsAuthenticated, IsProvider])
    def unread_total(self, request):
        """Get total unread count across all conversations"""
        conversations = self.get_queryset()
        total_unread = 0
        
        for conv in conversations:
            participant = ConversationParticipant.objects.filter(
                conversation=conv,
                user=request.user
            ).first()
            
            if participant:
                unread = Message.objects.filter(
                    conversation=conv,
                    sent_at__gt=participant.last_read_at,
                    is_read=False
                ).exclude(sender=request.user).count()
                total_unread += unread
        
        return Response({'unread_count': total_unread})
    
    @action(detail=True, methods=['post'], url_path='mark-read', permission_classes=[IsAuthenticated, IsProvider])
    def mark_read(self, request, pk=None):
        """Mark all messages in conversation as read"""
        conversation = self.get_object()
        
        Message.objects.filter(
            conversation=conversation
        ).exclude(sender=request.user).update(is_read=True, read_at=timezone.now())
        
        participant = ConversationParticipant.objects.filter(
            conversation=conversation,
            user=request.user
        ).first()
        if participant:
            participant.last_read_at = timezone.now()
            participant.save()
        
        return Response({'message': 'All messages marked as read'})


class MessageViewSet(viewsets.ModelViewSet):
    """
    ViewSet for sending messages
    """
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated, IsProvider]
    
    def get_queryset(self):
        return Message.objects.filter(conversation__participants__user=self.request.user)
    
    def perform_create(self, serializer):
        conversation_id = self.request.data.get('conversation')
        conversation = Conversation.objects.get(id=conversation_id)
        
        if not ConversationParticipant.objects.filter(
            conversation=conversation,
            user=self.request.user,
            left_at__isnull=True
        ).exists():
            raise PermissionError('You are not a participant in this conversation')
        
        serializer.save(
            sender=self.request.user,
            conversation=conversation
        )


# ==================== 7. NOTIFICATIONS VIEWSET ====================

class NotificationsViewSet(viewsets.ModelViewSet):
    """
    ViewSet for notifications
    """
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated, IsProvider]
    pagination_class = ProviderPagination
    
    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by('-created_at')
    
    @action(detail=True, methods=['post'], url_path='mark-read', permission_classes=[IsAuthenticated, IsProvider])
    def mark_read(self, request, pk=None):
        """Mark notification as read"""
        notification = self.get_object()
        notification.is_read = True
        notification.read_at = timezone.now()
        notification.save()
        return Response({'message': 'Marked as read'})
    
    @action(detail=False, methods=['post'], url_path='mark-all-read', permission_classes=[IsAuthenticated, IsProvider])
    def mark_all_read(self, request):
        """Mark all notifications as read"""
        self.get_queryset().update(is_read=True, read_at=timezone.now())
        return Response({'message': 'All notifications marked as read'})
    
    @action(detail=False, methods=['get'], url_path='unread-count', permission_classes=[IsAuthenticated, IsProvider])
    def unread_count(self, request):
        """Get unread notification count"""
        count = self.get_queryset().filter(is_read=False).count()
        return Response({'unread_count': count})


# ==================== 8. DASHBOARD STATS VIEWSET ====================

class DashboardStatsViewSet(viewsets.ViewSet):
    """
    ViewSet for dashboard statistics
    """
    permission_classes = [IsAuthenticated, IsProvider]
    
    @action(detail=False, methods=['get'], url_path='stats', permission_classes=[IsAuthenticated, IsProvider])
    def stats(self, request):
        """Get dashboard statistics for provider"""
        user = request.user
        
        if user.role != 'provider':
            return Response({'error': 'Not a provider'}, status=status.HTTP_403_FORBIDDEN)
        
        pending_requests = EventProvider.objects.filter(
            provider=user,
            status='invited'
        ).count()
        
        active_events = Event.objects.filter(
            event_providers__provider=user,
            event_providers__status='accepted',
            status__in=['approved', 'in_progress']
        ).distinct().count()
        
        upcoming_events = Event.objects.filter(
            event_providers__provider=user,
            event_providers__status='accepted',
            start_date__gt=timezone.now()
        ).distinct().count()
        
        completed_events = Event.objects.filter(
            event_providers__provider=user,
            event_providers__status='worked'
        ).distinct().count()
        
        total_earnings = Transaction.objects.filter(
            wallet=user.wallet,
            type='provider_payment',
            status='completed'
        ).aggregate(total=Coalesce(Sum('amount'), 0))['total'] or 0
        
        pending_earnings = user.wallet.pending_balance or 0
        
        rating = user.provider_profile.rating if hasattr(user, 'provider_profile') else 0
        total_reviews = user.provider_profile.total_reviews if hasattr(user, 'provider_profile') else 0
        wallet_balance = user.wallet.balance or 0
        
        recent_requests = EventProvider.objects.filter(
            provider=user,
            status='invited'
        ).select_related('event', 'event__client').order_by('-invited_at')[:3]
        
        recent_requests_data = []
        for req in recent_requests:
            hours = 0
            if req.event.end_date and req.event.start_date:
                hours = int((req.event.end_date - req.event.start_date).total_seconds() / 3600)
            
            recent_requests_data.append({
                'id': req.id,
                'event': req.event.title,
                'client': f"{req.event.client.first_name} {req.event.client.last_name}",
                'client_avatar': req.event.client.avatar.url if req.event.client.avatar else None,
                'date': req.event.start_date.strftime('%Y-%m-%d'),
                'location': req.event.location,
                'budget': float(req.payment_amount) if req.payment_amount else 0,
                'hours': hours,
                'requirements': req.event.description[:100] if req.event.description else '',
                'client_rating': req.event.client.provider_profile.rating if hasattr(req.event.client, 'provider_profile') else 0,
                'client_events': req.event.client.provider_profile.total_events if hasattr(req.event.client, 'provider_profile') else 0,
                'status': req.status
            })
        
        return Response({
            'pending_requests': pending_requests,
            'active_events': active_events,
            'upcoming_events': upcoming_events,
            'completed_events': completed_events,
            'total_earnings': float(total_earnings),
            'pending_earnings': float(pending_earnings),
            'rating': float(rating),
            'total_reviews': total_reviews,
            'wallet_balance': float(wallet_balance),
            'recent_requests': recent_requests_data
        })


# ==================== 9. SEARCH VIEWSET ====================

class SearchViewSet(viewsets.ViewSet):
    """
    ViewSet for global search
    """
    permission_classes = [IsAuthenticated, IsProvider]
    
    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated, IsProvider])
    def search(self, request):
        """Search across events, requests, and portfolio"""
        query = request.data.get('query', '').strip()
        
        if not query:
            return Response({'error': 'Query is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        results = {
            'events': [],
            'requests': [],
            'portfolio': []
        }
        
        events = Event.objects.filter(
            event_providers__provider=request.user,
            event_providers__status__in=['accepted', 'worked']
        ).filter(
            Q(title__icontains=query) |
            Q(description__icontains=query) |
            Q(location__icontains=query)
        ).distinct()[:10]
        
        for event in events:
            results['events'].append({
                'id': event.id,
                'title': event.title,
                'date': event.start_date.strftime('%Y-%m-%d'),
                'location': event.location,
                'status': event.status
            })
        
        requests_qs = EventProvider.objects.filter(
            provider=request.user,
            status='invited'
        ).filter(
            Q(event__title__icontains=query) |
            Q(event__description__icontains=query) |
            Q(event__location__icontains=query) |
            Q(event__client__first_name__icontains=query) |
            Q(event__client__last_name__icontains=query)
        ).select_related('event', 'event__client')[:10]
        
        for req in requests_qs:
            results['requests'].append({
                'id': req.id,
                'event': req.event.title,
                'client': f"{req.event.client.first_name} {req.event.client.last_name}",
                'date': req.event.start_date.strftime('%Y-%m-%d'),
                'location': req.event.location,
                'budget': float(req.payment_amount) if req.payment_amount else 0
            })
        
        portfolio = PortfolioItem.objects.filter(
            provider=request.user
        ).filter(
            Q(title__icontains=query) |
            Q(description__icontains=query)
        )[:10]
        
        for item in portfolio:
            results['portfolio'].append({
                'id': item.id,
                'title': item.title,
                'category': item.category,
                'description': item.description[:100],
                'views': item.views
            })
        
        return Response({
            'query': query,
            'total': len(results['events']) + len(results['requests']) + len(results['portfolio']),
            'results': results
        })
    
    @action(detail=False, methods=['GET'], permission_classes=[AllowAny])
    def spisifique_scersh(self, request):
        keyword = request.data.get('ma', '')
        print(keyword)
        return Response(status=status.HTTP_200_OK)