# app/admin.py

from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse
from django.utils import timezone
from .models import *

# ==================== CUSTOM ADMIN ACTIONS ====================

def mark_as_verified(modeladmin, request, queryset):
    queryset.update(verified=True, verified_at=timezone.now())
mark_as_verified.short_description = "Mark selected as verified"

def mark_as_active(modeladmin, request, queryset):
    queryset.update(is_active=True)
mark_as_active.short_description = "Mark as active"

def mark_as_inactive(modeladmin, request, queryset):
    queryset.update(is_active=False)
mark_as_inactive.short_description = "Mark as inactive"


# ==================== USER ADMIN ====================

class ProviderProfileInline(admin.StackedInline):
    model = ProviderProfile
    can_delete = False
    verbose_name_plural = "Provider Profile"
    fields = ['verified', 'verified_at', 'rating', 'total_events', 
              'total_reviews', 'is_available', 'available_from', 'available_to']
    readonly_fields = ['verified_at', 'rating', 'total_events', 'total_reviews']


class WalletInline(admin.StackedInline):
    model = Wallet
    can_delete = False
    verbose_name_plural = "Wallet"
    fields = ['balance', 'pending_balance', 'total_earned', 'total_withdrawn']
    readonly_fields = ['total_earned', 'total_withdrawn']


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ['id', 'email', 'first_name', 'last_name', 'role', 'is_active', 'created_at']
    list_filter = ['role', 'is_active', 'created_at']
    search_fields = ['email', 'first_name', 'last_name', 'phone']
    ordering = ['-created_at']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Personal Information', {
            'fields': ('email', 'first_name', 'last_name', 'role', 'phone', 'avatar', 'date_of_birth')
        }),
        ('Account Status', {
            'fields': ('is_active', 'is_staff', 'is_superuser', 'created_at', 'updated_at')
        }),
    )
    
    inlines = [ProviderProfileInline, WalletInline]
    
    actions = [mark_as_active, mark_as_inactive]
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('provider_profile', 'wallet')
    
    def view_provider_profile(self, obj):
        if hasattr(obj, 'provider_profile'):
            url = reverse('admin:app_providerprofile_change', args=[obj.provider_profile.id])
            return format_html('<a href="{}">View Profile</a>', url)
        return "-"
    view_provider_profile.short_description = "Provider Profile"


# ==================== PROVIDER PROFILE ADMIN ====================

@admin.register(ProviderProfile)
class ProviderProfileAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'rating', 'total_events', 'verified', 'is_available']
    list_filter = ['verified', 'is_available']
    search_fields = ['user__email', 'user__first_name', 'user__last_name']
    readonly_fields = ['verified_at', 'rating', 'total_events', 'total_reviews']
    
    fieldsets = (
        ('Provider Information', {
            'fields': ('user', 'verified', 'verified_at', 'is_available')
        }),
        ('Statistics', {
            'fields': ('rating', 'total_events', 'total_reviews')
        }),
        ('Availability', {
            'fields': ('available_from', 'available_to')
        }),
    )
    
    actions = [mark_as_verified]


# ==================== WALLET ADMIN ====================

@admin.register(Wallet)
class WalletAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'balance', 'pending_balance', 'total_earned', 'total_withdrawn']
    search_fields = ['user__email', 'user__first_name', 'user__last_name']
    readonly_fields = ['created_at', 'updated_at']
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('user')


# ==================== TRANSACTION ADMIN ====================

@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ['id', 'wallet', 'amount', 'type', 'status', 'description', 'created_at']
    list_filter = ['type', 'status', 'created_at']
    search_fields = ['description', 'reference_id', 'wallet__user__email']
    readonly_fields = ['created_at', 'updated_at']
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('wallet', 'wallet__user')


# ==================== SERVICE ADMIN ====================

@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'description', 'created_at']
    search_fields = ['name', 'description']


# ==================== PROVIDER SERVICE ADMIN ====================

@admin.register(ProviderService)
class ProviderServiceAdmin(admin.ModelAdmin):
    list_display = ['id', 'provider', 'service', 'hourly_rate', 'is_active']
    list_filter = ['is_active', 'service']
    search_fields = ['provider__email', 'provider__first_name', 'provider__last_name', 'service__name']
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('provider', 'service')


# ==================== PORTFOLIO ADMIN ====================

class PortfolioImageInline(admin.TabularInline):
    model = PortfolioImage
    extra = 1
    fields = ['image', 'order_index']
    readonly_fields = ['created_at']


@admin.register(PortfolioItem)
class PortfolioItemAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'provider', 'category', 'views', 'created_at']
    list_filter = ['category', 'created_at']
    search_fields = ['title', 'description', 'provider__email', 'provider__first_name']
    inlines = [PortfolioImageInline]
    readonly_fields = ['views', 'created_at', 'updated_at']


@admin.register(PortfolioImage)
class PortfolioImageAdmin(admin.ModelAdmin):
    list_display = ['id', 'portfolio_item', 'order_index', 'created_at']
    list_filter = ['created_at']


# ==================== EVENT ADMIN ====================

class RequirementInline(admin.TabularInline):
    model = Requirement
    extra = 1
    fields = ['service', 'hours_needed', 'quantity', 'assigned_provider', 'status']
    raw_id_fields = ['assigned_provider']


class EventProviderInline(admin.TabularInline):
    model = EventProvider
    extra = 0
    fields = ['provider', 'service', 'status', 'payment_amount', 'is_paid', 'client_rating', 'provider_rating']
    raw_id_fields = ['provider']
    readonly_fields = ['invited_at', 'responded_at', 'paid_at']


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'client', 'start_date', 'status', 'total_cost', 'current_attendees']
    list_filter = ['status', 'category', 'start_date', 'created_at']
    search_fields = ['title', 'description', 'location', 'client__email', 'client__first_name']
    readonly_fields = ['created_at', 'updated_at', 'current_attendees', 'total_cost', 'platform_fee']
    raw_id_fields = ['client']
    inlines = [RequirementInline, EventProviderInline]
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('client', 'title', 'description', 'category', 'cover_image')
        }),
        ('Schedule & Location', {
            'fields': ('location', 'start_date', 'end_date')
        }),
        ('Capacity', {
            'fields': ('max_attendees', 'current_attendees')
        }),
        ('Financial', {
            'fields': ('budget', 'total_cost', 'platform_fee')
        }),
        ('Status', {
            'fields': ('status', 'metadata')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('client')


# ==================== REQUIREMENT ADMIN ====================

@admin.register(Requirement)
class RequirementAdmin(admin.ModelAdmin):
    list_display = ['id', 'event', 'service', 'hours_needed', 'quantity', 'status', 'assigned_provider']
    list_filter = ['status', 'service']
    search_fields = ['event__title', 'service__name']
    raw_id_fields = ['event', 'assigned_provider']
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('event', 'service', 'assigned_provider')


# ==================== EVENT PROVIDER ADMIN ====================

@admin.register(EventProvider)
class EventProviderAdmin(admin.ModelAdmin):
    list_display = ['id', 'event', 'provider', 'service', 'status', 'payment_amount', 'is_paid']
    list_filter = ['status', 'is_paid', 'service']
    search_fields = ['event__title', 'provider__email', 'provider__first_name']
    raw_id_fields = ['event', 'provider']
    readonly_fields = ['invited_at', 'responded_at', 'paid_at']


# ==================== EVENT REQUEST ADMIN ====================

@admin.register(EventRequest)
class EventRequestAdmin(admin.ModelAdmin):
    list_display = ['id', 'event', 'submitted_at', 'reviewed_at', 'reviewed_by']
    list_filter = ['submitted_at', 'reviewed_at']
    search_fields = ['event__title', 'client_notes']
    raw_id_fields = ['event', 'reviewed_by']
    readonly_fields = ['submitted_at']


# ==================== FORM ADMIN ====================

class FormFieldInline(admin.TabularInline):
    model = FormField
    extra = 1
    fields = ['label', 'field_type', 'options', 'is_required', 'order_index']


class FormResponseDataInline(admin.TabularInline):
    model = FormResponseData
    extra = 0
    fields = ['field', 'value']
    readonly_fields = ['field']


@admin.register(Form)
class FormAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'event', 'is_active', 'responses_count', 'created_at']
    list_filter = ['is_active', 'created_at']
    search_fields = ['title', 'description', 'event__title']
    inlines = [FormFieldInline]
    readonly_fields = ['created_at', 'updated_at']
    
    def responses_count(self, obj):
        return obj.responses.count()
    responses_count.short_description = "Responses"
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('event')


@admin.register(FormField)
class FormFieldAdmin(admin.ModelAdmin):
    list_display = ['id', 'form', 'label', 'field_type', 'is_required', 'order_index']
    list_filter = ['field_type', 'is_required']
    search_fields = ['label', 'form__title']


@admin.register(FormResponse)
class FormResponseAdmin(admin.ModelAdmin):
    list_display = ['id', 'form', 'respondent_name', 'respondent_email', 'submitted_at']
    list_filter = ['submitted_at']
    search_fields = ['respondent_name', 'respondent_email', 'form__title']
    readonly_fields = ['submitted_at']
    inlines = [FormResponseDataInline]


@admin.register(FormResponseData)
class FormResponseDataAdmin(admin.ModelAdmin):
    list_display = ['id', 'response', 'field', 'value']
    search_fields = ['value', 'response__respondent_name']
    readonly_fields = ['response', 'field']


@admin.register(FormRegistrationLink)
class FormRegistrationLinkAdmin(admin.ModelAdmin):
    list_display = ['id', 'form', 'link_token', 'is_active', 'expires_at', 'used_count', 'max_uses', 'created_at']
    list_filter = ['is_active', 'created_at']
    search_fields = ['link_token', 'form__title']
    readonly_fields = ['link_token', 'used_count', 'created_at']


# ==================== ATTENDANCE ADMIN ====================

@admin.register(AttendanceRecord)
class AttendanceRecordAdmin(admin.ModelAdmin):
    list_display = ['id', 'event', 'attendee_name', 'attendee_email', 'check_in_time', 'check_in_by']
    list_filter = ['check_in_time']
    search_fields = ['attendee_name', 'attendee_email', 'event__title']
    raw_id_fields = ['event', 'form_response', 'check_in_by']


# ==================== PAYMENT PROOF ADMIN ====================
# app/admin.py - استبدل قسم PaymentProofAdmin بالكامل

@admin.register(PaymentProof)
class PaymentProofAdmin(admin.ModelAdmin):
    list_display = ['id', 'event', 'client', 'amount', 'status', 'uploaded_at', 'file_link']
    list_filter = ['status', 'uploaded_at']
    search_fields = ['event__title', 'client__email', 'client__first_name']
    readonly_fields = ['uploaded_at', 'processed_at']
    raw_id_fields = ['event', 'client']
    actions = ['approve_payments', 'reject_payments']
    
    def file_link(self, obj):
        if obj.file:
            return format_html('<a href="{}" target="_blank">📄 View File</a>', obj.file.url)
        return "-"
    file_link.short_description = "File"
    
    def approve_payments(self, request, queryset):
        """Approve selected payment proofs and add funds to user wallet"""
        approved_count = 0
        errors = []
        
        for proof in queryset.filter(status='pending'):
            try:
                print(f"Processing payment proof #{proof.id} for amount {proof.amount}")
                
                # 1. تحديث حالة إثبات الدفع
                proof.status = 'approved'
                proof.processed_at = timezone.now()
                proof.save()
                
                # 2. الحصول على محفظة المستخدم
                client_wallet = proof.client.wallet
                old_balance = client_wallet.balance
                
                # 3. إضافة الرصيد إلى محفظة المستخدم
                client_wallet.balance += proof.amount
                client_wallet.save()
                
                print(f"Added {proof.amount} to wallet {client_wallet.id}. Old: {old_balance}, New: {client_wallet.balance}")
                
                # 4. البحث عن المعاملة المعلقة وتحديثها
                pending_transaction = Transaction.objects.filter(
                    reference_type='payment_proof',
                    reference_id=str(proof.id),
                    type='deposit',
                    status='pending'
                ).first()
                
                if pending_transaction:
                    pending_transaction.status = 'completed'
                    pending_transaction.description = f'Deposit of {proof.amount} Coins - Payment verified by admin'
                    pending_transaction.save()
                    print(f"Updated transaction #{pending_transaction.id} to completed")
                else:
                    # إذا لم يتم العثور على المعاملة، نقوم بإنشائها
                    new_transaction = Transaction.objects.create(
                        wallet=client_wallet,
                        amount=proof.amount,
                        type='deposit',
                        status='completed',
                        description=f'Deposit of {proof.amount} Coins - Payment verified (manual)',
                        reference_type='payment_proof',
                        reference_id=str(proof.id)
                    )
                    print(f"Created new transaction #{new_transaction.id}")
                
                # 5. إنشاء إشعار للمستخدم
                Notification.objects.create(
                    user=proof.client,
                    type='payment',
                    title='✅ Payment Approved!',
                    content=f'Your deposit of {proof.amount} Coins has been approved and added to your wallet.',
                    metadata={
                        'amount': float(proof.amount), 
                        'proof_id': proof.id,
                        'new_balance': float(client_wallet.balance)
                    }
                )
                
                approved_count += 1
                self.message_user(request, f"✅ Approved payment #{proof.id}: {proof.amount} Coins added to {proof.client.email}", level='SUCCESS')
                
            except Exception as e:
                error_msg = f"Error approving payment proof #{proof.id}: {str(e)}"
                print(error_msg)
                errors.append(error_msg)
                self.message_user(request, error_msg, level='ERROR')
        
        # رسالة نهائية
        if approved_count > 0:
            self.message_user(request, f"🎉 Successfully approved {approved_count} payment(s). Funds have been added to wallets.", level='SUCCESS')
        if errors:
            self.message_user(request, f"⚠️ Errors occurred: {', '.join(errors)}", level='WARNING')
    
    approve_payments.short_description = "✅ Approve selected payments (add funds to wallet)"
    
    def reject_payments(self, request, queryset):
        """Reject selected payment proofs"""
        rejected_count = 0
        errors = []
        
        for proof in queryset.filter(status='pending'):
            try:
                print(f"Rejecting payment proof #{proof.id}")
                
                # 1. تحديث حالة إثبات الدفع
                proof.status = 'rejected'
                proof.processed_at = timezone.now()
                proof.admin_notes = request.POST.get('admin_notes', 'Rejected by admin')
                proof.save()
                
                # 2. تحديث المعاملة المعلقة إلى failed
                Transaction.objects.filter(
                    reference_type='payment_proof',
                    reference_id=str(proof.id),
                    type='deposit',
                    status='pending'
                ).update(status='failed')
                
                # 3. إنشاء إشعار للمستخدم بالرفض
                Notification.objects.create(
                    user=proof.client,
                    type='payment',
                    title='❌ Payment Rejected',
                    content=f'Your deposit of {proof.amount} Coins was rejected. Reason: {proof.admin_notes}',
                    metadata={'amount': float(proof.amount), 'proof_id': proof.id}
                )
                
                rejected_count += 1
                self.message_user(request, f"Rejected payment #{proof.id}", level='INFO')
                
            except Exception as e:
                error_msg = f"Error rejecting payment proof #{proof.id}: {str(e)}"
                print(error_msg)
                errors.append(error_msg)
                self.message_user(request, error_msg, level='ERROR')
        
        if rejected_count > 0:
            self.message_user(request, f"Successfully rejected {rejected_count} payment(s).", level='SUCCESS')
    
    reject_payments.short_description = "❌ Reject selected payments"
# ==================== CERTIFICATE ADMIN ====================

@admin.register(CertificateTemplate)
class CertificateTemplateAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'created_at', 'updated_at']
    search_fields = ['name']


@admin.register(GeneratedCertificate)
class GeneratedCertificateAdmin(admin.ModelAdmin):
    list_display = ['id', 'event', 'template', 'created_at', 'pdf_link']
    list_filter = ['created_at']
    search_fields = ['event__title', 'response__respondent_name']
    raw_id_fields = ['event', 'response', 'template']
    readonly_fields = ['created_at']
    
    def pdf_link(self, obj):
        if obj.pdf_file:
            return format_html('<a href="{}" target="_blank">Download PDF</a>', obj.pdf_file.url)
        return "-"
    pdf_link.short_description = "PDF"


# ==================== CHAT ADMIN ====================

class ConversationParticipantInline(admin.TabularInline):
    model = ConversationParticipant
    extra = 0
    fields = ['user', 'joined_at', 'left_at', 'last_read_at']
    readonly_fields = ['joined_at']


class MessageInline(admin.TabularInline):
    model = Message
    extra = 0
    fields = ['sender', 'content', 'sent_at', 'is_read']
    readonly_fields = ['sent_at']
    raw_id_fields = ['sender']


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ['id', 'type', 'event', 'created_at', 'updated_at']
    list_filter = ['type', 'created_at']
    search_fields = ['event__title']
    inlines = [ConversationParticipantInline, MessageInline]


@admin.register(ConversationParticipant)
class ConversationParticipantAdmin(admin.ModelAdmin):
    list_display = ['id', 'conversation', 'user', 'joined_at', 'left_at']
    list_filter = ['joined_at']
    search_fields = ['user__email', 'user__first_name']


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ['id', 'conversation', 'sender', 'content_preview', 'sent_at', 'is_read']
    list_filter = ['is_read', 'sent_at']
    search_fields = ['content', 'sender__email', 'sender__first_name']
    raw_id_fields = ['conversation', 'sender']
    readonly_fields = ['sent_at']
    
    def content_preview(self, obj):
        return obj.content[:50] + "..." if len(obj.content) > 50 else obj.content
    content_preview.short_description = "Message"


# ==================== REVIEW ADMIN ====================

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['id', 'event', 'reviewer', 'reviewee', 'rating', 'created_at', 'is_helpful']
    list_filter = ['rating', 'created_at']
    search_fields = ['comment', 'reviewer__email', 'reviewee__email']
    raw_id_fields = ['event', 'reviewer', 'reviewee']


# ==================== REPORT ADMIN ====================

@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ['id', 'reporter', 'reported_user', 'event', 'reason', 'status', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['reason', 'description', 'reporter__email', 'reported_user__email']
    raw_id_fields = ['reporter', 'reported_user', 'event', 'resolved_by']
    readonly_fields = ['created_at', 'updated_at', 'resolved_at']
    
    actions = ['mark_in_progress', 'mark_resolved', 'mark_rejected']
    
    def mark_in_progress(self, request, queryset):
        queryset.update(status='in_progress')
        self.message_user(request, f"{queryset.count()} reports marked as in progress")
    mark_in_progress.short_description = "Mark as In Progress"
    
    def mark_resolved(self, request, queryset):
        queryset.update(status='resolved', resolved_at=timezone.now(), resolved_by=request.user)
        self.message_user(request, f"{queryset.count()} reports marked as resolved")
    mark_resolved.short_description = "Mark as Resolved"
    
    def mark_rejected(self, request, queryset):
        queryset.update(status='rejected', resolved_at=timezone.now(), resolved_by=request.user)
        self.message_user(request, f"{queryset.count()} reports marked as rejected")
    mark_rejected.short_description = "Mark as Rejected"


# ==================== NOTIFICATION ADMIN ====================

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'type', 'title', 'is_read', 'created_at']
    list_filter = ['type', 'is_read', 'created_at']
    search_fields = ['title', 'content', 'user__email', 'user__first_name']
    raw_id_fields = ['user']
    readonly_fields = ['created_at', 'read_at']
    
    actions = ['mark_as_read']
    
    def mark_as_read(self, request, queryset):
        queryset.update(is_read=True, read_at=timezone.now())
        self.message_user(request, f"{queryset.count()} notifications marked as read")
    mark_as_read.short_description = "Mark as read"