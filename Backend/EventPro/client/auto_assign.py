# client/auto_assign.py
"""
Smart Auto-Assign Module for Event Pro
Logic-based intelligent matching for event requirements
"""
from django.db.models import Q, F, Count, Avg
from django.utils import timezone
from app.models import User, ProviderProfile, ProviderService, Requirement, EventProvider, Service
from app.serializers import UserSerializer
import math
from decimal import Decimal
from django.db.models import Q, F, Count, Avg
from django.utils import timezone
from app.models import User, ProviderProfile, ProviderService, Requirement, EventProvider
from app.serializers import UserSerializer
import math
from decimal import Decimal


class SmartAutoAssign:
    """
    Intelligent provider matching system based on:
    - Rating and reliability
    - Availability
    - Past performance
    - Service compatibility
    - Price matching
    """
    
    def __init__(self, event):
        self.event = event
        if event:
            self.event_location = event.location
            self.event_date = event.start_date
        else:
            self.event_location = None
            self.event_date = None
        
    def get_provider_score(self, provider, requirement):
        """
        Calculate a matching score for a provider (0-100)
        Higher score = better match
        """
        score = 0
        
        # 1. Rating score (max 30 points)
        rating = provider.provider_profile.rating if hasattr(provider, 'provider_profile') else 0
        score += rating * 6
        
        # 2. Experience score (max 20 points)
        total_events = provider.provider_profile.total_events if hasattr(provider, 'provider_profile') else 0
        experience_score = min(20, total_events / 3)
        score += experience_score
        
        # 3. Availability score (max 15 points)
        if provider.provider_profile.is_available:
            score += 10
            if self.event and self.event_date:
                if provider.provider_profile.available_from and provider.provider_profile.available_to:
                    event_date = self.event_date.date()
                    if (provider.provider_profile.available_from <= event_date <= 
                        provider.provider_profile.available_to):
                        score += 5
                else:
                    score += 5
            else:
                score += 5
        else:
            score += 0
        
        # 4. Reliability score (max 15 points)
        if total_events > 0:
            accepted_count = EventProvider.objects.filter(
                provider=provider,
                status='accepted'
            ).count()
            reliability = (accepted_count / total_events) * 15 if total_events > 0 else 10
            score += min(15, reliability)
        else:
            score += 5
        
        # 5. Price compatibility score (max 10 points)
        try:
            provider_service = ProviderService.objects.get(
                provider=provider,
                service=requirement.service,
                is_active=True
            )
            
            avg_rate = ProviderService.objects.filter(
                service=requirement.service,
                is_active=True
            ).aggregate(avg=Avg('hourly_rate'))['avg']
            
            if avg_rate is None:
                avg_rate = Decimal('50')
            
            hourly_rate = provider_service.hourly_rate
            
            # Convert to float for comparison
            hourly_rate_float = float(hourly_rate)
            avg_rate_float = float(avg_rate)
            
            if hourly_rate_float <= avg_rate_float * 0.8:
                score += 10
            elif hourly_rate_float <= avg_rate_float:
                score += 7
            elif hourly_rate_float <= avg_rate_float * 1.1:
                score += 5
            elif hourly_rate_float <= avg_rate_float * 1.2:
                score += 3
            else:
                score += 1
                
        except ProviderService.DoesNotExist:
            score += 0
        
        # 6. Past collaboration bonus (max 10 points)
        if self.event and EventProvider.objects.filter(
            provider=provider,
            event__client=self.event.client,
            status='worked'
        ).exists():
            score += 10
        elif self.event and EventProvider.objects.filter(
            provider=provider,
            event__client=self.event.client
        ).exists():
            score += 5
        
        # 7. Speed bonus for fast response (max 10 points)
        score += 5
        
        return round(min(100, score), 1)
    
    def get_available_providers(self, requirement):
        """
        Get all available providers for a requirement
        """
        providers = User.objects.filter(
            role='provider',
            is_active=True,
            provider_profile__is_available=True,
            provider_services__service=requirement.service,
            provider_services__is_active=True
        ).exclude(
            event_providers__event=self.event,
            event_providers__service=requirement.service
        ).distinct()
        
        assigned_providers = Requirement.objects.filter(
            event=self.event,
            assigned_provider__isnull=False
        ).values_list('assigned_provider_id', flat=True)
        
        providers = providers.exclude(id__in=assigned_providers)
        
        return providers
    
    def generate_suggestions(self):
        """
        Generate smart suggestions for all event requirements
        """
        if not self.event:
            return None
        
        requirements = Requirement.objects.filter(
            event=self.event,
            status='pending'
        )
        
        if not requirements.exists():
            return None
        
        suggestions = []
        used_providers = []
        
        for req in requirements:
            providers = self.get_available_providers(req)
            
            if not providers.exists():
                suggestions.append({
                    'requirement_id': req.id,
                    'service': req.service.name,
                    'hours_needed': req.hours_needed,
                    'quantity': req.quantity,
                    'status': 'no_providers',
                    'message': f'No providers available for {req.service.name}'
                })
                continue
            
            provider_scores = []
            for provider in providers:
                if provider.id in used_providers:
                    continue
                    
                score = self.get_provider_score(provider, req)
                try:
                    provider_service = ProviderService.objects.get(
                        provider=provider,
                        service=req.service,
                        is_active=True
                    )
                    hourly_rate = float(provider_service.hourly_rate)
                except ProviderService.DoesNotExist:
                    hourly_rate = 0
                
                provider_scores.append({
                    'provider': provider,
                    'score': score,
                    'hourly_rate': hourly_rate,
                    'total_cost': hourly_rate * req.hours_needed * req.quantity
                })
            
            provider_scores.sort(key=lambda x: x['score'], reverse=True)
            
            for ps in provider_scores[:3]:
                suggestions.append({
                    'requirement_id': req.id,
                    'service': req.service.name,
                    'service_id': req.service.id,
                    'hours_needed': req.hours_needed,
                    'quantity': req.quantity,
                    'provider': UserSerializer(ps['provider']).data,
                    'provider_id': ps['provider'].id,
                    'hourly_rate': ps['hourly_rate'],
                    'total_cost': ps['total_cost'],
                    'match_score': ps['score'],
                    'match_percentage': f"{ps['score']}%"
                })
                used_providers.append(ps['provider'].id)
        
        total_cost = sum(s.get('total_cost', 0) for s in suggestions if s.get('total_cost'))
        platform_fee = round(total_cost * 0.03, 2)
        grand_total = total_cost + platform_fee
        
        if suggestions:
            avg_score = sum(s.get('match_score', 0) for s in suggestions) / len(suggestions)
            match_quality = 'excellent' if avg_score >= 80 else 'good' if avg_score >= 65 else 'fair' if avg_score >= 50 else 'poor'
        else:
            match_quality = 'no_matches'
        
        return {
            'suggestions': suggestions,
            'summary': {
                'total_requirements': requirements.count(),
                'matched_requirements': len([s for s in suggestions if s.get('provider_id')]),
                'unmatched_requirements': len([s for s in suggestions if s.get('status') == 'no_providers']),
                'total_cost': total_cost,
                'platform_fee': platform_fee,
                'grand_total': grand_total,
                'average_match_score': round(avg_score, 1) if suggestions else 0,
                'match_quality': match_quality
            },
            'timestamp': timezone.now().isoformat()
        }
    

    def generate_suggestions_from_requirements(self, requirements_data):
        """
        Generate smart suggestions from requirements data directly (without saved event)
        """
        if not requirements_data:
            return None
        
        suggestions = []
        used_providers = []
        
        for req_data in requirements_data:
            # Get the temporary requirement_id
            temp_requirement_id = req_data.get('requirement_id')
            service = req_data.get('service')
            hours_needed = req_data.get('hours_needed', 1)
            quantity = req_data.get('quantity', 1)
            service_id = req_data.get('service_id')
            
            # إذا لم يكن لدينا كائن Service، حاول جلبه من قاعدة البيانات
            if not service and service_id:
                try:
                    service = Service.objects.get(id=service_id)
                except Service.DoesNotExist:
                    suggestions.append({
                        'requirement_id': temp_requirement_id,
                        'service': 'Unknown',
                        'service_id': service_id,
                        'hours_needed': hours_needed,
                        'quantity': quantity,
                        'status': 'no_providers',
                        'message': f'Service not found'
                    })
                    continue
            
            if not service:
                suggestions.append({
                    'requirement_id': temp_requirement_id,
                    'service': 'Unknown',
                    'hours_needed': hours_needed,
                    'quantity': quantity,
                    'status': 'no_providers',
                    'message': 'Service information missing'
                })
                continue
            
            # البحث عن مقدمي خدمات متاحين لهذه الخدمة
            providers = User.objects.filter(
                role='provider',
                is_active=True,
                provider_profile__is_available=True,
                provider_services__service=service,
                provider_services__is_active=True
            ).exclude(
                id__in=used_providers
            ).distinct()
            
            if not providers.exists():
                suggestions.append({
                    'requirement_id': temp_requirement_id,
                    'service': service.name,
                    'service_id': service.id,
                    'hours_needed': hours_needed,
                    'quantity': quantity,
                    'status': 'no_providers',
                    'message': f'No providers available for {service.name}'
                })
                continue
            
            # حساب النقاط وترتيب مقدمي الخدمات
            provider_scores = []
            for provider in providers:
                if provider.id in used_providers:
                    continue
                
                # حساب النقاط
                score = self._calculate_provider_score_for_service(provider, service, hours_needed)
                try:
                    provider_service = ProviderService.objects.get(
                        provider=provider,
                        service=service,
                        is_active=True
                    )
                    hourly_rate = float(provider_service.hourly_rate)
                except ProviderService.DoesNotExist:
                    hourly_rate = 0
                
                provider_scores.append({
                    'provider': provider,
                    'score': score,
                    'hourly_rate': hourly_rate,
                    'total_cost': hourly_rate * hours_needed * quantity
                })
            
            # ترتيب حسب النقاط (الأعلى أولاً)
            provider_scores.sort(key=lambda x: x['score'], reverse=True)
            
            # أخذ أفضل 3 اقتراحات
            for ps in provider_scores[:3]:
                suggestions.append({
                    'requirement_id': temp_requirement_id,  # ← هذا مهم جداً!
                    'service': service.name,
                    'service_id': service.id,
                    'hours_needed': hours_needed,
                    'quantity': quantity,
                    'provider': {
                        'id': ps['provider'].id,
                        'email': ps['provider'].email,
                        'first_name': ps['provider'].first_name,
                        'last_name': ps['provider'].last_name,
                        'full_name': f"{ps['provider'].first_name} {ps['provider'].last_name}",
                        'rating': float(ps['provider'].provider_profile.rating) if hasattr(ps['provider'], 'provider_profile') else 0,
                        'total_events': ps['provider'].provider_profile.total_events if hasattr(ps['provider'], 'provider_profile') else 0,
                        'avatar': ps['provider'].avatar.url if ps['provider'].avatar else None
                    },
                    'provider_id': ps['provider'].id,
                    'provider_name': f"{ps['provider'].first_name} {ps['provider'].last_name}",
                    'hourly_rate': ps['hourly_rate'],
                    'total_cost': ps['total_cost'],
                    'match_score': ps['score'],
                    'match_percentage': f"{ps['score']}%"
                })
                used_providers.append(ps['provider'].id)
        
        # حساب المجاميع
        total_cost = sum(s.get('total_cost', 0) for s in suggestions if s.get('total_cost'))
        platform_fee = round(total_cost * 0.03, 2)
        grand_total = total_cost + platform_fee
        
        matched = len([s for s in suggestions if s.get('provider_id')])
        unmatched = len([s for s in suggestions if s.get('status') == 'no_providers'])
        
        avg_score = 0
        if suggestions:
            scores = [s.get('match_score', 0) for s in suggestions if s.get('match_score')]
            if scores:
                avg_score = sum(scores) / len(scores)
        
        return {
            'suggestions': suggestions,
            'summary': {
                'total_requirements': len(requirements_data),
                'matched_requirements': matched,
                'unmatched_requirements': unmatched,
                'total_cost': total_cost,
                'platform_fee': platform_fee,
                'grand_total': grand_total,
                'average_match_score': round(avg_score, 1)
            },
            'timestamp': timezone.now().isoformat()
        }
    def _calculate_provider_score_for_service(self, provider, service, hours_needed):
        """
        Calculate a matching score for a provider without requiring a Requirement object
        """
        score = 0
        
        # 1. Rating score (max 30 points)
        rating = provider.provider_profile.rating if hasattr(provider, 'provider_profile') else 0
        score += rating * 6
        
        # 2. Experience score (max 20 points)
        total_events = provider.provider_profile.total_events if hasattr(provider, 'provider_profile') else 0
        experience_score = min(20, total_events / 3)
        score += experience_score
        
        # 3. Availability score (max 15 points)
        if hasattr(provider, 'provider_profile') and provider.provider_profile.is_available:
            score += 15
        else:
            score += 5
        
        # 4. Reliability score (max 15 points)
        if total_events > 0:
            accepted_count = EventProvider.objects.filter(
                provider=provider,
                status='accepted'
            ).count()
            reliability = (accepted_count / total_events) * 15 if total_events > 0 else 10
            score += min(15, reliability)
        else:
            score += 5
        
        # 5. Price compatibility score (max 10 points)
        try:
            provider_service = ProviderService.objects.get(
                provider=provider,
                service=service,
                is_active=True
            )
            
            avg_rate = ProviderService.objects.filter(
                service=service,
                is_active=True
            ).aggregate(avg=Avg('hourly_rate'))['avg']
            
            if avg_rate is None:
                avg_rate = Decimal('50')
            
            hourly_rate = provider_service.hourly_rate
            
            # Convert to float for comparison
            hourly_rate_float = float(hourly_rate)
            avg_rate_float = float(avg_rate)
            
            if hourly_rate_float <= avg_rate_float * 0.8:
                score += 10
            elif hourly_rate_float <= avg_rate_float:
                score += 7
            elif hourly_rate_float <= avg_rate_float * 1.1:
                score += 5
            elif hourly_rate_float <= avg_rate_float * 1.2:
                score += 3
            else:
                score += 1
                
        except ProviderService.DoesNotExist:
            score += 0
        
        # 6. Past collaboration bonus (max 10 points)
        # Since we don't have event, we add a neutral score
        score += 5
        
        return round(min(100, score), 1)
    

    def confirm_suggestions(self, selected_suggestions):
        """
        Confirm selected suggestions and create event providers
        """
        results = {
            'created': [],
            'failed': [],
            'total_cost': 0
        }
        
        print(f"Confirming {len(selected_suggestions)} suggestions")
        
        for suggestion in selected_suggestions:
            requirement_id = suggestion.get('requirement_id')
            provider_id = suggestion.get('provider_id')
            
            print(f"Processing: requirement_id={requirement_id}, provider_id={provider_id}")
            
            if not requirement_id or not provider_id:
                results['failed'].append({
                    'requirement_id': requirement_id,
                    'provider_id': provider_id,
                    'error': 'Missing requirement_id or provider_id'
                })
                continue
            
            try:
                # Get requirement
                requirement = Requirement.objects.get(
                    id=requirement_id,
                    event=self.event
                )
                print(f"Found requirement: {requirement.id} for service: {requirement.service.name}")
                
                # Get provider
                provider = User.objects.get(id=provider_id, role='provider')
                print(f"Found provider: {provider.email}")
                
                # Get provider service
                try:
                    provider_service = ProviderService.objects.get(
                        provider=provider,
                        service=requirement.service,
                        is_active=True
                    )
                    print(f"Found provider service: hourly_rate={provider_service.hourly_rate}")
                except ProviderService.DoesNotExist:
                    # Create provider service if not exists
                    provider_service = ProviderService.objects.create(
                        provider=provider,
                        service=requirement.service,
                        hourly_rate=50,  # Default rate
                        is_active=True
                    )
                    print(f"Created provider service with default rate 50")
                
                # Calculate payment amount
                payment_amount = float(provider_service.hourly_rate) * requirement.hours_needed * requirement.quantity
                print(f"Payment amount: {payment_amount}")
                
                # Create or update event provider
                event_provider, created = EventProvider.objects.update_or_create(
                    event=self.event,
                    provider=provider,
                    service=requirement.service,
                    defaults={
                        'status': 'invited',
                        'payment_amount': payment_amount,
                        'invited_at': timezone.now()
                    }
                )
                
                if created:
                    print(f"Created new event provider: {event_provider.id}")
                else:
                    print(f"Updated existing event provider: {event_provider.id}")
                
                # Update requirement
                requirement.assigned_provider = provider
                requirement.status = 'assigned'
                requirement.save()
                print(f"Updated requirement {requirement.id}: assigned_provider={provider.id}, status=assigned")
                
                results['created'].append({
                    'requirement_id': requirement.id,
                    'provider_id': provider.id,
                    'provider_name': f"{provider.first_name} {provider.last_name}",
                    'service': requirement.service.name,
                    'total_cost': payment_amount
                })
                results['total_cost'] += payment_amount
                
            except Requirement.DoesNotExist as e:
                print(f"Requirement not found: {e}")
                results['failed'].append({
                    'requirement_id': requirement_id,
                    'provider_id': provider_id,
                    'error': f'Requirement not found: {requirement_id}'
                })
            except User.DoesNotExist as e:
                print(f"Provider not found: {e}")
                results['failed'].append({
                    'requirement_id': requirement_id,
                    'provider_id': provider_id,
                    'error': f'Provider not found: {provider_id}'
                })
            except Exception as e:
                print(f"Unexpected error: {e}")
                import traceback
                traceback.print_exc()
                results['failed'].append({
                    'requirement_id': requirement_id,
                    'provider_id': provider_id,
                    'error': str(e)
                })
        
        print(f"Confirm results: {len(results['created'])} created, {len(results['failed'])} failed")
        print(f"Created: {results['created']}")
        print(f"Failed: {results['failed']}")
        return results
    def get_best_match_for_requirement(self, requirement):
        """
        Get the single best matching provider for a requirement
        """
        providers = self.get_available_providers(requirement)
        
        if not providers.exists():
            return None
        
        best_provider = None
        best_score = -1
        best_rate = 0
        
        for provider in providers:
            score = self.get_provider_score(provider, requirement)
            try:
                provider_service = ProviderService.objects.get(
                    provider=provider,
                    service=requirement.service,
                    is_active=True
                )
                hourly_rate = float(provider_service.hourly_rate)
            except ProviderService.DoesNotExist:
                continue
            
            if score > best_score:
                best_score = score
                best_provider = provider
                best_rate = hourly_rate
        
        if best_provider:
            return {
                'provider': UserSerializer(best_provider).data,
                'provider_id': best_provider.id,
                'score': best_score,
                'hourly_rate': best_rate,
                'total_cost': best_rate * requirement.hours_needed * requirement.quantity
            }
        
        return None