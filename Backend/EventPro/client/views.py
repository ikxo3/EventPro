# client/views.py 
from django.core.mail import EmailMessage
from django.conf import settings
import base64
from decimal import Decimal
import os
import pytz
from datetime import timedelta
from django.db.models import Q, Avg, Count, Sum, F
from django.db.models.functions import Coalesce
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from datetime import datetime, timedelta
import json
import csv
from io import StringIO
from django.http import HttpResponse
from django.core.files.base import ContentFile
import base64
from django.utils import timezone
from app.models import *
from app.serializers import *
from app.permissions import *
from .auto_assign import SmartAutoAssign
import secrets
import string
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

# ==================== SERVICE VIEWSET ====================

class ServiceViewSet(viewsets.ModelViewSet):
    queryset = Service.objects.all()
    serializer_class = ServiceSerializer
    permission_classes = [AllowAny]  # <- غيّر من IsAuthenticated إلى AllowAny
    filter_backends = [DjangoFilterBackend, SearchFilter]
    search_fields = ['name', 'description']
    
    def get_permissions(self):
        # السماح للجميع بعرض الخدمات
        return [AllowAny()]
# ==================== PROVIDER VIEWSET (Service Providers) ====================

class ProviderViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing service providers (organisers)
    """
    queryset = User.objects.filter(role='provider', is_active=True)
    serializer_class =  ProviderDetailSerializer
    permission_classes = [IsAuthenticated ,IsClient]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['first_name', 'last_name', 'email']
    ordering_fields = ['provider_profile__rating', 'provider_profile__total_events', 'created_at']  
    ordering = ['-provider_profile__rating']  
    
    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return User.objects.none()
        
        queryset = super().get_queryset()
        
        service = self.request.query_params.get('service')
        if service:
            queryset = queryset.filter(provider_services__service__name__icontains=service)
        
        min_rating = self.request.query_params.get('min_rating')
        if min_rating:
            queryset = queryset.filter(provider_profile__rating__gte=min_rating)
        
        available = self.request.query_params.get('available')
        if available == 'true':
            queryset = queryset.filter(provider_profile__is_available=True)
        
        return queryset
    
    @action(detail=True, methods=['get'])
    def portfolio(self, request, pk=None):
        """Get provider's portfolio items"""
        provider = self.get_object()
        portfolio_items = PortfolioItem.objects.filter(provider=provider)
        serializer = PortfolioItemSerializer(portfolio_items, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def reviews(self, request, pk=None):
        """Get provider's reviews"""
        provider = self.get_object()
        reviews = Review.objects.filter(reviewee=provider)
        serializer = ReviewSerializer(reviews, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def services(self, request, pk=None):
        """Get services offered by provider"""
        provider = self.get_object()
        services = ProviderService.objects.filter(provider=provider, is_active=True)
        serializer = ProviderServiceSerializer(services, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def top_rated(self, request):
        """Get top rated providers"""
        top_providers = self.get_queryset().order_by('-provider_profile__rating')[:10]
        serializer = self.get_serializer(top_providers, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def recommended(self, request):
        """Get recommended providers based on user history"""
        user = request.user
        past_events = Event.objects.filter(client=user, status='completed')
        used_services = []
        for event in past_events:
            for req in event.requirements.all():
                if req.service.name not in used_services:
                    used_services.append(req.service.name)
        
        recommended = self.get_queryset().filter(
            provider_services__service__name__in=used_services,
            provider_profile__rating__gte=4.0  # التعديل هنا
        ).distinct()[:10]
        
        serializer = self.get_serializer(recommended, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='available')
    def get_available_providers(self, request):
        """Get available providers for a specific service"""
        service_id = request.query_params.get('service_id')
        event_id = request.query_params.get('event_id')
        
        providers = self.get_queryset().filter(
            provider_profile__is_available=True,
            provider_services__is_active=True
        )
        
        if service_id:
            providers = providers.filter(provider_services__service_id=service_id)
        
        if event_id:
            event = Event.objects.get(id=event_id)
            invited = EventProvider.objects.filter(event=event).values_list('provider_id', flat=True)
            providers = providers.exclude(id__in=invited)
        
        providers = providers.order_by('-provider_profile__rating')  # التعديل هنا
        
        results = []
        for provider in providers[:20]:
            services = ProviderService.objects.filter(provider=provider, is_active=True)
            results.append({
                'id': provider.id,
                'name': f"{provider.first_name} {provider.last_name}",
                'avatar': provider.avatar.url if provider.avatar else None,
                'rating': provider.provider_profile.rating,
                'total_events': provider.provider_profile.total_events,
                'services': [{
                    'id': ps.service.id,
                    'name': ps.service.name,
                    'hourly_rate': float(ps.hourly_rate)
                } for ps in services]
            })
        
        return Response(results)

# ==================== EVENT VIEWSET ====================

class EventViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing events
    """
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = [IsAuthenticated ,IsClient]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['title', 'description', 'location']
    ordering_fields = ['start_date', 'created_at', 'total_cost']
    filterset_fields = ['status', 'category']
    
    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Event.objects.none()
        
        return Event.objects.filter(client=self.request.user).prefetch_related(
            'event_providers',
            'event_providers__provider',
            'event_providers__service',
            'requirements',
            'requirements__service'
        )
    def perform_create(self, serializer):
        auto_assign = self.request.data.get('auto_assign', False)
        requirements_data = self.request.data.get('requirements', [])
        
        event = serializer.save(client=self.request.user, status='draft')
        
        # Create requirements
        for req_data in requirements_data:
            service_id = req_data.get('service_id')
            hours_needed = req_data.get('hours_needed', 1)
            quantity = req_data.get('quantity', 1)
            
            Requirement.objects.create(
                event=event,
                service_id=service_id,
                hours_needed=hours_needed,
                quantity=quantity,
                status='pending'
            )
        
        if auto_assign:
            # Use SmartAutoAssign to generate suggestions
            auto_assigner = SmartAutoAssign(event)
            suggestions = auto_assigner.generate_suggestions()
            
            if suggestions:
                # Store suggestions in event metadata
                event.metadata['suggestions'] = suggestions
                event.save()
                
                # Create notification for client
                Notification.objects.create(
                    user=self.request.user,
                    type='event',
                    title='Smart Organiser Suggestions Ready!',
                    content=f'We found {suggestions["summary"]["matched_requirements"]} organiser suggestions for your event "{event.title}". Total cost: {suggestions["summary"]["grand_total"]} Coins.',
                    link=f'/events/{event.id}',
                    metadata={
                        'event_id': event.id,
                        'suggestions': suggestions,
                        'requires_confirmation': True
                    }
                )
        
        return event

    @action(detail=False, methods=['post'], url_path='create-with-suggestions')
    def create_with_suggestions(self, request):
        """
        Create event with smart suggestions (returns suggestions without creating event)
        """
        requirements_data = request.data.get('requirements', [])
        title = request.data.get('title')
        description = request.data.get('description')
        category = request.data.get('category')
        location = request.data.get('location')
        start_date = request.data.get('start_date')
        end_date = request.data.get('end_date')
        
        if not requirements_data:
            return Response({'error': 'Requirements are required'}, status=400)
        
        # تجهيز متطلبات مؤقتة (كقائمة قاموس) مع temp_id
        temp_requirements = []
        for idx, req_data in enumerate(requirements_data):
            try:
                service_id = req_data.get('service_id')
                if service_id:
                    service = Service.objects.get(id=service_id)
                    temp_requirements.append({
                        'requirement_id': idx + 1,  # ← Temp ID (1, 2, 3...)
                        'service': service,
                        'service_id': service.id,
                        'service_name': service.name,
                        'hours_needed': req_data.get('hours_needed', 1),
                        'quantity': req_data.get('quantity', 1)
                    })
            except Service.DoesNotExist:
                pass
        
        # إنشاء كائن SmartAutoAssign
        auto_assigner = SmartAutoAssign(None)
        
        # تمرير المتطلبات مباشرة للدالة
        suggestions_result = auto_assigner.generate_suggestions_from_requirements(temp_requirements)
        
        # Add requirement_id to each suggestion (already done in generate_suggestions_from_requirements)
        # ولكن تأكد من أن كل اقتراح يحتوي على requirement_id الصحيح
        if suggestions_result and suggestions_result.get('suggestions'):
            for suggestion in suggestions_result['suggestions']:
                # الـ requirement_id موجود بالفعل من generate_suggestions_from_requirements
                print(f"Suggestion: {suggestion.get('service')} - requirement_id: {suggestion.get('requirement_id')}")
        
        return Response({
            'suggestions': suggestions_result,
            'requirements': requirements_data,
            'message': 'Suggestions generated. Confirm to create event.'
        })



    @action(detail=False, methods=['post'], url_path='confirm-suggestions')
    def confirm_suggestions(self, request):
        """
        Create event with suggestions (without deducting payment)
        Payment will be deducted when event is activated
        """
        print("=== CONFIRM SUGGESTIONS DEBUG ===")
        print("Request data:", request.data)
        
        title = request.data.get('title')
        description = request.data.get('description')
        category = request.data.get('category')
        location = request.data.get('location')
        start_date = request.data.get('start_date')
        end_date = request.data.get('end_date')
        requirements_data = request.data.get('requirements', [])
        selected_suggestions = request.data.get('selected_suggestions', [])
        
        # Log for debugging
        print(f"Title: {title}")
        print(f"Location: {location}")
        print(f"Start date: {start_date}")
        print(f"Requirements: {requirements_data}")
        print(f"Selected suggestions: {selected_suggestions}")
        
        if not title or not location or not start_date:
            return Response({
                'error': 'Title, location, and start date are required',
                'received': {'title': title, 'location': location, 'start_date': start_date}
            }, status=400)
        
        if not requirements_data:
            return Response({'error': 'Requirements are required'}, status=400)
        
        if not selected_suggestions:
            return Response({'error': 'No suggestions selected'}, status=400)
        
        # Calculate total cost from selected suggestions
        total_cost = 0
        organisers_cost = 0
        for selected in selected_suggestions:
            cost = selected.get('total_cost')
            if cost:
                organisers_cost += float(cost)
            else:
                hourly_rate = selected.get('hourly_rate', 0)
                hours = selected.get('hours_needed', 4)
                organisers_cost += hourly_rate * hours
        
        platform_fee = round(organisers_cost * 0.03, 2)
        total_cost = organisers_cost + platform_fee
        
        print(f"Organisers cost: {organisers_cost}, Platform fee: {platform_fee}, Grand total: {total_cost}")
        
        # Check if user has enough balance (optional - we can check later at activation)
        # We'll just check now to give early warning
        try:
            wallet = request.user.wallet
            balance = float(wallet.balance)
            print(f"User balance: {balance}")
            
            # إذا كان الرصيد أقل من التكلفة، نحذر فقط ولا نمنع الإنشاء
            if balance < total_cost:
                print(f"Warning: User balance ({balance}) is less than total cost ({total_cost})")
        except Exception as e:
            print(f"Wallet error: {e}")
        
        # Create event
        try:
            from datetime import datetime
            import pytz
            local_tz = pytz.timezone('Africa/Algiers')
            
            if start_date:
                if 'T' in start_date:
                    start_date_parsed = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
                else:
                    start_date_parsed = datetime.strptime(start_date, '%Y-%m-%dT%H:%M')
                    start_date_parsed = local_tz.localize(start_date_parsed)
            else:
                start_date_parsed = timezone.now()
            
            if end_date:
                if 'T' in end_date:
                    end_date_parsed = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                else:
                    end_date_parsed = datetime.strptime(end_date, '%Y-%m-%dT%H:%M')
                    end_date_parsed = local_tz.localize(end_date_parsed)
            else:
                end_date_parsed = start_date_parsed + timedelta(hours=2)
            
            event = Event.objects.create(
                client=request.user,
                title=title,
                description=description or '',
                category=category or '',
                location=location,
                start_date=start_date_parsed,
                end_date=end_date_parsed,
                status='pending',  # waiting for activation
                total_cost=total_cost,
                platform_fee=platform_fee,
                organisers_cost=organisers_cost,  # ← الحقل الجديد
                is_paid=False,  # ← الحقل الجديد
                metadata={
                    'suggestions': selected_suggestions,
                    'requirements_data': requirements_data
                }
            )
            print(f"Event created: {event.id}")
            
        except Exception as e:
            print(f"Event creation error: {e}")
            import traceback
            traceback.print_exc()
            return Response({'error': f'Failed to create event: {str(e)}'}, status=400)
        
        # Create requirements
        requirement_map = {}  # {temp_requirement_id: real_requirement_object}
        
        for idx, req_data in enumerate(requirements_data):
            try:
                service_id = req_data.get('service_id')
                if not service_id:
                    continue
                    
                service = Service.objects.get(id=service_id)
                hours_needed = req_data.get('hours_needed', 1)
                quantity = req_data.get('quantity', 1)
                
                req = Requirement.objects.create(
                    event=event,
                    service=service,
                    hours_needed=hours_needed,
                    quantity=quantity,
                    status='pending'
                )
                temp_id = idx + 1
                requirement_map[temp_id] = req
                print(f"Requirement created: {req.id} for service: {service.name} (temp_id: {temp_id})")
                
            except Service.DoesNotExist:
                print(f"Service not found: {service_id}")
                continue
            except Exception as e:
                print(f"Requirement creation error: {e}")
                continue
        
        # Create event providers (invitations) - NO PAYMENT YET
        created_count = 0
        for selected in selected_suggestions:
            temp_requirement_id = selected.get('requirement_id')
            provider_id = selected.get('provider_id')
            
            print(f"Processing: temp_requirement_id={temp_requirement_id}, provider_id={provider_id}")
            
            if temp_requirement_id and temp_requirement_id in requirement_map:
                try:
                    requirement = requirement_map[temp_requirement_id]
                    provider = User.objects.get(id=provider_id, role='provider')
                    
                    # Get provider service rate
                    try:
                        provider_service = ProviderService.objects.get(
                            provider=provider,
                            service=requirement.service,
                            is_active=True
                        )
                        hourly_rate = float(provider_service.hourly_rate)
                    except ProviderService.DoesNotExist:
                        # Use default rate
                        hourly_rate = selected.get('hourly_rate', 50)
                    
                    payment_amount = hourly_rate * requirement.hours_needed * requirement.quantity
                    
                    # Create event provider
                    event_provider, created = EventProvider.objects.get_or_create(
                        event=event,
                        provider=provider,
                        service=requirement.service,
                        defaults={
                            'status': 'invited',
                            'payment_amount': payment_amount,
                            'invited_at': timezone.now()
                        }
                    )
                    
                    if created:
                        created_count += 1
                        print(f"Event provider created: provider={provider.email}, amount={payment_amount}")
                        
                        # Update requirement
                        requirement.assigned_provider = provider
                        requirement.status = 'assigned'
                        requirement.save()
                        
                        # Send notification to provider
                        Notification.objects.create(
                            user=provider,
                            type='event',
                            title='New Event Invitation',
                            content=f'You have been invited to "{event.title}" for {payment_amount} Coins.',
                            link=f'/events/{event.id}',
                            metadata={'event_id': event.id, 'amount': payment_amount}
                        )
                        
                        # Create chat room
                        conversation, _ = Conversation.objects.get_or_create(
                            type='event',
                            event=event
                        )
                        ConversationParticipant.objects.get_or_create(
                            conversation=conversation,
                            user=provider
                        )
                        ConversationParticipant.objects.get_or_create(
                            conversation=conversation,
                            user=request.user
                        )
                        
                except Exception as e:
                    print(f"Error creating event provider: {e}")
            else:
                print(f"WARNING: Could not find requirement for temp_id={temp_requirement_id}")
        
        return Response({
            'message': f'Event created successfully! {created_count} invitation(s) sent.',
            'event_id': event.id,
            'event': EventSerializer(event).data,
            'invitations_sent': created_count,
            'total_cost': total_cost,
            'organisers_cost': organisers_cost,
            'platform_fee': platform_fee,
            'requires_payment': True,
            'status': 'pending_activation'
        }, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['post'], url_path='filter-events')
    def filter_events(self, request):
        """Filter events by status"""
        status_filter = request.data.get('status')
        if status_filter and status_filter != 'all':
            events = self.get_queryset().filter(status=status_filter)
        else:
            events = self.get_queryset()
        
        page = self.paginate_queryset(events)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(events, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def requirements(self, request, pk=None):
        """Get event requirements"""
        event = self.get_object()
        requirements = Requirement.objects.filter(event=event)
        serializer = RequirementSerializer(requirements, many=True)
        return Response(serializer.data)


    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel_event(self, request, pk=None):
        """
        Cancel event - refund if paid, or just delete if not paid
        """
        event = self.get_object()
        user = request.user
        
        # Check if event is already paid and activated
        if event.is_paid and event.status == 'approved':
            # Refund to client
            user.wallet.balance += event.total_cost
            user.wallet.save()
            
            # Create refund transaction
            Transaction.objects.create(
                wallet=user.wallet,
                amount=event.total_cost,
                type='refund',
                status='completed',
                description=f'Refund for cancelled event: {event.title}',
                reference_type='event',
                reference_id=str(event.id)
            )
            
            # Notify organisers about cancellation
            for ep in EventProvider.objects.filter(event=event, status='accepted'):
                Notification.objects.create(
                    user=ep.provider,
                    type='event',
                    title='Event Cancelled',
                    content=f'The event "{event.title}" has been cancelled. No payment will be processed.',
                    link=f'/events/{event.id}',
                    metadata={'event_id': event.id}
                )
        
        # Delete or mark as cancelled
        event.status = 'cancelled'
        event.save()
        
        return Response({
            'message': 'Event cancelled successfully',
            'event_id': event.id,
            'status': 'cancelled',
            'refund': float(event.total_cost) if event.is_paid else 0,
            'new_balance': float(user.wallet.balance)
        })

    @action(detail=True, methods=['post'], url_path='activate')
    def activate_event(self, request, pk=None):
        """
        Activate event after all organisers accepted
        This deducts payment and transfers to organisers
        """
        event = self.get_object()
        user = request.user
        
        # Check if event is in correct state
        if event.status != 'pending':
            return Response({'error': 'Event cannot be activated'}, status=400)
        
        # Check if already paid
        if event.is_paid:
            return Response({'error': 'Event already paid and activated'}, status=400)
        
        # Check if all organisers have accepted
        event_providers = EventProvider.objects.filter(event=event)
        if not event_providers.exists():
            return Response({'error': 'No organisers assigned'}, status=400)
        
        # Check all organisers have accepted
        pending_providers = event_providers.filter(status='invited')
        if pending_providers.exists():
            return Response({
                'error': f'Waiting for {pending_providers.count()} organiser(s) to accept',
                'pending_providers': [p.provider.email for p in pending_providers]
            }, status=400)
        
        # Check if any organisers rejected
        rejected_providers = event_providers.filter(status='declined')
        if rejected_providers.exists():
            return Response({
                'error': f'{rejected_providers.count()} organiser(s) rejected. Please find replacements first.',
                'rejected_providers': [p.provider.email for p in rejected_providers]
            }, status=400)
        
        # All organisers have accepted - now deduct payment
        if user.wallet.balance < event.total_cost:
            return Response({
                'error': f'Insufficient balance. You need {event.total_cost} Coins but have {user.wallet.balance} Coins.'
            }, status=400)
        
        try:
            # 1. Deduct from client's wallet
            user.wallet.balance -= event.total_cost
            user.wallet.save()
            
            # 2. Create transaction for client
            Transaction.objects.create(
                wallet=user.wallet,
                amount=-event.total_cost,
                type='event_payment',
                status='completed',
                description=f'Payment for event: {event.title}',
                reference_type='event',
                reference_id=str(event.id),
                metadata={
                    'event_title': event.title,
                    'organisers_count': event_providers.count(),
                    'total_cost': float(event.total_cost),
                    'platform_fee': float(event.platform_fee)
                }
            )
            
            # 3. Create platform fee transaction
            if event.platform_fee > 0:
                Transaction.objects.create(
                    wallet=user.wallet,
                    amount=-event.platform_fee,
                    type='platform_fee',
                    status='completed',
                    description=f'Platform fee for event: {event.title}',
                    reference_type='event',
                    reference_id=str(event.id)
                )
            
            # 4. Transfer payment to each organiser
            for ep in event_providers.filter(status='accepted'):
                if ep.payment_amount and ep.payment_amount > 0:
                    # Add to organiser's wallet
                    ep.provider.wallet.balance += ep.payment_amount
                    ep.provider.wallet.total_earned += ep.payment_amount
                    ep.provider.wallet.save()
                    
                    # Mark as paid
                    ep.is_paid = True
                    ep.paid_at = timezone.now()
                    ep.save()
                    
                    # Create transaction for organiser
                    Transaction.objects.create(
                        wallet=ep.provider.wallet,
                        amount=ep.payment_amount,
                        type='provider_payment',
                        status='completed',
                        description=f'Payment for event: {event.title}',
                        reference_type='event',
                        reference_id=str(event.id),
                        metadata={
                            'event_title': event.title,
                            'event_id': event.id
                        }
                    )
                    
                    # Send notification to organiser
                    Notification.objects.create(
                        user=ep.provider,
                        type='payment',
                        title='Payment Received',
                        content=f'You have received {ep.payment_amount} Coins for "{event.title}"',
                        link=f'/events/{event.id}',
                        metadata={'event_id': event.id, 'amount': float(ep.payment_amount)}
                    )
            
            # 5. Update event status to active
            event.status = 'approved'
            event.is_paid = True
            event.paid_at = timezone.now()
            event.save()
            
            # 6. Send notification to client
            Notification.objects.create(
                user=user,
                type='event',
                title='Event Activated',
                content=f'Your event "{event.title}" is now active! Payment of {event.total_cost} Coins has been processed.',
                link=f'/events/{event.id}',
                metadata={'event_id': event.id, 'total_cost': float(event.total_cost)}
            )
            
            return Response({
                'message': 'Event activated successfully! Payment processed.',
                'event_id': event.id,
                'event': EventSerializer(event).data,
                'payment': {
                    'deducted': float(event.total_cost),
                    'new_balance': float(user.wallet.balance),
                    'organisers_paid': [
                        {
                            'id': ep.provider.id,
                            'name': ep.provider.email,
                            'amount': float(ep.payment_amount)
                        } for ep in event_providers.filter(status='accepted')
                    ]
                }
            })
            
        except Exception as e:
            print(f"Payment error: {e}")
            import traceback
            traceback.print_exc()
            return Response({'error': f'Payment failed: {str(e)}'}, status=400)
    @action(detail=True, methods=['get'], url_path='suggestions')
    def get_suggestions(self, request, pk=None):
        """Get smart suggestions for event"""
        event = self.get_object()
        auto_assigner = SmartAutoAssign(event)
        suggestions = auto_assigner.generate_suggestions()
        return Response(suggestions)
    
    @action(detail=True, methods=['get'], url_path='find-alternatives')
    def find_alternatives(self, request, pk=None):
        """Find alternative providers for a rejected organiser"""
        event = self.get_object()
        requirement_id = request.query_params.get('requirement_id')
        rejected_provider_id = request.query_params.get('rejected_provider_id')
        
        if not requirement_id:
            return Response({'error': 'requirement_id is required'}, status=400)
        
        try:
            requirement = Requirement.objects.get(id=requirement_id, event=event)
            auto_assigner = SmartAutoAssign(event)
            best_match = auto_assigner.get_best_match_for_requirement(requirement)
            
            # Get additional alternatives
            providers = User.objects.filter(
                role='provider',
                is_active=True,
                provider_services__service=requirement.service,
                provider_services__is_active=True,
                provider_profile__is_available=True
            )
            
            # Exclude already invited providers and the rejected one
            invited_providers = EventProvider.objects.filter(
                event=event,
                service=requirement.service
            ).values_list('provider_id', flat=True)
            
            providers = providers.exclude(id__in=invited_providers)
            
            if rejected_provider_id:
                providers = providers.exclude(id=rejected_provider_id)
            
            alternatives = []
            for provider in providers[:10]:
                provider_service = ProviderService.objects.get(
                    provider=provider,
                    service=requirement.service,
                    is_active=True
                )
                score = auto_assigner.get_provider_score(provider, requirement)
                alternatives.append({
                    'id': provider.id,
                    'name': f"{provider.first_name} {provider.last_name}",
                    'avatar': provider.avatar.url if provider.avatar else None,
                    'rating': provider.provider_profile.rating,
                    'hourly_rate': float(provider_service.hourly_rate),
                    'total_cost': float(provider_service.hourly_rate) * requirement.hours_needed * requirement.quantity,
                    'total_events': provider.provider_profile.total_events,
                    'match_score': score,
                    'match_percentage': f"{score}%"
                })
            
            return Response({
                'requirement_id': requirement.id,
                'service': requirement.service.name,
                'hours_needed': requirement.hours_needed,
                'quantity': requirement.quantity,
                'best_match': best_match,
                'alternatives': alternatives,
                'total_alternatives': len(alternatives)
            })
            
        except Requirement.DoesNotExist:
            return Response({'error': 'Requirement not found'}, status=404)
    
    @action(detail=True, methods=['post'], url_path='suggest')
    def suggest(self, request, pk=None):
        """Smart suggestion for organisers based on requirements"""
        event = self.get_object()
        auto_assigner = SmartAutoAssign(event)
        suggestions = auto_assigner.generate_suggestions()
        return Response(suggestions)
    
    @action(detail=True, methods=['post'])
    def invite(self, request, pk=None):
        """Invite providers to event"""
        event = self.get_object()
        provider_ids = request.data.get('provider_ids', [])
        requirement_id = request.data.get('requirement_id')
        
        if not provider_ids or not requirement_id:
            return Response({'error': 'provider_ids and requirement_id are required'}, status=400)
        
        try:
            requirement = Requirement.objects.get(id=requirement_id, event=event)
        except Requirement.DoesNotExist:
            return Response({'error': 'Requirement not found'}, status=404)
        
        invited = []
        errors = []
        
        for provider_id in provider_ids:
            try:
                provider = User.objects.get(id=provider_id, role='provider')
                provider_service = ProviderService.objects.get(
                    provider=provider, 
                    service=requirement.service,
                    is_active=True
                )
                
                event_provider, created = EventProvider.objects.get_or_create(
                    event=event,
                    provider=provider,
                    service=requirement.service,
                    defaults={
                        'status': 'invited',
                        'payment_amount': provider_service.hourly_rate * requirement.hours_needed * requirement.quantity
                    }
                )
                
                if created:
                    invited.append({
                        'id': provider.id,
                        'name': f"{provider.first_name} {provider.last_name}"
                    })
                    
                    # Create notification
                    Notification.objects.create(
                        user=provider,
                        type='event',
                        title='New Event Invitation',
                        content=f'You have been invited to "{event.title}" as {requirement.service.name} for {requirement.hours_needed} hours.',
                        link=f'/events/{event.id}',
                        metadata={
                            'event_id': event.id, 
                            'requirement_id': requirement.id,
                            'hours_needed': requirement.hours_needed
                        }
                    )
                    
                    # Create or update chat room
                    conversation, _ = Conversation.objects.get_or_create(
                        type='event',
                        event=event
                    )
                    ConversationParticipant.objects.get_or_create(
                        conversation=conversation,
                        user=provider
                    )
                    
                    # Update requirement if this is the first accepted
                    if not requirement.assigned_provider:
                        requirement.assigned_provider = provider
                        requirement.status = 'assigned'
                        requirement.save()
                    
                elif event_provider.status == 'declined':
                    # Re-invite if previously declined
                    event_provider.status = 'invited'
                    event_provider.save()
                    invited.append({
                        'id': provider.id,
                        'name': f"{provider.first_name} {provider.last_name}",
                        'reinvited': True
                    })
                    
            except User.DoesNotExist:
                errors.append({'provider_id': provider_id, 'error': 'Provider not found'})
            except ProviderService.DoesNotExist:
                errors.append({'provider_id': provider_id, 'error': 'Provider does not offer this service'})
        
        return Response({
            'message': f'Invited {len(invited)} providers',
            'invited': invited,
            'errors': errors
        })
    
    @action(detail=True, methods=['get'])
    def invitation_status(self, request, pk=None):
        """Get invitation status for event"""
        event = self.get_object()
        event_providers = EventProvider.objects.filter(event=event)
        
        status_data = []
        for ep in event_providers:
            status_data.append({
                'provider_id': ep.provider.id,
                'provider_name': f"{ep.provider.first_name} {ep.provider.last_name}",
                'service': ep.service.name,
                'status': ep.status,
                'status_display': ep.get_status_display(),
                'responded_at': ep.responded_at,
                'payment_amount': ep.payment_amount
            })
        
        accepted = len([s for s in status_data if s['status'] == 'accepted'])
        pending = len([s for s in status_data if s['status'] == 'invited'])
        rejected = len([s for s in status_data if s['status'] == 'declined'])
        
        return Response({
            'invitations': status_data,
            'summary': {
                'total': len(status_data),
                'accepted': accepted,
                'pending': pending,
                'rejected': rejected,
                'all_responded': pending == 0,
                'all_accepted': accepted == len(status_data)
            }
        })
    
    @action(detail=True, methods=['post'], url_path='replace-organiser')
    def replace_organiser(self, request, pk=None):
        """Replace a rejected organiser with a new one"""
        event = self.get_object()
        old_provider_id = request.data.get('old_provider_id')
        new_provider_id = request.data.get('new_provider_id')
        requirement_id = request.data.get('requirement_id')
        
        if not all([old_provider_id, new_provider_id, requirement_id]):
            return Response({'error': 'old_provider_id, new_provider_id, and requirement_id are required'}, status=400)
        
        try:
            old_event_provider = EventProvider.objects.get(
                event=event,
                provider_id=old_provider_id
            )
            requirement = Requirement.objects.get(id=requirement_id, event=event)
            new_provider = User.objects.get(id=new_provider_id, role='provider')
            
            new_event_provider, created = EventProvider.objects.update_or_create(
                event=event,
                provider=new_provider,
                service=requirement.service,
                defaults={
                    'status': 'invited',
                    'payment_amount': requirement.hours_needed * 
                        ProviderService.objects.get(provider=new_provider, service=requirement.service).hourly_rate
                }
            )
            
            old_event_provider.status = 'cancelled'
            old_event_provider.save()
            
            requirement.assigned_provider = new_provider
            requirement.save()
            
            Notification.objects.create(
                user=new_provider,
                type='event',
                title='New Event Invitation (Replacement)',
                content=f'You have been invited to {event.title} as replacement',
                link=f'/events/{event.id}'
            )
            
            conversation = Conversation.objects.filter(event=event, type='event').first()
            if conversation:
                ConversationParticipant.objects.get_or_create(
                    conversation=conversation,
                    user=new_provider
                )
            
            return Response({
                'message': 'Organiser replaced successfully',
                'new_organiser': UserSerializer(new_provider).data
            })
            
        except Exception as e:
            return Response({'error': str(e)}, status=400)
    
    @action(detail=True, methods=['post'])
    def pay(self, request, pk=None):
        """Pay for the event"""
        event = self.get_object()
        user = request.user
        
        if event.status != 'pending':
            return Response({'error': 'Event is not in pending state'}, status=400)
        
        if user.wallet.balance < event.total_cost:
            return Response({'error': 'Insufficient balance'}, status=400)
        
        user.wallet.balance -= event.total_cost
        user.wallet.save()
        
        event.status = 'approved'
        event.save()
        
        Transaction.objects.create(
            wallet=user.wallet,
            amount=-event.total_cost,
            type='event_payment',
            status='completed',
            description=f'Payment for event: {event.title}',
            reference_type='event',
            reference_id=str(event.id)
        )
        
        platform_fee = event.total_cost * 0.03
        Transaction.objects.create(
            wallet=user.wallet,
            amount=-platform_fee,
            type='platform_fee',
            status='completed',
            description=f'Platform fee for event: {event.title}',
            reference_type='event',
            reference_id=str(event.id)
        )
        
        for ep in EventProvider.objects.filter(event=event, status='accepted'):
            Notification.objects.create(
                user=ep.provider,
                type='event',
                title='Event Payment Confirmed',
                content=f'Payment for {event.title} has been confirmed',
                link=f'/events/{event.id}'
            )
        
        return Response({
            'message': 'Payment successful',
            'new_balance': user.wallet.balance
        })
    
    @action(detail=True, methods=['get'])
    def summary(self, request, pk=None):
        """Get event summary for completed events"""
        event = self.get_object()
        
        if event.status != 'completed':
            return Response({'error': 'Event is not completed'}, status=400)
        
        attendance_count = AttendanceRecord.objects.filter(event=event).count()
        
        provider_payments = EventProvider.objects.filter(
            event=event,
            status='worked',
            is_paid=True
        ).aggregate(total=Sum('payment_amount'))['total'] or 0
        
        form = Form.objects.filter(event=event).first()
        responses_count = form.responses.count() if form else 0
        
        return Response({
            'event': EventSerializer(event).data,
            'statistics': {
                'total_attendees': attendance_count,
                'total_responses': responses_count,
                'total_paid_to_providers': provider_payments,
                'platform_fee': event.platform_fee,
                'net_cost': event.total_cost - provider_payments - event.platform_fee
            }
        })
    
    @action(detail=True, methods=['patch'], url_path='update-status')
    def update_status(self, request, pk=None):
        """Update event status"""
        event = self.get_object()
        new_status = request.data.get('status')
        
        if new_status not in ['in_progress', 'completed', 'cancelled']:
            return Response({'error': 'Invalid status'}, status=400)
        
        old_status = event.status
        event.status = new_status
        event.save()
        
        if new_status == 'in_progress':
            for ep in EventProvider.objects.filter(event=event, status='accepted'):
                Notification.objects.create(
                    user=ep.provider,
                    type='event',
                    title='Event Started',
                    content=f'{event.title} has started',
                    link=f'/events/{event.id}'
                )
        
        elif new_status == 'completed':
            EventProvider.objects.filter(event=event, status='accepted').update(
                status='worked',
                is_paid=False
            )
            
            for ep in EventProvider.objects.filter(event=event, status='worked'):
                if ep.payment_amount:
                    ep.provider.wallet.pending_balance += ep.payment_amount
                    ep.provider.wallet.save()
        
        elif new_status == 'cancelled':
            if old_status == 'approved':
                user = request.user
                user.wallet.balance += event.total_cost
                user.wallet.save()
                
                Transaction.objects.create(
                    wallet=user.wallet,
                    amount=event.total_cost,
                    type='refund',
                    status='completed',
                    description=f'Refund for cancelled event: {event.title}',
                    reference_type='event',
                    reference_id=str(event.id)
                )
        
        return Response({
            'message': f'Event status updated to {new_status}',
            'event': EventSerializer(event).data
        })
    
    @action(detail=False, methods=['get'], url_path='recent')
    def recent_events(self, request):
        """Get recent events for dashboard"""
        events = self.get_queryset().order_by('-created_at')[:5]
        serializer = self.get_serializer(events, many=True)
        return Response(serializer.data)


# ==================== FORM VIEWSET ====================
class FormViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing registration forms
    """
    queryset = Form.objects.all()
    serializer_class = FormSerializer
    permission_classes = [IsAuthenticated ,IsClient]
    
    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Form.objects.none()
        return Form.objects.filter(event__client=self.request.user)
    
    def perform_create(self, serializer):
        event_id = self.request.data.get('event')
        event = Event.objects.get(id=event_id, client=self.request.user)
        form = serializer.save(event=event)
        return form
    
    def perform_update(self, serializer):
        form = serializer.save()
        return form
    
    def update(self, request, *args, **kwargs):
        print("=== UPDATE REQUEST DATA ===")
        print("Request data:", request.data)
        print("Request data type:", type(request.data))
        
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        
        if not serializer.is_valid():
            print("=== SERIALIZER ERRORS ===")
            print(serializer.errors)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        self.perform_update(serializer)
        return Response(serializer.data)
    @action(detail=True, methods=['get'])
    def responses(self, request, pk=None):
        """Get form responses"""
        form = self.get_object()
        responses = FormResponse.objects.filter(form=form)
        serializer = FormResponseSerializer(responses, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'], url_path='export-csv')
    def export_csv(self, request, pk=None):
        """Export form responses as CSV"""
        form = self.get_object()
        responses = FormResponse.objects.filter(form=form)
        
        if not responses.exists():
            return Response({'error': 'No responses to export'}, status=404)
        
        fields = form.fields.all()
        headers = ['Submitted At', 'Respondent Name', 'Respondent Email'] + [f.label for f in fields]
        
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="{form.title}_responses.csv"'
        
        writer = csv.writer(response)
        writer.writerow(headers)
        
        for form_response in responses:
            row = [
                form_response.submitted_at,
                form_response.respondent_name,
                form_response.respondent_email
            ]
            
            for field in fields:
                response_data = FormResponseData.objects.filter(
                    response=form_response,
                    field=field
                ).first()
                row.append(response_data.value if response_data else '')
            
            writer.writerow(row)
        
        return response
    
    @action(detail=True, methods=['post'], url_path='submit')
    def submit(self, request, pk=None):
        """Submit a form response"""
        form = self.get_object()
        
        if not form.is_active:
            return Response({'error': 'Form is not active'}, status=400)
        
        if form.max_responses and form.responses.count() >= form.max_responses:
            return Response({'error': 'Maximum responses reached'}, status=400)
        
        respondent_name = request.data.get('respondent_name')
        respondent_email = request.data.get('respondent_email')
        response_data = request.data.get('data', {})
        
        if not respondent_name or not respondent_email:
            return Response({'error': 'Name and email are required'}, status=400)
        
        form_response = FormResponse.objects.create(
            form=form,
            respondent_name=respondent_name,
            respondent_email=respondent_email
        )
        
        for field in form.fields.all(): 
            value = response_data.get(str(field.id), '')
            if field.is_required and not value:
                form_response.delete()
                return Response({'error': f'{field.label} is required'}, status=400)
            
            FormResponseData.objects.create(
                response=form_response,
                field=field,
                value=value
            )
        
        form.event.current_attendees += 1
        form.event.save()
        
        return Response({
            'message': 'Response submitted successfully',
            'response_id': form_response.id
        }, status=201)

    @action(detail=True, methods=['post'], url_path='generate-link')
    def generate_registration_link(self, request, pk=None):
        """
        إنشاء رابط تسجيل للفورم
        POST /api/forms/{id}/generate-link/
        Body: {
            "expires_in_days": 7,  # اختياري: عدد أيام صلاحية الرابط
            "max_uses": 100,       # اختياري: الحد الأقصى للاستخدامات (0 = غير محدود)
            "is_active": true      # اختياري: هل الرابط نشط؟
        }
        """
        form = self.get_object()
        
        # التحقق من أن المستخدم هو صاحب الفورم
        if form.event.client != request.user:
            return Response(
                {'error': 'You are not authorized to create links for this form'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # إنشاء token فريد
        token = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(32))
        
        # معالجة البيانات
        expires_in_days = request.data.get('expires_in_days', 30)
        max_uses = request.data.get('max_uses', 0)
        is_active = request.data.get('is_active', True)
        
        # حساب تاريخ انتهاء الصلاحية
        expires_at = None
        if expires_in_days:
            expires_at = timezone.now() + timedelta(days=int(expires_in_days))
        
        # إنشاء الرابط
        link = FormRegistrationLink.objects.create(
            form=form,
            link_token=token,
            is_active=is_active,
            expires_at=expires_at,
            max_uses=int(max_uses),
            created_by=request.user
        )
        
        # بناء الرابط الكامل
        base_url = request.build_absolute_uri('/').rstrip('/')
        
        serializer = FormRegistrationLinkSerializer(
            link, 
            context={'base_url': base_url, 'request': request}
        )
        
        return Response({
            'message': 'Registration link created successfully',
            'link': serializer.data,
            'registration_url': serializer.data['registration_url']
        }, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['get'], url_path='links')
    def get_registration_links(self, request, pk=None):
        """
        الحصول على جميع روابط التسجيل للفورم
        GET /api/forms/{id}/links/
        """
        form = self.get_object()
        
        # التحقق من أن المستخدم هو صاحب الفورم
        if form.event.client != request.user:
            return Response(
                {'error': 'You are not authorized to view links for this form'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        links = FormRegistrationLink.objects.filter(form=form)
        
        base_url = request.build_absolute_uri('/').rstrip('/')
        serializer = FormRegistrationLinkSerializer(
            links, 
            many=True, 
            context={'base_url': base_url, 'request': request}
        )
        
        return Response({
            'links': serializer.data,
            'total': links.count(),
            'active_links': links.filter(is_active=True).count()
        })
    
    @action(detail=True, methods=['patch'], url_path='links/(?P<link_id>[^/.]+)/toggle')
    def toggle_registration_link(self, request, pk=None, link_id=None):
        """
        تفعيل أو تعطيل رابط تسجيل
        PATCH /api/forms/{id}/links/{link_id}/toggle/
        Body: {"is_active": true/false}
        """
        form = self.get_object()
        
        # التحقق من أن المستخدم هو صاحب الفورم
        if form.event.client != request.user:
            return Response(
                {'error': 'You are not authorized to modify this link'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            link = FormRegistrationLink.objects.get(id=link_id, form=form)
        except FormRegistrationLink.DoesNotExist:
            return Response(
                {'error': 'Link not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        is_active = request.data.get('is_active')
        if is_active is not None:
            link.is_active = bool(is_active)
            link.save()
        
        base_url = request.build_absolute_uri('/').rstrip('/')
        serializer = FormRegistrationLinkSerializer(
            link, 
            context={'base_url': base_url, 'request': request}
        )
        
        return Response({
            'message': f'Link {"activated" if link.is_active else "deactivated"} successfully',
            'link': serializer.data
        })
    
    @action(detail=True, methods=['delete'], url_path='links/(?P<link_id>[^/.]+)')
    def delete_registration_link(self, request, pk=None, link_id=None):
        """
        حذف رابط تسجيل
        DELETE /api/forms/{id}/links/{link_id}/
        """
        form = self.get_object()
        
        # التحقق من أن المستخدم هو صاحب الفورم
        if form.event.client != request.user:
            return Response(
                {'error': 'You are not authorized to delete this link'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            link = FormRegistrationLink.objects.get(id=link_id, form=form)
            link.delete()
        except FormRegistrationLink.DoesNotExist:
            return Response(
                {'error': 'Link not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        return Response({
            'message': 'Link deleted successfully'
        }, status=status.HTTP_200_OK)


# ==================== PUBLIC FORM REGISTRATION VIEW (خارج الـ ViewSet) ====================

from django.views import View
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
import json

@method_decorator(csrf_exempt, name='dispatch')
class PublicFormRegistrationView(View):
    """
    عرض عام لتسجيل المستخدمين في الفورم عبر الرابط
    GET /register-form/{token}/ - عرض الفورم
    POST /register-form/{token}/ - تقديم الرد
    """
    
    def get(self, request, token):
        """عرض صفحة الفورم للتسجيل"""
        try:
            link = FormRegistrationLink.objects.get(link_token=token)
            
            # التحقق من صحة الرابط
            if not link.is_valid():
                return JsonResponse({
                    'error': 'This registration link is no longer valid',
                    'reason': 'expired' if link.expires_at and timezone.now() > link.expires_at else 'inactive' if not link.is_active else 'max_uses_reached'
                }, status=400)
            
            form = link.form
            
            # الحصول على حقول الفورم
            fields = form.fields.all().order_by('order_index')
            
            form_data = {
                'id': form.id,
                'title': form.title,
                'description': form.description,
                'fields': [
                    {
                        'id': field.id,
                        'label': field.label,
                        'type': field.field_type,
                        'required': field.is_required,
                        'options': field.options if field.options else []
                    }
                    for field in fields
                ]
            }
            
            return JsonResponse({
                'form': form_data,
                'token': token,
                'event': {
                    'id': form.event.id,
                    'title': form.event.title,
                    'date': form.event.start_date,
                    'location': form.event.location
                }
            }, status=200)
            
        except FormRegistrationLink.DoesNotExist:
            return JsonResponse({'error': 'Invalid registration link'}, status=404)
    
    def post(self, request, token):
        """تقديم الرد على الفورم"""
        try:
            link = FormRegistrationLink.objects.get(link_token=token)
            
            # التحقق من صحة الرابط
            if not link.is_valid():
                return JsonResponse({
                    'error': 'This registration link is no longer valid'
                }, status=400)
            
            form = link.form
            
            # التحقق من أن الفورم نشط
            if not form.is_active:
                return JsonResponse({'error': 'This form is no longer active'}, status=400)
            
            # التحقق من الحد الأقصى للردود
            if form.max_responses and form.responses.count() >= form.max_responses:
                return JsonResponse({'error': 'Maximum responses reached for this form'}, status=400)
            
            # قراءة البيانات
            try:
                data = json.loads(request.body) if request.body else {}
            except json.JSONDecodeError:
                return JsonResponse({'error': 'Invalid JSON data'}, status=400)
            
            respondent_name = data.get('respondent_name')
            respondent_email = data.get('respondent_email')
            response_data = data.get('data', {})
            
            if not respondent_name or not respondent_email:
                return JsonResponse({'error': 'Name and email are required'}, status=400)
            
            # إنشاء الرد
            form_response = FormResponse.objects.create(
                form=form,
                respondent_name=respondent_name,
                respondent_email=respondent_email
            )
            
            # حفظ البيانات لكل حقل
            fields = {field.id: field for field in form.fields.all()}
            
            for field_id, value in response_data.items():
                field_id = int(field_id)
                if field_id in fields:
                    field = fields[field_id]
                    if field.is_required and not value:
                        form_response.delete()
                        return JsonResponse({'error': f'{field.label} is required'}, status=400)
                    
                    FormResponseData.objects.create(
                        response=form_response,
                        field=field,
                        value=str(value)
                    )
            
            # تحديث عدد الحضور في الحدث
            form.event.current_attendees += 1
            form.event.save()
            
            # زيادة عدد استخدامات الرابط
            link.increment_use()
            
            # إنشاء إشعار لصاحب الفورم
            Notification.objects.create(
                user=form.event.client,
                type='event',
                title='New Form Submission',
                content=f'New registration for "{form.event.title}": {respondent_name}',
                link=f'/forms/{form.id}/responses',
                metadata={
                    'form_id': form.id,
                    'response_id': form_response.id,
                    'respondent_name': respondent_name
                }
            )
            
            return JsonResponse({
                'message': 'Registration submitted successfully',
                'response_id': form_response.id,
                'attendee_id': form_response.id
            }, status=201)
            
        except FormRegistrationLink.DoesNotExist:
            return JsonResponse({'error': 'Invalid registration link'}, status=404)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)
# ==================== ATTENDANCE VIEWSET ====================

class AttendanceViewSet(viewsets.ViewSet):
    """
    ViewSet for managing event attendance
    """
    permission_classes = [IsAuthenticated ,IsClient]
    
    @action(detail=False, methods=['post'])
    def check_in(self, request):
        """Check in attendee using QR code"""
        qr_data = request.data.get('qr_data')
        
        if not qr_data:
            return Response({'error': 'QR data is required'}, status=400)
        
        try:
            data = json.loads(qr_data)
            event_id = data.get('eventId')
            attendee_email = data.get('attendeeEmail')
            attendee_name = data.get('attendeeName')
            
            event = Event.objects.get(id=event_id)
            
            existing = AttendanceRecord.objects.filter(
                event=event,
                attendee_email=attendee_email
            ).first()
            
            if existing:
                return Response({
                    'message': 'Already checked in',
                    'check_in_time': existing.check_in_time
                })
            
            attendance = AttendanceRecord.objects.create(
                event=event,
                attendee_name=attendee_name,
                attendee_email=attendee_email,
                check_in_by=request.user,
                qr_code_data=qr_data
            )
            
            return Response({
                'message': 'Check-in successful',
                'check_in_time': attendance.check_in_time
            })
            
        except json.JSONDecodeError:
            return Response({'error': 'Invalid QR data'}, status=400)
        except Event.DoesNotExist:
            return Response({'error': 'Event not found'}, status=404)
    
    @action(detail=False, methods=['post'])
    def check_in_by_id(self, request):
        """Check in attendee by ID"""
        event_id = request.data.get('event_id')
        attendee_id = request.data.get('attendee_id')
        
        if not event_id or not attendee_id:
            return Response({'error': 'event_id and attendee_id are required'}, status=400)
        
        try:
            event = Event.objects.get(id=event_id)
            form_response = FormResponse.objects.get(id=attendee_id)
            
            existing = AttendanceRecord.objects.filter(
                event=event,
                attendee_email=form_response.respondent_email
            ).first()
            
            if existing:
                return Response({
                    'message': 'Already checked in',
                    'check_in_time': existing.check_in_time
                })
            
            attendance = AttendanceRecord.objects.create(
                event=event,
                form_response=form_response,
                attendee_name=form_response.respondent_name,
                attendee_email=form_response.respondent_email,
                check_in_by=request.user
            )
            
            return Response({
                'message': 'Check-in successful',
                'check_in_time': attendance.check_in_time
            })
            
        except Event.DoesNotExist:
            return Response({'error': 'Event not found'}, status=404)
        except FormResponse.DoesNotExist:
            return Response({'error': 'Attendee not found'}, status=404)


# ==================== CERTIFICATE VIEWSET ====================

from django.conf import settings

class CertificateViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing certificates
    - Backend: يرسل قوالب الصور PNG
    - Frontend: يصمم الشهادة على القالب
    - Backend: يحفظ الصورة النهائية + المعلومات
    """
    queryset = GeneratedCertificate.objects.all()
    serializer_class = GeneratedCertificateSerializer
    permission_classes = [IsAuthenticated ,IsClient]
    
    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return GeneratedCertificate.objects.none()
        
        # العميل يشاهد شهادات فعالياته
        if self.request.user.role == 'client':
            return GeneratedCertificate.objects.filter(event__client=self.request.user)
        
        # مقدم الخدمة يشاهد شهاداته الشخصية
        if self.request.user.role == 'provider':
            return GeneratedCertificate.objects.filter(recipient_email=self.request.user.email)
        
        return GeneratedCertificate.objects.none()

    # ==================== 1. إرسال قوالب الصور PNG إلى Frontend ====================
    @action(detail=False, methods=['post'], url_path='send-email')
    def send_certificate_email(self, request):
        """
        Send certificate email to recipient
        POST /api/certificates/send-email/
        """
        print("=== SEND EMAIL DEBUG ===")
        print("Request data:", request.data)
        
        recipient_email = request.data.get('recipient_email')
        recipient_name = request.data.get('recipient_name')
        event_title = request.data.get('event_title', 'Certificate')
        certificate_id = request.data.get('certificate_id')
        
        print(f"recipient_email: {recipient_email}")
        print(f"recipient_name: {recipient_name}")
        print(f"event_title: {event_title}")
        print(f"certificate_id: {certificate_id}")
        
        if not recipient_email:
            return Response({
                'error': 'recipient_email is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if not certificate_id:
            return Response({
                'error': 'certificate_id is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            certificate = GeneratedCertificate.objects.get(id=certificate_id)
            print(f"Certificate found: {certificate.id}")
            
            if not certificate.pdf_file:
                return Response({'error': 'Certificate file not found'}, status=404)
            
            # Get the file path
            certificate_file = certificate.pdf_file.path
            print(f"Certificate file path: {certificate_file}")
            
            # Simple email content
            subject = f'Your Certificate for {event_title}'
            
            html_message = f"""
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
            </head>
            <body style="font-family: Arial, sans-serif;">
                <h2>Congratulations {recipient_name}!</h2>
                <p>Please find your certificate for <strong>{event_title}</strong> attached to this email.</p>
                <p>Thank you for being part of our event!</p>
                <br>
                <p>Best regards,<br>Event Pro Team</p>
            </body>
            </html>
            """
            
            # Create email with attachment
            email = EmailMessage(
                subject,
                html_message,
                settings.DEFAULT_FROM_EMAIL,
                [recipient_email]
            )
            email.content_subtype = 'html'
            
            # Attach the certificate file
            email.attach_file(certificate_file)
            
            # Send email
            email.send(fail_silently=False)
            
            print(f"Email sent successfully to {recipient_email}")
            
            return Response({
                'message': f'Certificate sent successfully to {recipient_email}',
                'sent_to': recipient_email
            }, status=status.HTTP_200_OK)
            
        except GeneratedCertificate.DoesNotExist:
            return Response({'error': f'Certificate with id {certificate_id} not found'}, status=404)
        except Exception as e:
            print(f"Email sending error: {e}")
            import traceback
            traceback.print_exc()
            return Response({
                'error': f'Failed to send email: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    @action(detail=False, methods=['get'])
    def templates(self, request):
        """
        إرسال قوالب الشهادات (صور PNG) إلى Frontend
        """
        templates_folder = os.path.join(settings.BASE_DIR, 'media', 'certificate_templates')
        
        # قائمة القوالب المتاحة
        templates = [
            {'id': 1, 'name': 'Classic', 'image_url': '/media/certificate_templates/template_1.png'},
            {'id': 2, 'name': 'Modern', 'image_url': '/media/certificate_templates/template_2.png'},
            {'id': 3, 'name': 'Elegant', 'image_url': '/media/certificate_templates/template_3.png'},
            {'id': 4, 'name': 'Professional', 'image_url': '/media/certificate_templates/template_4.png'},
            {'id': 5, 'name': 'Gold', 'image_url': '/media/certificate_templates/template_5.png'},
        ]
        
        return Response({
            'templates': templates,
            'count': len(templates)
        })

    # ==================== 2. حفظ الشهادة (صورة + معلومات) ====================
    @action(detail=False, methods=['post'])
    def save(self, request):
        """
        Save certificate from frontend (supports file upload)
        """
        print("=== SAVE CERTIFICATE DEBUG ===")
        print("Request.FILES keys:", request.FILES.keys())
        print("Request.POST keys:", request.POST.keys())
        
        # Get data from POST (for file upload) or from request.data
        event_id = request.POST.get('event_id') or request.data.get('event_id')
        recipient_name = request.POST.get('recipient_name') or request.data.get('recipient_name')
        recipient_email = request.POST.get('recipient_email') or request.data.get('recipient_email')
        template_id = request.POST.get('template_id') or request.data.get('template_id')
        response_id = request.POST.get('response_id') or request.data.get('response_id')
        
        # Get the image file
        certificate_file = request.FILES.get('certificate_image')
        
        print(f"event_id: {event_id}")
        print(f"recipient_name: {recipient_name}")
        print(f"recipient_email: {recipient_email}")
        print(f"template_id: {template_id}")
        print(f"response_id: {response_id}")
        print(f"certificate_file: {certificate_file}")
        
        # التحقق من البيانات المطلوبة
        if not event_id:
            return Response({'error': 'event_id is required'}, status=400)
        
        if not recipient_name or not recipient_email:
            return Response({'error': 'recipient_name and recipient_email are required'}, status=400)
        
        if not certificate_file:
            return Response({'error': 'certificate_image file is required'}, status=400)
        
        try:
            # Verify event exists
            try:
                event = Event.objects.get(id=event_id)
                print(f"Event found: {event.id} - {event.title}")
            except Event.DoesNotExist:
                return Response({'error': f'Event not found with id {event_id}'}, status=404)
            
            # Verify user is authorized
            if request.user.role == 'client' and event.client != request.user:
                return Response({'error': 'Not authorized to create certificates for this event'}, status=403)
            
            # Handle response_id if provided (optional)
            form_response = None
            if response_id and response_id != 'null' and response_id != 'undefined':
                try:
                    form_response = FormResponse.objects.get(id=response_id)
                    print(f"FormResponse found: {form_response.id}")
                except FormResponse.DoesNotExist:
                    print(f"FormResponse not found with id {response_id}, continuing without it")
            
            # Handle template_id if provided (optional)
            template = None
            if template_id and template_id != 'null' and template_id != 'undefined':
                try:
                    template = CertificateTemplate.objects.get(id=template_id)
                    print(f"Template found: {template.id}")
                except CertificateTemplate.DoesNotExist:
                    print(f"Template not found with id {template_id}, continuing without it")
            
            # Create certificate record - use create() directly
            certificate = GeneratedCertificate(
                event=event,
                response=form_response,
                template=template,
                recipient_name=recipient_name,
                recipient_email=recipient_email,
                pdf_file=certificate_file,
                certificate_data={
                    'recipient_name': recipient_name,
                    'recipient_email': recipient_email,
                    'template_id': template_id,
                    'created_by': request.user.id,
                    'created_by_name': f"{request.user.first_name} {request.user.last_name}",
                    'created_at': datetime.now().isoformat()
                }
            )
            
            # Save the certificate
            certificate.save()
            
            print(f"Certificate saved with ID: {certificate.id}")
            
            return Response({
                'message': 'Certificate saved successfully',
                'certificate_id': certificate.id,
                'certificate': {
                    'id': certificate.id,
                    'event_id': event.id,
                    'event_title': event.title,
                    'recipient_name': recipient_name,
                    'recipient_email': recipient_email,
                    'image_url': certificate.pdf_file.url if certificate.pdf_file else None,
                    'created_at': certificate.created_at
                }
            }, status=201)
            
        except Exception as e:
            print(f"Error saving certificate: {str(e)}")
            import traceback
            traceback.print_exc()
            return Response({'error': str(e)}, status=500)
    def _save_certificate_image(self, base64_image, event_id, recipient_name):
        """
        تحويل الصورة من base64 إلى ملف وحفظها
        
        Args:
            base64_image: صيغة base64 للصورة (data:image/png;base64,...)
            event_id: معرف الفعالية
            recipient_name: اسم المستلم
        
        Returns:
            ملف الصورة المحفوظ
        """
        # استخراج البيانات من base64
        format, imgstr = base64_image.split(';base64,')
        ext = format.split('/')[-1]
        
        # إنشاء اسم ملف فريد
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"cert_{event_id}_{recipient_name.replace(' ', '_')}_{timestamp}.{ext}"
        
        # تحويل base64 إلى ملف
        image_data = base64.b64decode(imgstr)
        image_file = ContentFile(image_data, name=filename)
        
        return image_file
    
    # ==================== 3. استرجاع الشهادة ====================
    
    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        """
        استرجاع بيانات الشهادة للتحميل
        """
        certificate = self.get_object()
        
        return Response({
            'certificate': {
                'id': certificate.id,
                'event_id': certificate.event.id,
                'event_title': certificate.event.title,
                'event_date': certificate.event.start_date,
                'recipient_name': certificate.certificate_data.get('recipient_name'),
                'recipient_email': certificate.certificate_data.get('recipient_email'),
                'image_url': certificate.pdf_file.url if certificate.pdf_file else None,
                'created_at': certificate.created_at
            }
        })
    @action(detail=False, methods=['get'], url_path='test')
    def test_endpoint(self, request):
        """Test endpoint to check if certificate endpoints are working"""
        return Response({
            'message': 'Certificate endpoints are working!',
            'user': request.user.email if request.user.is_authenticated else 'Not authenticated',
            'available_endpoints': [
                '/certificates/',
                '/certificates/save/',
                '/certificates/send-email/',
                '/certificates/templates/'
            ]
        }, status=200)
    @action(detail=False, methods=['post'], url_path='send-email')
    def send_certificate_email(self, request):
        """
        Send certificate email to recipient
        POST /api/certificates/send-email/
        Body: {
            "recipient_email": "user@example.com",
            "recipient_name": "John Doe",
            "event_title": "Event Name",
            "certificate_id": 2
        }
        """
        recipient_email = request.data.get('recipient_email')
        recipient_name = request.data.get('recipient_name')
        event_title = request.data.get('event_title', 'Certificate')
        certificate_id = request.data.get('certificate_id')
        
        if not recipient_email:
            return Response({
                'error': 'recipient_email is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Get the certificate file URL
            certificate_url = None
            if certificate_id:
                try:
                    certificate = GeneratedCertificate.objects.get(id=certificate_id)
                    if certificate.pdf_file:
                        certificate_url = request.build_absolute_uri(certificate.pdf_file.url)
                except GeneratedCertificate.DoesNotExist:
                    pass
            
            # Create email content
            subject = f'Your Certificate for {event_title}'
            
            html_message = f"""
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body {{
                        font-family: Arial, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 600px;
                        margin: 0 auto;
                        padding: 20px;
                    }}
                    .header {{
                        background: linear-gradient(135deg, #034091, #09997a);
                        color: white;
                        padding: 30px;
                        text-align: center;
                        border-radius: 10px 10px 0 0;
                    }}
                    .content {{
                        background: #f9f9f9;
                        padding: 30px;
                        border-radius: 0 0 10px 10px;
                    }}
                    .certificate-link {{
                        display: inline-block;
                        background: #10b981;
                        color: white;
                        padding: 12px 30px;
                        text-decoration: none;
                        border-radius: 5px;
                        margin: 20px 0;
                    }}
                    .footer {{
                        text-align: center;
                        margin-top: 20px;
                        font-size: 12px;
                        color: #999;
                    }}
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>🎓 Certificate of Achievement</h1>
                </div>
                <div class="content">
                    <h2>Dear {recipient_name},</h2>
                    <p>Congratulations on your achievement!</p>
                    <p>We are pleased to present you with a certificate for completing/participating in:</p>
                    <h3 style="color: #034091;">{event_title}</h3>
                    <p>Your certificate is attached to this email.</p>
                    <p>Thank you for being part of our event!</p>
                    <br>
                    <p>Best regards,<br>
                    <strong>Event Pro Team</strong></p>
                </div>
                <div class="footer">
                    <p>This is an automated message, please do not reply.</p>
                    <p>&copy; 2025 Event Pro. All rights reserved.</p>
                </div>
            </body>
            </html>
            """
            
            # Get the certificate file from the saved record
            if certificate_id:
                try:
                    certificate = GeneratedCertificate.objects.get(id=certificate_id)
                    if certificate.pdf_file:
                        # Read the file
                        certificate_file = certificate.pdf_file.path
                        
                        # Create email with attachment
                        email = EmailMessage(
                            subject,
                            html_message,
                            settings.DEFAULT_FROM_EMAIL,
                            [recipient_email]
                        )
                        email.content_subtype = 'html'
                        
                        # Attach the certificate file
                        email.attach_file(certificate_file)
                        
                        # Send email
                        email.send(fail_silently=False)
                        
                        return Response({
                            'message': f'Certificate sent successfully to {recipient_email}',
                            'sent_to': recipient_email
                        }, status=status.HTTP_200_OK)
                    else:
                        return Response({'error': 'Certificate file not found'}, status=404)
                except GeneratedCertificate.DoesNotExist:
                    return Response({'error': 'Certificate not found'}, status=404)
            else:
                return Response({'error': 'certificate_id is required'}, status=400)
            
        except Exception as e:
            print(f"Email sending error: {e}")
            import traceback
            traceback.print_exc()
            return Response({
                'error': f'Failed to send email: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# ==================== WALLET & PAYMENT VIEWSET ====================

class WalletViewSet(viewsets.ViewSet):
    """
    ViewSet for wallet operations
    """
    permission_classes = [IsAuthenticated ,IsClient]
    
    @action(detail=False, methods=['get'])
    def info(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Not authenticated'}, status=401)
        wallet = request.user.wallet
        serializer = WalletSerializer(wallet)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def transactions(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Not authenticated'}, status=401)
        wallet = request.user.wallet
        transactions = Transaction.objects.filter(wallet=wallet)
        
        trans_type = request.query_params.get('type')
        if trans_type:
            transactions = transactions.filter(type=trans_type)
        
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 20))
        start = (page - 1) * page_size
        end = start + page_size
        
        serializer = TransactionSerializer(transactions[start:end], many=True)
        
        return Response({
            'transactions': serializer.data,
            'total': transactions.count(),
            'page': page,
            'page_size': page_size,
            'total_pages': (transactions.count() + page_size - 1) // page_size
        })

    @action(detail=False, methods=['post'])
    def add_funds(self, request):
        """Add funds to wallet (pending verification)"""
        amount = request.data.get('amount')
        proof_file = request.FILES.get('proof')
        
        if not amount or not proof_file:
            return Response({'error': 'Amount and proof are required'}, status=400)
        
        try:
            amount = float(amount)
        except ValueError:
            return Response({'error': 'Invalid amount'}, status=400)
        
        payment_proof = PaymentProof.objects.create(
            client=request.user,
            amount=amount,
            file=proof_file,
            status='pending',
            event=None 
        )
        
        Transaction.objects.create(
            wallet=request.user.wallet,
            amount=amount,
            type='deposit',
            status='pending',
            description=f'Deposit of {amount} Coins - pending verification',
            reference_type='payment_proof',
            reference_id=str(payment_proof.id)
        )
        
        return Response({
            'message': 'Payment submitted for verification',
            'payment_proof_id': payment_proof.id
        })


class PaymentProofViewSet(viewsets.ModelViewSet):
    """
    ViewSet for payment proofs
    """
    queryset = PaymentProof.objects.all()
    serializer_class = PaymentProofSerializer
    permission_classes = [IsAuthenticated ,IsClient]
    
    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return PaymentProof.objects.none()
        return PaymentProof.objects.filter(client=self.request.user)

    
    @action(detail=True, methods=['get'])
    def status(self, request, pk=None):
        """Get payment proof status"""
        proof = self.get_object()
        return Response({
            'id': proof.id,
            'status': proof.status,
            'status_display': proof.get_status_display(),
            'admin_notes': proof.admin_notes,
            'processed_at': proof.processed_at
        })


# ==================== PACKAGES VIEWSET ====================

class PackagesViewSet(viewsets.ViewSet):
    """
    ViewSet for coin packages
    """
    permission_classes = [IsAuthenticated ,IsClient]
    
    @action(detail=False, methods=['get'])
    def packages_list(self, request):
        """Get available coin packages"""
        packages = [
            {'id': 1, 'coins': 100, 'price': 1000, 'bonus': 0, 'popular': False},
            {'id': 2, 'coins': 200, 'price': 1900, 'bonus': 5, 'popular': False},
            {'id': 3, 'coins': 500, 'price': 4500, 'bonus': 10, 'popular': True},
            {'id': 4, 'coins': 1000, 'price': 8000, 'bonus': 15, 'popular': False},
            {'id': 5, 'coins': 2000, 'price': 15000, 'bonus': 20, 'popular': False},
        ]
        return Response(packages)


# ==================== CONVERSATION VIEWSET (Chat) ====================

class ConversationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for chat conversations
    """
    queryset = Conversation.objects.all()
    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated ,IsClient]
    
    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Conversation.objects.none()
        return Conversation.objects.filter(participants__user=self.request.user)
    
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context
    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        """Mark all messages in conversation as read for current user"""
        conversation = self.get_object()
        
        # Update participant's last read time
        participant = ConversationParticipant.objects.filter(
            conversation=conversation,
            user=request.user
        ).first()
        
        if participant:
            participant.last_read_at = timezone.now()
            participant.save()
        
        # Mark all messages as read
        Message.objects.filter(
            conversation=conversation
        ).exclude(sender=request.user).update(is_read=True, read_at=timezone.now())
        
        return Response({'message': 'Marked as read'})

    @action(detail=False, methods=['get'], url_path='unread-total')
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
    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """Get messages in conversation"""
        conversation = self.get_object()
        messages = Message.objects.filter(conversation=conversation).order_by('sent_at')
        
        participant = ConversationParticipant.objects.get(
            conversation=conversation,
            user=request.user
        )
        participant.last_read_at = timezone.now()
        participant.save()
        
        Message.objects.filter(
            conversation=conversation,
            is_read=False
        ).exclude(sender=request.user).update(is_read=True, read_at=timezone.now())
        
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def unread_count(self, request, pk=None):
        """Get unread count for conversation"""
        conversation = self.get_object()
        participant = ConversationParticipant.objects.get(
            conversation=conversation,
            user=request.user
        )
        
        unread_count = Message.objects.filter(
            conversation=conversation,
            sent_at__gt=participant.last_read_at,
            is_read=False
        ).exclude(sender=request.user).count()
        
        return Response({'unread_count': unread_count})
    @action(detail=False, methods=['get'], url_path='unread-total')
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

class MessageViewSet(viewsets.ModelViewSet):
    """
    ViewSet for messages
    """
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Message.objects.none()
        return Message.objects.filter(conversation__participants__user=self.request.user)
    
    def perform_create(self, serializer):
        conversation_id = self.request.data.get('conversation')
        conversation = Conversation.objects.get(id=conversation_id)
        
        # Verify user is participant
        if not ConversationParticipant.objects.filter(
            conversation=conversation,
            user=self.request.user,
            left_at__isnull=True
        ).exists():
            raise PermissionError('You are not a participant in this conversation')
        
        message = serializer.save(
            sender=self.request.user,
            conversation=conversation
        )
        
        # Update conversation updated_at
        conversation.updated_at = timezone.now()
        conversation.save(update_fields=['updated_at'])
        
        # Create notification for other participants
        other_participants = conversation.participants.exclude(user=self.request.user)
        for participant in other_participants:
            Notification.objects.create(
                user=participant.user,
                type='chat',
                title='New Message',
                content=f'New message in {conversation.event.title if conversation.event else "chat"}',
                link=f'/chat/{conversation.id}',
                metadata={'conversation_id': conversation.id}
            )
        
        return message
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark message as read"""
        message = self.get_object()
        message.is_read = True
        message.read_at = timezone.now()
        message.save()
        return Response({'message': 'Marked as read'})

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        """Mark all messages as read in a conversation"""
        conversation_id = request.data.get('conversation_id')
        
        if not conversation_id:
            return Response({'error': 'conversation_id is required'}, status=400)
        
        try:
            conversation = Conversation.objects.get(id=conversation_id)
            
            # Verify user is participant
            ConversationParticipant.objects.get(
                conversation=conversation,
                user=request.user,
                left_at__isnull=True
            )
            
            # Mark all messages as read
            Message.objects.filter(
                conversation=conversation
            ).exclude(sender=request.user).update(is_read=True, read_at=timezone.now())
            
            # Update participant's last_read_at
            participant = ConversationParticipant.objects.get(
                conversation=conversation,
                user=request.user
            )
            participant.last_read_at = timezone.now()
            participant.save()
            
            return Response({'message': 'All messages marked as read'})
            
        except Conversation.DoesNotExist:
            return Response({'error': 'Conversation not found'}, status=404)
        except ConversationParticipant.DoesNotExist:
            return Response({'error': 'Not a participant'}, status=403)
# ==================== REVIEW VIEWSET ====================

class ReviewViewSet(viewsets.ModelViewSet):
    """
    ViewSet for reviews
    """
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated ,IsClientOrReadOnly]
    
    def get_queryset(self):
        # إذا كان المستخدم غير مصادق، أرجع queryset فارغ
        if not self.request.user.is_authenticated:
            return Review.objects.none()
        
        queryset = Review.objects.all()
        
        event_id = self.request.query_params.get('event')
        if event_id:
            queryset = queryset.filter(event_id=event_id)
        
        provider_id = self.request.query_params.get('provider')
        if provider_id:
            queryset = queryset.filter(reviewee_id=provider_id)
        
        return queryset



    def perform_create(self, serializer):
        serializer.save(
            reviewer=self.request.user,
            reviewee_id=self.request.data.get('reviewee')
        )
    
    @action(detail=True, methods=['post'])
    def mark_helpful(self, request, pk=None):
        """Mark review as helpful"""
        review = self.get_object()
        review.is_helpful = F('is_helpful') + 1
        review.save()
        review.refresh_from_db()
        return Response({'helpful_count': review.is_helpful})
    @action(detail=True, methods=['post'])
    def unmark_helpful(self, request, pk=None):
        """Remove helpful mark from review"""
        review = self.get_object()
        if review.is_helpful > 0:
            review.is_helpful = F('is_helpful') - 1
            review.save()
            review.refresh_from_db()
        return Response({'helpful_count': review.is_helpful})

    @action(detail=True, methods=['post'])
    def report_review(self, request, pk=None):
        """Report a review"""
        review = self.get_object()
        reason = request.data.get('reason')
        
        Report.objects.create(
            reporter=request.user,
            reported_user=review.reviewer,
            event=review.event,
            reason=reason or 'Inappropriate review',
            description=f'Review ID: {review.id}',
            status='open'
        )
        
        return Response({'message': 'Review reported successfully'})


# ==================== REPORT VIEWSET ====================

class ReportViewSet(viewsets.ModelViewSet):
    """
    ViewSet for reports
    """
    queryset = Report.objects.all()
    serializer_class = ReportSerializer
    permission_classes = [IsAuthenticated ,IsClient]
    
    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Report.objects.none()
        return Report.objects.filter(reporter=self.request.user)

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user)
    
    @action(detail=True, methods=['post'])
    def cancel_report(self, request, pk=None):
        """Cancel a report if still open"""
        report = self.get_object()
        
        if report.status != 'open':
            return Response({'error': 'Report cannot be cancelled'}, status=400)
        
        report.status = 'resolved'
        report.admin_notes = 'Cancelled by reporter'
        report.resolved_at = timezone.now()
        report.save()
        
        return Response({'message': 'Report cancelled'})


# ==================== NOTIFICATION VIEWSET ====================

class NotificationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for notifications
    """
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated ,IsClient]
    
    def get_queryset(self):
        # إذا كان المستخدم غير مصادق، أرجع queryset فارغ
        if not self.request.user.is_authenticated:
            return Notification.objects.none()
        return Notification.objects.filter(user=self.request.user).order_by('-created_at')
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark notification as read"""
        notification = self.get_object()
        notification.is_read = True
        notification.read_at = timezone.now()
        notification.save()
        return Response({'message': 'Marked as read'})
    
    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        """Mark all notifications as read"""
        self.get_queryset().update(is_read=True, read_at=timezone.now())
        return Response({'message': 'All notifications marked as read'})
    
    @action(detail=False, methods=['get'])
    def unread_count(self, request):
        """Get unread notification count"""
        count = self.get_queryset().filter(is_read=False).count()
        return Response({'unread_count': count})


# ==================== DASHBOARD STATS VIEWSET ====================

class DashboardViewSet(viewsets.ViewSet):
    """
    ViewSet for dashboard statistics
    """
    permission_classes = [IsAuthenticated ,IsClient]
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        user = request.user
        
        if not user.is_authenticated:
            return Response({'error': 'Not authenticated'}, status=401)
        
        if user.role == 'client':
            events = Event.objects.filter(client=user)
            total_events = events.count()
            active_events = events.filter(status='approved').count()
            pending_events = events.filter(status='pending').count()
            completed_events = events.filter(status='completed').count()
            total_spent = Transaction.objects.filter(
                wallet=user.wallet,
                type='event_payment',
                status='completed'
            ).aggregate(total=Coalesce(Sum('amount'), 0))['total'] * -1
            
            recent_events = events.order_by('-created_at')[:5]
            
            return Response({
                'total_events': total_events,
                'active_events': active_events,
                'pending_events': pending_events,
                'completed_events': completed_events,
                'total_spent': abs(total_spent),
                'wallet_balance': user.wallet.balance,
                'recent_events': EventSerializer(recent_events, many=True).data
            })
        
        elif user.role == 'provider':
            events = Event.objects.filter(event_providers__provider=user)
            total_events = events.count()
            upcoming_events = events.filter(start_date__gt=timezone.now()).count()
            completed_events = events.filter(status='completed').count()
            total_earned = Transaction.objects.filter(
                wallet=user.wallet,
                type='provider_payment',
                status='completed'
            ).aggregate(total=Coalesce(Sum('amount'), 0))['total']
            
            return Response({
                'total_events': total_events,
                'upcoming_events': upcoming_events,
                'completed_events': completed_events,
                'total_earned': total_earned or 0,
                'wallet_balance': user.wallet.balance,
                'pending_balance': user.wallet.pending_balance,
                'rating': user.provider_profile.rating
            })
        
        return Response({'error': 'Invalid role'}, status=400)



# ==================== SEARCH VIEWSET ====================

class SearchViewSet(viewsets.ViewSet):
    """
    ViewSet for global search
    """
    permission_classes = [IsAuthenticated ,IsClient]
    
    @action(detail=False, methods=['post'])
    def search(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Not authenticated'}, status=401)
        
        query = request.data.get('query', '').strip()
        
        if not query:
            return Response({'error': 'Query is required'}, status=400)
        
        results = {
            'events': [],
            'providers': [],
            'forms': []
        }
        
        events = Event.objects.filter(
            Q(client=request.user) |
            Q(event_providers__provider=request.user),
            Q(title__icontains=query) |
            Q(description__icontains=query) |
            Q(location__icontains=query)
        ).distinct()[:10]
        results['events'] = EventSerializer(events, many=True).data
        
        providers = User.objects.filter(
            role='provider'
        ).filter(
            Q(first_name__icontains=query) |
            Q(last_name__icontains=query) |
            Q(provider_services__service__name__icontains=query)
        ).distinct()[:10]
        results['providers'] = UserSerializer(providers, many=True).data
        
        forms = Form.objects.filter(
            event__client=request.user
        ).filter(
            Q(title__icontains=query) |
            Q(description__icontains=query)
        )[:10]
        results['forms'] = FormSerializer(forms, many=True).data
        
        return Response(results)
    
    @action(detail=False, methods=['get'])
    def search_history(self, request):
        return Response({'history': []})

# ==================== HISTORY VIEWSET ====================

class HistoryViewSet(viewsets.ViewSet):
    """
    ViewSet for activity history
    """
    permission_classes = [IsAuthenticated ,IsClient]
    @action(detail=False, methods=['get'])
    def history_list(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Not authenticated'}, status=401)
        
        user = request.user
        
        activities = []
        
        for event in Event.objects.filter(client=user)[:20]:
            activities.append({
                'date': event.created_at,
                'action': 'Event Created',
                'details': event.title,
                'status': event.status,
                'type': 'event'
            })
        
        for trans in Transaction.objects.filter(wallet=user.wallet)[:20]:
            activities.append({
                'date': trans.created_at,
                'action': 'Transaction',
                'details': trans.description,
                'status': trans.status,
                'type': 'transaction'
            })
        
        activities.sort(key=lambda x: x['date'], reverse=True)
        
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 20))
        start = (page - 1) * page_size
        end = start + page_size
        
        for act in activities:
            act['date'] = act['date'].strftime('%Y-%m-%d')
        
        return Response({
            'history': activities[start:end],
            'total': len(activities),
            'page': page,
            'page_size': page_size,
            'total_pages': (len(activities) + page_size - 1) // page_size
        })
    @action(detail=False, methods=['post'])
    def filter_history(self, request):
        """Filter history by type"""
        type_filter = request.data.get('type')
        start_date = request.data.get('start_date')
        end_date = request.data.get('end_date')
        
        return self.history_list(request)