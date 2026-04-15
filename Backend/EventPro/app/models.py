from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, MaxValueValidator, FileExtensionValidator
from django.utils import timezone



from django.contrib.auth.models import AbstractUser, BaseUserManager

class UserManager(BaseUserManager):
    
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set')
        email = self.normalize_email(email)
        
        extra_fields.setdefault('username', email)
        
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        extra_fields.setdefault('username', email)
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')
        
        return self.create_user(email, password, **extra_fields)
    
    def get_by_natural_key(self, email):
        return self.get(email=email)
# ==================== USER MODELS ====================
class User(AbstractUser):
    ROLE_CHOICES = [
        ('client', 'Client'),           # ← كان organizer
        ('provider', 'Service Provider') # ← كان simpleuser
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name', 'role']
    
    objects = UserManager()  

    class Meta:
        db_table = 'users'
    
    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.role})"

class ProviderProfile(models.Model):  # ← كان SimpleUserProfile
    """
    معلومات إضافية لمقدمي الخدمات (Service Providers)
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='provider_profile')
    verified = models.BooleanField(default=False)
    verified_at = models.DateTimeField(null=True, blank=True)
    rating = models.FloatField(default=0.0, validators=[MinValueValidator(0), MaxValueValidator(5)])
    total_events = models.IntegerField(default=0)
    total_reviews = models.IntegerField(default=0)
    is_available = models.BooleanField(default=True)
    available_from = models.DateField(null=True, blank=True)
    available_to = models.DateField(null=True, blank=True)
    
    class Meta:
        db_table = 'provider_profiles'

# ==================== WALLET MODELS ====================
class Wallet(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='wallet')
    balance = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    pending_balance = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    total_earned = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    total_withdrawn = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class Transaction(models.Model):
    TRANSACTION_TYPES = [
        ('deposit', 'Deposit'),
        ('withdrawal', 'Withdrawal'),
        ('event_payment', 'Event Payment'),
        ('provider_payment', 'Provider Payment'),  # ← كان organiser_payment
        ('refund', 'Refund'),
        ('platform_fee', 'Platform Fee')
    ]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled')
    ]
    
    wallet = models.ForeignKey(Wallet, on_delete=models.CASCADE, related_name='transactions')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    description = models.CharField(max_length=255)
    reference_id = models.CharField(max_length=100, blank=True)
    reference_type = models.CharField(max_length=50, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'transactions'
        ordering = ['-created_at']

# ==================== SERVICE MODELS ====================
class Service(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=50, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'services'
    
    def __str__(self):
        return self.name

class ProviderService(models.Model):  # ← كان OrganiserService
    """
    ربط مقدمي الخدمات بالخدمات التي يقدمونها
    """
    provider = models.ForeignKey(  # ← كان organiser
        User, 
        on_delete=models.CASCADE, 
        limit_choices_to={'role': 'provider'},
        related_name='provider_services'
    )
    service = models.ForeignKey(Service, on_delete=models.CASCADE)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        db_table = 'provider_services'
        unique_together = ['provider', 'service']
    
    def __str__(self):
        return f"{self.provider.email} - {self.service.name}"

# ==================== PORTFOLIO MODELS ====================
class PortfolioItem(models.Model):
    provider = models.ForeignKey(  # ← كان organiser
        User, 
        on_delete=models.CASCADE, 
        related_name='portfolio_items',
        limit_choices_to={'role': 'provider'}
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=100)
    views = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'portfolio_items'
    
    def __str__(self):
        return self.title

class PortfolioImage(models.Model):
    portfolio_item = models.ForeignKey(PortfolioItem, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='portfolio/')
    order_index = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'portfolio_images'
        ordering = ['order_index']

# ==================== EVENT MODELS ====================
class Event(models.Model):
    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        IN_PROGRESS = 'in_progress', 'In Progress'
        COMPLETED = 'completed', 'Completed'
        CANCELLED = 'cancelled', 'Cancelled'
    
    client = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='client_events',
        limit_choices_to={'role': 'client'}
    )
    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=100)
    location = models.CharField(max_length=200)
    start_date = models.DateTimeField()
    end_date = models.DateTimeField()
    budget = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    max_attendees = models.IntegerField(null=True, blank=True)
    current_attendees = models.IntegerField(default=0)
    cover_image = models.ImageField(upload_to='event_covers/', null=True, blank=True)
    total_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    platform_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    organisers_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)  
    is_paid = models.BooleanField(default=False)  
    paid_at = models.DateTimeField(null=True, blank=True) 
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'events'
        ordering = ['-created_at']
    
    def __str__(self):
        return self.title
    
class Requirement(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='requirements')
    service = models.ForeignKey(Service, on_delete=models.CASCADE)
    hours_needed = models.IntegerField(validators=[MinValueValidator(1)])
    quantity = models.IntegerField(default=1, validators=[MinValueValidator(1)])
    assigned_provider = models.ForeignKey(  # ← كان assigned_organiser
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='assigned_requirements',
        limit_choices_to={'role': 'provider'}
    )
    status = models.CharField(
        max_length=20,
        choices=[('pending', 'Pending'), ('assigned', 'Assigned'), ('fulfilled', 'Fulfilled')],
        default='pending'
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'requirements'

class EventProvider(models.Model):  # ← كان EventOrganiser
    """
    ربط مقدمي الخدمات بالفعاليات
    """
    class Status(models.TextChoices):
        INVITED = 'invited', 'Invited'
        ACCEPTED = 'accepted', 'Accepted'
        DECLINED = 'declined', 'Declined'
        WORKED = 'worked', 'Worked'
        CANCELLED = 'cancelled', 'Cancelled'
    
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='event_providers')
    provider = models.ForeignKey(  # ← كان organiser
        User, 
        on_delete=models.CASCADE, 
        related_name='provider_events',
        limit_choices_to={'role': 'provider'}
    )
    service = models.ForeignKey(Service, on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.INVITED)
    payment_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_paid = models.BooleanField(default=False)
    paid_at = models.DateTimeField(null=True, blank=True)
    client_rating = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])  # ← كان organizer_rating
    provider_rating = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])  # ← كان organiser_rating
    feedback = models.TextField(blank=True)
    invited_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'event_providers'
        unique_together = ['event', 'provider', 'service']

class EventRequest(models.Model):
    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='request')
    client_notes = models.TextField(blank=True)  # ← كان organizer_notes
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_requests')
    
    class Meta:
        db_table = 'event_requests'

# ==================== FORM MODELS ====================
class Form(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='forms')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    max_responses = models.IntegerField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'forms'

class FormField(models.Model):
    class FieldType(models.TextChoices):
        TEXT = 'text', 'Short Text'
        TEXTAREA = 'textarea', 'Paragraph'
        EMAIL = 'email', 'Email'
        NUMBER = 'number', 'Number'
        TEL = 'tel', 'Phone'
        DATE = 'date', 'Date'
        SELECT = 'select', 'Dropdown'
        RADIO = 'radio', 'Radio'
        CHECKBOX = 'checkbox', 'Checkbox'
    
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name='fields')
    label = models.CharField(max_length=200)
    field_type = models.CharField(max_length=20, choices=FieldType.choices)
    options = models.JSONField(default=list, blank=True)
    is_required = models.BooleanField(default=False)
    order_index = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'form_fields'
        ordering = ['order_index']

class FormResponse(models.Model):
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name='responses')
    respondent_name = models.CharField(max_length=200)
    respondent_email = models.EmailField()
    submitted_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'form_responses'
        ordering = ['-submitted_at']

class FormResponseData(models.Model):
    response = models.ForeignKey(FormResponse, on_delete=models.CASCADE, related_name='data')
    field = models.ForeignKey(FormField, on_delete=models.CASCADE)
    value = models.TextField()
    
    class Meta:
        db_table = 'form_response_data'
        unique_together = ['response', 'field']

class FormRegistrationLink(models.Model):
    """
    نموذج لتخزين روابط التسجيل للفورمات
    """
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name='registration_links')
    link_token = models.CharField(max_length=100, unique=True, db_index=True)
    is_active = models.BooleanField(default=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    max_uses = models.IntegerField(default=0)  # 0 = غير محدود
    used_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_links')
    
    class Meta:
        db_table = 'form_registration_links'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Link for {self.form.title} - {self.link_token[:8]}..."
    
    def is_valid(self):
        """التحقق من صحة الرابط"""
        if not self.is_active:
            return False
        if self.expires_at and timezone.now() > self.expires_at:
            return False
        if self.max_uses > 0 and self.used_count >= self.max_uses:
            return False
        return True
    
    def increment_use(self):
        self.used_count += 1
        self.save()
# ==================== ATTENDANCE MODEL ====================
class AttendanceRecord(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='attendances')
    form_response = models.ForeignKey(FormResponse, on_delete=models.SET_NULL, null=True, blank=True)
    attendee_name = models.CharField(max_length=200)
    attendee_email = models.EmailField()
    check_in_time = models.DateTimeField(auto_now_add=True)
    check_in_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    qr_code_data = models.CharField(max_length=500, blank=True)
    
    class Meta:
        db_table = 'attendance_records'
        unique_together = ['event', 'attendee_email']

# ==================== PAYMENT MODELS ====================
class PaymentProof(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
    
    event = models.ForeignKey(Event, 
        on_delete=models.CASCADE, 
        related_name='payment_proofs',
        null=True,  
        blank=True 
    )
    client = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='payment_proofs',
        limit_choices_to={'role': 'client'}
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    file = models.FileField(
        upload_to='payment_proofs/',
        validators=[FileExtensionValidator(['pdf', 'jpg', 'jpeg', 'png'])]
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    admin_notes = models.TextField(blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'payment_proofs'
# ==================== CERTIFICATE MODELS ====================
class CertificateTemplate(models.Model):
    name = models.CharField(max_length=100)
    html_template = models.TextField()
    thumbnail = models.ImageField(upload_to='certificate_templates/', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'certificate_templates'

class GeneratedCertificate(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='certificates', null=True, blank=True)
    response = models.ForeignKey(FormResponse, on_delete=models.CASCADE, null=True, blank=True)
    template = models.ForeignKey(CertificateTemplate, on_delete=models.SET_NULL, null=True, blank=True)
    certificate_data = models.JSONField(default=dict)
    pdf_file = models.FileField(upload_to='certificates/')
    created_at = models.DateTimeField(auto_now_add=True)
    recipient_name = models.CharField(max_length=200, blank=True)  
    recipient_email = models.EmailField(blank=True)  
    
    class Meta:
        db_table = 'generated_certificates'
        ordering = ['-created_at']

# ==================== CHAT MODELS ====================
class Conversation(models.Model):
    class Type(models.TextChoices):
        PRIVATE = 'private', 'Private'
        EVENT = 'event', 'Event'
    
    type = models.CharField(max_length=20, choices=Type.choices)
    event = models.ForeignKey(Event, on_delete=models.CASCADE, null=True, blank=True, related_name='conversations')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'conversations'

class ConversationParticipant(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='participants')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    joined_at = models.DateTimeField(auto_now_add=True)
    left_at = models.DateTimeField(null=True, blank=True)
    last_read_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        db_table = 'conversation_participants'
        unique_together = ['conversation', 'user']

class Message(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE)
    content = models.TextField()
    file = models.FileField(upload_to='chat_files/', null=True, blank=True)
    sent_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'messages'
        ordering = ['sent_at']

# ==================== REVIEW MODELS ====================
class Review(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='reviews')
    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_given')
    reviewee = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_received')
    rating = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    is_helpful = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'reviews'
        unique_together = ['event', 'reviewer', 'reviewee']

# ==================== REPORT MODELS ====================
class Report(models.Model):
    class Status(models.TextChoices):
        OPEN = 'open', 'Open'
        IN_PROGRESS = 'in_progress', 'In Progress'
        RESOLVED = 'resolved', 'Resolved'
        REJECTED = 'rejected', 'Rejected'
    
    reporter = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports_filed')
    reported_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports_received', null=True, blank=True)
    event = models.ForeignKey(Event, on_delete=models.CASCADE, null=True, blank=True, related_name='reports')
    reason = models.CharField(max_length=255)
    description = models.TextField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)
    admin_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='resolved_reports')
    
    class Meta:
        db_table = 'reports'
        ordering = ['-created_at']

# ==================== NOTIFICATION MODELS ====================
class Notification(models.Model):
    class Type(models.TextChoices):
        EVENT = 'event', 'Event'
        PAYMENT = 'payment', 'Payment'
        CHAT = 'chat', 'Chat'
        REVIEW = 'review', 'Review'
        SYSTEM = 'system', 'System'
        CERTIFICATE = 'certificate', 'Certificate'  

    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    type = models.CharField(max_length=20, choices=Type.choices)
    title = models.CharField(max_length=200)
    content = models.TextField()
    link = models.CharField(max_length=255, blank=True)
    is_read = models.BooleanField(default=False)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read']),
            models.Index(fields=['type']),
        ]
    
    def __str__(self):
        return self.title