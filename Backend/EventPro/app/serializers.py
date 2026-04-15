# app/serializers.py

from rest_framework import serializers
from .models import *
import traceback

# ==================== REGISTER SERIALIZER (FIXED) ====================
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True)
    password2 = serializers.CharField(write_only=True, required=True)
    profession = serializers.CharField(write_only=True, required=False, allow_blank=True)
    
    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'password', 'password2', 'role', 
                  'phone', 'date_of_birth', 'profession']
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Password fields didn't match."})
        return attrs
    
    def create(self, validated_data):
        profession = validated_data.pop('profession', '')
        validated_data.pop('password2')
        
        print(f"=== REGISTER DEBUG ===")
        print(f"Profession received: '{profession}'")
        print(f"Role: {validated_data.get('role')}")
        
        # إنشاء المستخدم
        user = User.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            password=validated_data['password'],
            role=validated_data.get('role', 'client'),
            phone=validated_data.get('phone', ''),
            date_of_birth=validated_data.get('date_of_birth', None)
        )
        
        print(f"User created: {user.email}, role: {user.role}")
        
        # إنشاء المحفظة
        Wallet.objects.create(user=user)
        
        # إذا كان المستخدم من نوع provider
        if user.role == 'provider':
            ProviderProfile.objects.create(user=user)
            
            # ========== ربط المستخدم بالخدمة المختارة ==========
            if profession and profession.strip():
                try:
                    profession_clean = profession.strip()
                    service = None
                    
                    print(f"DEBUG: Looking for service: '{profession_clean}'")
                    print(f"DEBUG: Available services: {list(Service.objects.values_list('name', flat=True))}")
                    
                    # 1. مطابقة تامة (case-insensitive)
                    service = Service.objects.filter(name__iexact=profession_clean).first()
                    
                    # 2. إذا لم يجد، استخدم contain
                    if not service:
                        service = Service.objects.filter(name__icontains=profession_clean).first()
                    
                    # 3. تعيين يدوي للحالات الشائعة
                    if not service:
                        service_mapping = {
                            'photographer': 'Photographer',
                            'photography': 'Photographer',
                            'videographer': 'Videographer',
                            'video': 'Videographer',
                            'host': 'Host',
                            'mc': 'Host',
                            'caterer': 'Caterer',
                            'catering': 'Caterer',
                            'decorator': 'Decorator',
                            'decoration': 'Decorator',
                            'makeup': 'Makeup Artist',
                            'make up': 'Makeup Artist',
                            'makeup artist': 'Makeup Artist',
                            'sound': 'Sound Engineer',
                            'audio': 'Sound Engineer',
                            'sound engineer': 'Sound Engineer',
                        }
                        
                        profession_lower = profession_clean.lower()
                        for key, value in service_mapping.items():
                            if key in profession_lower or profession_lower in key:
                                service = Service.objects.filter(name__iexact=value).first()
                                if service:
                                    print(f"✓ Mapped '{profession_clean}' to '{value}'")
                                    break
                    
                    if service:
                        # إنشاء الربط بين المستخدم والخدمة
                        provider_service, created = ProviderService.objects.get_or_create(
                            provider=user,
                            service=service,
                            defaults={
                                'hourly_rate': 50,
                                'is_active': True
                            }
                        )
                        if created:
                            print(f"✓ SUCCESS: Linked {user.email} to service: {service.name}")
                            print(f"✓ ProviderService created: ID={provider_service.id}")
                        else:
                            print(f"⚠️ ProviderService already exists for {user.email} and {service.name}")
                    else:
                        print(f"✗ ERROR: Could not find service matching '{profession_clean}'")
                        print(f"  Available services: {list(Service.objects.values_list('name', flat=True))}")
                        
                        # رابط بأول خدمة متاحة كحل أخير
                        first_service = Service.objects.first()
                        if first_service:
                            ProviderService.objects.get_or_create(
                                provider=user,
                                service=first_service,
                                defaults={'hourly_rate': 50, 'is_active': True}
                            )
                            print(f"⚠️ Assigned default service: {first_service.name}")
                        
                except Exception as e:
                    print(f"✗ ERROR creating provider service: {e}")
                    traceback.print_exc()
            else:
                print(f"⚠️ No profession provided for provider {user.email}")
                # رابط بأول خدمة متاحة كحل أخير
                first_service = Service.objects.first()
                if first_service:
                    ProviderService.objects.get_or_create(
                        provider=user,
                        service=first_service,
                        defaults={'hourly_rate': 50, 'is_active': True}
                    )
                    print(f"⚠️ Assigned default service (no profession): {first_service.name}")
        
        return user


# ==================== USER SERIALIZERS ====================
class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    total_events = serializers.SerializerMethodField()
    specialty = serializers.SerializerMethodField()
    hourlyRate = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'full_name', 'role', 
                  'phone', 'avatar', 'date_of_birth', 'is_active', 'created_at', 'updated_at',
                  'rating', 'total_events', 'specialty', 'hourlyRate']
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}".strip()
    
    def get_rating(self, obj):
        if hasattr(obj, 'provider_profile'):
            return obj.provider_profile.rating
        return 0
    
    def get_total_events(self, obj):
        if hasattr(obj, 'provider_profile'):
            return obj.provider_profile.total_events
        return 0
    
    def get_specialty(self, obj):
        """إرجاع التخصص الرئيسي للمزود"""
        if obj.role == 'provider':
            first_service = obj.provider_services.filter(is_active=True).first()
            if first_service:
                return first_service.service.name
        return None
    
    def get_hourlyRate(self, obj):
        """إرجاع سعر الساعة"""
        if obj.role == 'provider':
            first_service = obj.provider_services.filter(is_active=True).first()
            if first_service:
                return float(first_service.hourly_rate)
        return 0






class ProviderProfileSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_name = serializers.SerializerMethodField()
    
    class Meta:
        model = ProviderProfile
        fields = ['id', 'user', 'user_email', 'user_name', 'verified', 'verified_at',
                  'rating', 'total_events', 'total_reviews', 'is_available',
                  'available_from', 'available_to']
        read_only_fields = ['verified', 'verified_at', 'rating', 'total_events', 'total_reviews']
    
    def get_user_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()


# ==================== WALLET & TRANSACTION SERIALIZERS ====================
class WalletSerializer(serializers.ModelSerializer):
    class Meta:
        model = Wallet
        fields = ['id', 'user', 'balance', 'pending_balance', 'total_earned', 
                  'total_withdrawn', 'created_at', 'updated_at']
        read_only_fields = ['id', 'user', 'balance', 'pending_balance', 'total_earned', 
                           'total_withdrawn', 'created_at', 'updated_at']


class TransactionSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = Transaction
        fields = ['id', 'wallet', 'amount', 'type', 'type_display', 'status', 'status_display',
                  'description', 'reference_id', 'reference_type', 'metadata', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


# ==================== SERVICE SERIALIZERS ====================
class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ['id', 'name', 'description', 'icon', 'created_at']
        read_only_fields = ['id', 'created_at']


class ProviderServiceSerializer(serializers.ModelSerializer):
    provider_name = serializers.SerializerMethodField()
    provider_avatar = serializers.SerializerMethodField()
    service_name = serializers.CharField(source='service.name', read_only=True)
    
    class Meta:
        model = ProviderService
        fields = ['id', 'provider', 'provider_name', 'provider_avatar', 'service', 'service_name',
                  'hourly_rate', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_provider_name(self, obj):
        return f"{obj.provider.first_name} {obj.provider.last_name}".strip()
    
    def get_provider_avatar(self, obj):
        if obj.provider.avatar:
            return obj.provider.avatar.url
        return None


# ==================== PORTFOLIO SERIALIZERS ====================
class PortfolioImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    
    class Meta:
        model = PortfolioImage
        fields = ['id', 'image', 'image_url', 'order_index', 'created_at']
        read_only_fields = ['id', 'created_at']
    
    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None

# app/serializers.py - تعديل PortfolioItemSerializer

class PortfolioItemSerializer(serializers.ModelSerializer):
    images = PortfolioImageSerializer(many=True, read_only=True)
    uploaded_images = serializers.ListField(
    child=serializers.ImageField(max_length=1000000, allow_empty_file=False, use_url=False),
    write_only=True,
    required=False
)
    provider_name = serializers.SerializerMethodField()
    provider_avatar = serializers.SerializerMethodField()
    cover_image_url = serializers.SerializerMethodField()
    
    class Meta:
        model = PortfolioItem
        fields = ['id', 'provider', 'provider_name', 'provider_avatar', 'title', 'description',
                  'category', 'views', 'images', 'uploaded_images', 'cover_image_url', 'created_at', 'updated_at']
        read_only_fields = ['id', 'provider', 'views', 'created_at', 'updated_at']
    
    def get_provider_name(self, obj):
        return f"{obj.provider.first_name} {obj.provider.last_name}".strip()
    
    def get_provider_avatar(self, obj):
        if obj.provider.avatar:
            return obj.provider.avatar.url
        return None
    
    def get_cover_image_url(self, obj):
        first_image = obj.images.first()
        if first_image and first_image.image:
            return first_image.image.url
        return None
    
    def create(self, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        portfolio_item = PortfolioItem.objects.create(**validated_data)
        
        for idx, image in enumerate(uploaded_images):
            PortfolioImage.objects.create(
                portfolio_item=portfolio_item,
                image=image,
                order_index=idx
            )
        
        return portfolio_item
    
    def update(self, instance, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        
        # Update basic fields
        instance.title = validated_data.get('title', instance.title)
        instance.description = validated_data.get('description', instance.description)
        instance.category = validated_data.get('category', instance.category)
        instance.save()
        
        # Add new images if provided
        if uploaded_images:
            current_count = instance.images.count()
            for idx, image in enumerate(uploaded_images):
                PortfolioImage.objects.create(
                    portfolio_item=instance,
                    image=image,
                    order_index=current_count + idx
                )
        
        return instance
# ==================== EVENT SERIALIZERS ====================
class RequirementSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source='service.name', read_only=True)
    assigned_provider_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = Requirement
        fields = ['id', 'event', 'service', 'service_name', 'hours_needed', 'quantity',
                  'assigned_provider', 'assigned_provider_name', 'status', 'status_display',
                  'notes', 'created_at']
        read_only_fields = ['id', 'created_at']
    
    def get_assigned_provider_name(self, obj):
        if obj.assigned_provider:
            return f"{obj.assigned_provider.first_name} {obj.assigned_provider.last_name}".strip()
        return None


class EventProviderSerializer(serializers.ModelSerializer):
    provider_name = serializers.SerializerMethodField()
    provider_avatar = serializers.SerializerMethodField()
    service_name = serializers.CharField(source='service.name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = EventProvider
        fields = ['id', 'event', 'provider', 'provider_name', 'provider_avatar', 'service',
                  'service_name', 'status', 'status_display', 'payment_amount', 'is_paid',
                  'paid_at', 'client_rating', 'provider_rating', 'feedback', 'invited_at',
                  'responded_at']
        read_only_fields = ['id', 'invited_at', 'responded_at', 'paid_at']
    
    def get_provider_name(self, obj):
        return f"{obj.provider.first_name} {obj.provider.last_name}".strip()
    
    def get_provider_avatar(self, obj):
        if obj.provider.avatar:
            return obj.provider.avatar.url
        return None


class EventSerializer(serializers.ModelSerializer):
    client_name = serializers.SerializerMethodField()
    client_avatar = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    requirements = RequirementSerializer(many=True, read_only=True)
    event_providers = EventProviderSerializer(many=True, read_only=True)
    
    class Meta:
        model = Event
        fields = ['id', 'client', 'client_name', 'client_avatar', 'title', 'description',
                  'category', 'location', 'start_date', 'end_date', 'budget', 'status',
                  'status_display', 'max_attendees', 'current_attendees', 'cover_image',
                  'total_cost', 'platform_fee', 'metadata', 'requirements', 'event_providers',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'client', 'current_attendees', 'total_cost', 'platform_fee', 
                           'created_at', 'updated_at']
    
    def get_client_name(self, obj):
        return f"{obj.client.first_name} {obj.client.last_name}".strip()
    
    def get_client_avatar(self, obj):
        if obj.client.avatar:
            return obj.client.avatar.url
        return None


class EventRequestSerializer(serializers.ModelSerializer):
    client_name = serializers.SerializerMethodField()
    event_title = serializers.CharField(source='event.title', read_only=True)
    reviewed_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = EventRequest
        fields = ['id', 'event', 'event_title', 'client_notes', 'submitted_at',
                  'reviewed_at', 'reviewed_by', 'reviewed_by_name']
        read_only_fields = ['id', 'submitted_at', 'reviewed_at', 'reviewed_by']
    
    def get_client_name(self, obj):
        return f"{obj.event.client.first_name} {obj.event.client.last_name}".strip()
    
    def get_reviewed_by_name(self, obj):
        if obj.reviewed_by:
            return f"{obj.reviewed_by.first_name} {obj.reviewed_by.last_name}".strip()
        return None


# ==================== FORM SERIALIZERS ====================
class FormFieldSerializer(serializers.ModelSerializer):
    field_type_display = serializers.CharField(source='get_field_type_display', read_only=True)
    
    class Meta:
        model = FormField
        fields = ['id', 'form', 'label', 'field_type', 'field_type_display', 'options',
                  'is_required', 'order_index', 'created_at']
        read_only_fields = ['id', 'created_at']


class FormSerializer(serializers.ModelSerializer):
    fields = FormFieldSerializer(many=True, read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True)
    responses_count = serializers.SerializerMethodField()
    event = serializers.PrimaryKeyRelatedField(
        queryset=Event.objects.all(),
        required=False
    )
    
    class Meta:
        model = Form
        fields = ['id', 'event', 'event_title', 'title', 'description', 'max_responses',
                  'is_active', 'fields', 'responses_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at', 'responses_count', 'event_title']
    
    def get_responses_count(self, obj):
        return obj.responses.count()
    
    def create(self, validated_data):
        form = Form.objects.create(**validated_data)
        fields_data = self.context['request'].data.get('fields', [])
        for field_data in fields_data:
            FormField.objects.create(
                form=form,
                label=field_data.get('label', ''),
                field_type=field_data.get('field_type', 'text'),
                options=field_data.get('options', []),
                is_required=field_data.get('is_required', False),
                order_index=field_data.get('order_index', 0)
            )
        return form
    
    def update(self, instance, validated_data):
        validated_data.pop('event', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        fields_data = self.context['request'].data.get('fields', [])
        instance.fields.all().delete()
        for field_data in fields_data:
            FormField.objects.create(
                form=instance,
                label=field_data.get('label', ''),
                field_type=field_data.get('field_type', 'text'),
                options=field_data.get('options', []),
                is_required=field_data.get('is_required', False),
                order_index=field_data.get('order_index', 0)
            )
        return instance


class FormResponseDataSerializer(serializers.ModelSerializer):
    field_label = serializers.CharField(source='field.label', read_only=True)
    field_type = serializers.CharField(source='field.field_type', read_only=True)
    
    class Meta:
        model = FormResponseData
        fields = ['id', 'field', 'field_label', 'field_type', 'value']


class FormResponseSerializer(serializers.ModelSerializer):
    data = FormResponseDataSerializer(many=True, read_only=True)
    form_title = serializers.CharField(source='form.title', read_only=True)
    
    class Meta:
        model = FormResponse
        fields = ['id', 'form', 'form_title', 'respondent_name', 'respondent_email',
                  'data', 'submitted_at']
        read_only_fields = ['id', 'submitted_at']


# ==================== FORM REGISTRATION LINK SERIALIZER ====================
import secrets
import string

class FormRegistrationLinkSerializer(serializers.ModelSerializer):
    form_title = serializers.CharField(source='form.title', read_only=True)
    registration_url = serializers.SerializerMethodField()
    is_valid = serializers.SerializerMethodField()
    
    class Meta:
        model = FormRegistrationLink
        fields = ['id', 'form', 'form_title', 'link_token', 'registration_url', 
                  'is_active', 'expires_at', 'max_uses', 'used_count', 
                  'is_valid', 'created_at']
        read_only_fields = ['id', 'link_token', 'used_count', 'created_at']
    
    def get_registration_url(self, obj):
        base_url = self.context.get('base_url', 'http://localhost:8000')
        return f"{base_url}/register-form/{obj.link_token}"
    
    def get_is_valid(self, obj):
        return obj.is_valid()


class FormRegistrationSubmitSerializer(serializers.Serializer):
    link_token = serializers.CharField(required=True)
    respondent_name = serializers.CharField(required=True)
    respondent_email = serializers.EmailField(required=True)
    data = serializers.DictField(required=True)


# ==================== ATTENDANCE SERIALIZERS ====================
class AttendanceRecordSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source='event.title', read_only=True)
    check_in_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = AttendanceRecord
        fields = ['id', 'event', 'event_title', 'form_response', 'attendee_name',
                  'attendee_email', 'check_in_time', 'check_in_by', 'check_in_by_name',
                  'qr_code_data']
        read_only_fields = ['id', 'check_in_time']
    
    def get_check_in_by_name(self, obj):
        if obj.check_in_by:
            return f"{obj.check_in_by.first_name} {obj.check_in_by.last_name}".strip()
        return None


# ==================== PAYMENT SERIALIZERS ====================
class PaymentProofSerializer(serializers.ModelSerializer):
    client_name = serializers.SerializerMethodField()
    event_title = serializers.CharField(source='event.title', read_only=True, default=None)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    file_url = serializers.SerializerMethodField()
    
    class Meta:
        model = PaymentProof
        fields = ['id', 'event', 'event_title', 'client', 'client_name', 'amount',
                  'file', 'file_url', 'status', 'status_display', 'admin_notes',
                  'uploaded_at', 'processed_at']
        read_only_fields = ['id', 'client', 'uploaded_at', 'processed_at']
    
    def get_client_name(self, obj):
        return f"{obj.client.first_name} {obj.client.last_name}".strip()
    
    def get_file_url(self, obj):
        if obj.file:
            return obj.file.url
        return None


# ==================== CERTIFICATE SERIALIZERS ====================
class CertificateTemplateSerializer(serializers.ModelSerializer):
    thumbnail_url = serializers.SerializerMethodField()
    
    class Meta:
        model = CertificateTemplate
        fields = ['id', 'name', 'html_template', 'thumbnail', 'thumbnail_url', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_thumbnail_url(self, obj):
        if obj.thumbnail:
            return obj.thumbnail.url
        return None


class GeneratedCertificateSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source='event.title', read_only=True)
    template_name = serializers.CharField(source='template.name', read_only=True)
    recipient_name = serializers.SerializerMethodField()
    recipient_email = serializers.SerializerMethodField()
    pdf_url = serializers.SerializerMethodField()
    
    class Meta:
        model = GeneratedCertificate
        fields = ['id', 'event', 'event_title', 'response', 'recipient_name', 'recipient_email',
                  'template', 'template_name', 'certificate_data', 'pdf_file', 'pdf_url', 'created_at']
        read_only_fields = ['id', 'created_at']
    
    def get_recipient_name(self, obj):
        if obj.response:
            return obj.response.respondent_name
        return obj.recipient_name or None
    
    def get_recipient_email(self, obj):
        if obj.response:
            return obj.response.respondent_email
        return obj.recipient_email or None
    
    def get_pdf_url(self, obj):
        if obj.pdf_file:
            return obj.pdf_file.url
        return None


# ==================== CHAT SERIALIZERS ====================
class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    sender_avatar = serializers.SerializerMethodField()
    
    class Meta:
        model = Message
        fields = ['id', 'conversation', 'sender', 'sender_name', 'sender_avatar',
                  'content', 'file', 'sent_at', 'is_read', 'read_at']
        read_only_fields = ['id', 'sender', 'sent_at', 'read_at']
    
    def get_sender_name(self, obj):
        return f"{obj.sender.first_name} {obj.sender.last_name}".strip()
    
    def get_sender_avatar(self, obj):
        if obj.sender.avatar:
            return obj.sender.avatar.url
        return None


class ConversationParticipantSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    user_avatar = serializers.SerializerMethodField()
    
    class Meta:
        model = ConversationParticipant
        fields = ['id', 'conversation', 'user', 'user_name', 'user_avatar',
                  'joined_at', 'left_at', 'last_read_at']
        read_only_fields = ['id', 'joined_at']
    
    def get_user_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()
    
    def get_user_avatar(self, obj):
        if obj.user.avatar:
            return obj.user.avatar.url
        return None


class ConversationSerializer(serializers.ModelSerializer):
    participants = ConversationParticipantSerializer(many=True, read_only=True)
    messages = MessageSerializer(many=True, read_only=True)
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True, default=None)
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Conversation
        fields = ['id', 'type', 'type_display', 'event', 'event_title', 'participants',
                  'messages', 'last_message', 'unread_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_last_message(self, obj):
        last_msg = obj.messages.order_by('-sent_at').first()
        if last_msg:
            return MessageSerializer(last_msg).data
        return None
    
    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            participant = obj.participants.filter(user=request.user).first()
            if participant:
                return obj.messages.filter(
                    sent_at__gt=participant.last_read_at,
                    is_read=False
                ).exclude(sender=request.user).count()
        return 0


# ==================== REVIEW SERIALIZERS ====================
class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.SerializerMethodField()
    reviewer_avatar = serializers.SerializerMethodField()
    reviewee_name = serializers.SerializerMethodField()
    reviewee_avatar = serializers.SerializerMethodField()
    event_title = serializers.CharField(source='event.title', read_only=True)
    
    class Meta:
        model = Review
        fields = ['id', 'event', 'event_title', 'reviewer', 'reviewer_name', 'reviewer_avatar',
                  'reviewee', 'reviewee_name', 'reviewee_avatar', 'rating', 'comment',
                  'is_helpful', 'created_at']
        read_only_fields = ['id', 'created_at', 'is_helpful']
    
    def get_reviewer_name(self, obj):
        return f"{obj.reviewer.first_name} {obj.reviewer.last_name}".strip()
    
    def get_reviewer_avatar(self, obj):
        if obj.reviewer.avatar:
            return obj.reviewer.avatar.url
        return None
    
    def get_reviewee_name(self, obj):
        return f"{obj.reviewee.first_name} {obj.reviewee.last_name}".strip()
    
    def get_reviewee_avatar(self, obj):
        if obj.reviewee.avatar:
            return obj.reviewee.avatar.url
        return None


# ==================== REPORT SERIALIZERS ====================
class ReportSerializer(serializers.ModelSerializer):
    reporter_name = serializers.SerializerMethodField()
    reporter_avatar = serializers.SerializerMethodField()
    reported_user_name = serializers.SerializerMethodField()
    event_title = serializers.CharField(source='event.title', read_only=True, default=None)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    resolved_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Report
        fields = ['id', 'reporter', 'reporter_name', 'reporter_avatar', 'reported_user',
                  'reported_user_name', 'event', 'event_title', 'reason', 'description',
                  'status', 'status_display', 'admin_notes', 'created_at', 'updated_at',
                  'resolved_at', 'resolved_by', 'resolved_by_name']
        read_only_fields = ['id', 'reporter', 'created_at', 'updated_at', 'resolved_at']
    
    def get_reporter_name(self, obj):
        return f"{obj.reporter.first_name} {obj.reporter.last_name}".strip()
    
    def get_reporter_avatar(self, obj):
        if obj.reporter.avatar:
            return obj.reporter.avatar.url
        return None
    
    def get_reported_user_name(self, obj):
        if obj.reported_user:
            return f"{obj.reported_user.first_name} {obj.reported_user.last_name}".strip()
        return None
    
    def get_resolved_by_name(self, obj):
        if obj.resolved_by:
            return f"{obj.resolved_by.first_name} {obj.resolved_by.last_name}".strip()
        return None


# ==================== NOTIFICATION SERIALIZERS ====================
class NotificationSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    
    class Meta:
        model = Notification
        fields = ['id', 'user', 'type', 'type_display', 'title', 'content', 'link',
                  'is_read', 'metadata', 'created_at', 'read_at']
        read_only_fields = ['id', 'created_at',  'read_at']


class ProviderDetailSerializer(UserSerializer):
    provider_services = ProviderServiceSerializer(many=True, read_only=True)
    specialties = serializers.SerializerMethodField()
    specialty = serializers.SerializerMethodField()
    hourlyRate = serializers.SerializerMethodField()
    
    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + ['provider_services', 'specialties', 'specialty', 'hourlyRate']
    
    def get_specialties(self, obj):
        if obj.role == 'provider':
            return [ps.service.name for ps in obj.provider_services.filter(is_active=True)]
        return []
    
    def get_specialty(self, obj):
        """إرجاع أول خدمة كتخصص رئيسي"""
        if obj.role == 'provider':
            first_service = obj.provider_services.filter(is_active=True).first()
            if first_service:
                return first_service.service.name
        return None
    
    def get_hourlyRate(self, obj):
        """إرجاع سعر الساعة للخدمة الأولى"""
        if obj.role == 'provider':
            first_service = obj.provider_services.filter(is_active=True).first()
            if first_service:
                return float(first_service.hourly_rate)
        return 0