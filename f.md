# Event Pro - Backend Architecture Design Document

## 1. تحليل الواجهة الأمامية واستخراج الكيانات (Entity Extraction)

### الكيانات الرئيسية المستخلصة:

1. **User** - المستخدمين (3 أدوار: Organizer, simpleuser, Admin)
2. **Profile** - معلومات إضافية لكل مستخدم
3. **Wallet** - محفظة رقمية لكل مستخدم
4. **Transaction** - سجل المعاملات المالية
5. **Event** - الفعاليات
6. **EventRequest** - طلبات تنظيم الفعاليات
7. **Service** - الخدمات المقدمة
8. **simpleuserService** - ربط المنظمين بالخدمات
9. **Eventsimpleuser** - ربط الفعاليات بالمنظمين
10. **Form** - نماذج التسجيل
11. **FormField** - حقول النماذج
12. **FormResponse** - الردود على النماذج
13. **FormResponseData** - بيانات الردود
14. **QRCode** - رموز QR للحضور
15. **CertificateTemplate** - قوالب الشهادات
16. **GeneratedCertificate** - الشهادات المصدرة
17. **Conversation** - المحادثات
18. **Message** - الرسائل
19. **Report** - البلاغات
20. **Notification** - الإشعارات
21. **ActivityLog** - سجل النشاطات
22. **PaymentProof** - وصل الدفع
23. **PortfolioItem** - معرض أعمال المنظمين
24. **PortfolioImage** - صور معرض الأعمال
25. **Review** - التقييمات
26. **Requirement** - متطلبات الفعالية
27. **OrganiserInvitation** - دعوات المنظمين

## 2. Entity Relationship Diagram (ERD)

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│      User       │       │     Profile     │       │     Wallet      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id              │──────▶│ id              │       │ id              │
│ email           │       │ user_id (FK)    │       │ user_id (FK)    │
│ password        │       │ full_name       │       │ balance         │
│ role            │       │ phone           │       │ created_at      │
│ is_active       │       │ bio             │       │ updated_at      │
│ created_at      │       │ avatar          │       └─────────────────┘
│ updated_at      │       │ date_of_birth   │               │
└─────────────────┘       │ location        │               │
         │                 └─────────────────┘               │
         │                        │                          │
         │                        ▼                          │
         │              ┌─────────────────┐                  │
         │              │ simpleuserProfile   │                  │
         │              ├─────────────────┤                  │
         │              │ id              │                  │
         └─────────────▶│ user_id (FK)    │                  │
                        │ verified        │                  │
                        │ verified_at     │                  │
                        │ rating          │                  │
                        │ total_events    │                  │
                        └─────────────────┘                  │
                                                              │
                                                              ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│   Transaction   │       │   PaymentProof  │       │   EventRequest  │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id              │       │ id              │       │ id              │
│ wallet_id (FK)  │       │ event_id (FK)   │       │ event_id (FK)   │
│ amount          │       │ organizer_id    │       │ organizer_id    │
│ type            │       │ amount          │       │ status          │
│ description     │       │ file_path       │       │ notes           │
│ reference_id    │       │ status          │       │ submitted_at    │
│ reference_type  │       │ admin_notes     │       │ reviewed_at     │
│ created_at      │       │ uploaded_at     │       └─────────────────┘
└─────────────────┘       └─────────────────┘               │
                                                              │
                                                              ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     Event       │       │   Requirement   │       │   Eventsimpleuser   │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id              │──────▶│ id              │       │ id              │
│ organizer_id    │       │ event_id (FK)   │       │ event_id (FK)   │
│ title           │       │ type            │       │ simpleuser_id (FK)  │
│ description     │       │ hours           │       │ service_id (FK) │
│ category        │       │ assigned_simpleuser │       │ status          │
│ location        │       │ └───────────────┘       │ payment_amount  │
│ start_date      │                                  │ organizer_rating│
│ end_date        │                                  │ simpleuser_rating   │
│ budget          │                                  │ feedback        │
│ status          │                                  └─────────────────┘
│ max_attendees   │                                                │
│ current_attendees│                                               │
│ cover_image      │                                               │
│ created_at       │                                               │
└─────────────────┘                                               │
         │                                                         │
         │                                                         │
         ▼                                                         │
┌─────────────────┐       ┌─────────────────┐                      │
│      Form       │       │   FormField     │                      │
├─────────────────┤       ├─────────────────┤                      │
│ id              │──────▶│ id              │                      │
│ event_id (FK)   │       │ form_id (FK)    │                      │
│ title           │       │ label           │                      │
│ description     │       │ field_type      │                      │
│ max_responses   │       │ options (JSON)  │                      │
│ is_active       │       │ is_required     │                      │
│ created_at      │       │ order_index     │                      │
└─────────────────┘       └─────────────────┘                      │
         │                                                          │
         │                                                          │
         ▼                                                          │
┌─────────────────┐       ┌─────────────────┐                      │
│  FormResponse   │       │FormResponseData │                      │
├─────────────────┤       ├─────────────────┤                      │
│ id              │──────▶│ id              │                      │
│ form_id (FK)    │       │ response_id (FK)│                      │
│ respondent_name │       │ field_id (FK)   │                      │
│ respondent_email│       │ value           │                      │
│ submitted_at    │       └─────────────────┘                      │
└─────────────────┘                                                 │
         │                                                          │
         │                                                          │
         ▼                                                          │
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     QRCode      │       │   Certificate   │       │    Portfolio    │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id              │       │ id              │       │ id              │
│ event_id (FK)   │       │ event_id (FK)   │       │ simpleuser_id (FK)  │
│ response_id (FK)│       │ response_id (FK)│       │ title           │
│ code            │       │ template_id (FK)│       │ category        │
│ scanned_at      │       │ certificate_data│       │ description     │
│ created_at      │       │ pdf_path        │       │ created_at      │
└─────────────────┘       │ created_at      │       └─────────────────┘
                          └─────────────────┘               │
                                                            │
                                                            ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│   Conversation  │       │    Message      │       │ PortfolioImage  │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id              │──────▶│ id              │       │ id              │
│ type            │       │ conversation_id │       │ portfolio_id(FK)│
│ created_at      │       │ sender_id       │       │ image_url       │
└─────────────────┘       │ content         │       │ order_index     │
         │                │ file_path       │       └─────────────────┘
         │                │ sent_at         │
         │                │ is_read         │
         │                └─────────────────┘
         │
         ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│ Conversation    │       │    Service      │       │    simpleuser       │
│ Participant     │       ├─────────────────┤       │    Service      │
├─────────────────┤       │ id              │       ├─────────────────┤
│ id              │       │ name            │       │ id              │
│ conversation_id │       │ icon            │       │ simpleuser_id (FK)  │
│ user_id         │       │ description     │       │ service_id (FK) │
│ joined_at       │       └─────────────────┘       │ hourly_rate     │
│ left_at         │                                  │ experience_years│
└─────────────────┘                                  └─────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│    ActivityLog  │       │   Notification  │       │     Report      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id              │       │ id              │       │ id              │
│ user_id (FK)    │       │ user_id (FK)    │       │ reporter_id (FK)│
│ action          │       │ title           │       │ reported_user_id│
│ details (JSON)  │       │ content         │       │ event_id (FK)   │
│ ip_address      │       │ type            │       │ reason          │
│ created_at      │       │ is_read         │       │ description     │
└─────────────────┘       │ link            │       │ status          │
                          │ created_at      │       │ created_at      │
                          └─────────────────┘       │ resolved_at     │
                                                    └─────────────────┘
```

## 3. تصميم Django Models

```python
# app/models.py
from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, MaxValueValidator, FileExtensionValidator
from django.utils import timezone
import uuid

# ==================== USER MODELS ====================
class User(AbstractUser):
    """
    نموذج المستخدم الموسع - يدعم 3 أدوار
    """
    class Role(models.TextChoices):
        ORGANIZER = 'organizer', 'Organizer'
        simpleuser = 'simpleuser', 'simpleuser'
        ADMIN = 'admin', 'Admin'
    
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.ORGANIZER)
    email = models.EmailField(unique=True)
    is_verified = models.BooleanField(default=False)
    phone = models.CharField(max_length=20, blank=True)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    bio = models.TextField(blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    location = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']
    
    def __str__(self):
        return f"{self.email} ({self.role})"
    
    class Meta:
        db_table = 'users'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['role']),
            models.Index(fields=['is_verified']),
        ]

class simpleuserProfile(models.Model):
    """
    معلومات إضافية للمنظمين (simpleusers)
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='simpleuser_profile')
    verified = models.BooleanField(default=False)
    verified_at = models.DateTimeField(null=True, blank=True)
    rating = models.FloatField(default=0.0, validators=[MinValueValidator(0), MaxValueValidator(5)])
    total_events = models.IntegerField(default=0)
    total_reviews = models.IntegerField(default=0)
    is_available = models.BooleanField(default=True)
    available_from = models.DateField(null=True, blank=True)
    available_to = models.DateField(null=True, blank=True)
    
    class Meta:
        db_table = 'simpleuser_profiles'
        indexes = [
            models.Index(fields=['verified']),
            models.Index(fields=['rating']),
            models.Index(fields=['is_available']),
        ]
    
    def __str__(self):
        return f"{self.user.email} - {self.rating}⭐"

# ==================== WALLET & FINANCE MODELS ====================
class Wallet(models.Model):
    """
    محفظة المستخدم الرقمية
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='wallet')
    balance = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    pending_balance = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    total_earned = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    total_withdrawn = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'wallets'
    
    def __str__(self):
        return f"{self.user.email} - Balance: {self.balance}"

class Transaction(models.Model):
    """
    سجل المعاملات المالية
    """
    class TransactionType(models.TextChoices):
        DEPOSIT = 'deposit', 'Deposit'
        WITHDRAWAL = 'withdrawal', 'Withdrawal'
        EVENT_PAYMENT = 'event_payment', 'Event Payment'
        simpleuser_PAYMENT = 'simpleuser_payment', 'simpleuser Payment'
        REFUND = 'refund', 'Refund'
        PLATFORM_FEE = 'platform_fee', 'Platform Fee'
    
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        COMPLETED = 'completed', 'Completed'
        FAILED = 'failed', 'Failed'
        CANCELLED = 'cancelled', 'Cancelled'
    
    wallet = models.ForeignKey(Wallet, on_delete=models.CASCADE, related_name='transactions')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    type = models.CharField(max_length=20, choices=TransactionType.choices)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    description = models.CharField(max_length=255)
    reference_id = models.CharField(max_length=100, blank=True)
    reference_type = models.CharField(max_length=50, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'transactions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['wallet', 'created_at']),
            models.Index(fields=['type']),
            models.Index(fields=['status']),
            models.Index(fields=['reference_id', 'reference_type']),
        ]
    
    def __str__(self):
        return f"{self.type}: {self.amount} ({self.status})"

# ==================== SERVICE MODELS ====================
class Service(models.Model):
    """
    الخدمات المتاحة (تصوير، تقديم، ديكور...)
    """
    name = models.CharField(max_length=100, unique=True)
    icon = models.CharField(max_length=50, help_text="Font Awesome icon class", blank=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'services'
    
    def __str__(self):
        return self.name

class simpleuserService(models.Model):
    """
    ربط المنظمين بالخدمات التي يقدمونها
    """
    simpleuser = models.ForeignKey(User, on_delete=models.CASCADE, limit_choices_to={'role': 'simpleuser'})
    service = models.ForeignKey(Service, on_delete=models.CASCADE)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    package_rate = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    experience_years = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'simpleuser_services'
        unique_together = ['simpleuser', 'service']
        indexes = [
            models.Index(fields=['simpleuser']),
            models.Index(fields=['service']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.simpleuser.email} - {self.service.name}"

# ==================== PORTFOLIO MODELS ====================
class PortfolioItem(models.Model):
    """
    عناصر معرض أعمال المنظمين
    """
    simpleuser = models.ForeignKey(User, on_delete=models.CASCADE, related_name='portfolio_items', limit_choices_to={'role': 'simpleuser'})
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=100)
    tags = models.JSONField(default=list, blank=True)
    views = models.IntegerField(default=0)
    likes = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'portfolio_items'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['simpleuser']),
            models.Index(fields=['category']),
        ]
    
    def __str__(self):
        return self.title

class PortfolioImage(models.Model):
    """
    صور معرض الأعمال
    """
    portfolio_item = models.ForeignKey(PortfolioItem, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='portfolio/')
    order_index = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'portfolio_images'
        ordering = ['order_index']
    
    def __str__(self):
        return f"Image for {self.portfolio_item.title}"

# ==================== EVENT MODELS ====================
class Event(models.Model):
    """
    الفعاليات الرئيسية
    """
    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        IN_PROGRESS = 'in_progress', 'In Progress'
        COMPLETED = 'completed', 'Completed'
        CANCELLED = 'cancelled', 'Cancelled'
    
    organizer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='organized_events', limit_choices_to={'role': 'organizer'})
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
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'events'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organizer']),
            models.Index(fields=['status']),
            models.Index(fields=['start_date']),
            models.Index(fields=['category']),
        ]
    
    def __str__(self):
        return self.title

class Requirement(models.Model):
    """
    متطلبات الفعالية من المنظمين
    """
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='requirements')
    service = models.ForeignKey(Service, on_delete=models.CASCADE)
    hours = models.IntegerField(validators=[MinValueValidator(1)])
    quantity = models.IntegerField(default=1)
    assigned_simpleuser = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_requirements')
    is_fulfilled = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'requirements'
        indexes = [
            models.Index(fields=['event']),
            models.Index(fields=['service']),
            models.Index(fields=['is_fulfilled']),
        ]
    
    def __str__(self):
        return f"{self.event.title} - {self.service.name}"

class Eventsimpleuser(models.Model):
    """
    ربط المنظمين بالفعاليات
    """
    class Status(models.TextChoices):
        INVITED = 'invited', 'Invited'
        ACCEPTED = 'accepted', 'Accepted'
        DECLINED = 'declined', 'Declined'
        WORKED = 'worked', 'Worked'
        CANCELLED = 'cancelled', 'Cancelled'
    
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='event_simpleusers')
    simpleuser = models.ForeignKey(User, on_delete=models.CASCADE, related_name='simpleuser_events', limit_choices_to={'role': 'simpleuser'})
    service = models.ForeignKey(Service, on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.INVITED)
    payment_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_paid = models.BooleanField(default=False)
    paid_at = models.DateTimeField(null=True, blank=True)
    organizer_rating = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])
    simpleuser_rating = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])
    feedback = models.TextField(blank=True)
    invited_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'event_simpleusers'
        unique_together = ['event', 'simpleuser', 'service']
        indexes = [
            models.Index(fields=['event', 'status']),
            models.Index(fields=['simpleuser', 'status']),
        ]
    
    def __str__(self):
        return f"{self.simpleuser.email} - {self.event.title}"

class EventRequest(models.Model):
    """
    طلبات تنظيم الفعاليات (تفصيل عن الـ Event)
    """
    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='request')
    organizer_notes = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_requests')
    
    class Meta:
        db_table = 'event_requests'
    
    def __str__(self):
        return f"Request for {self.event.title}"

# ==================== FORM MODELS ====================
class Form(models.Model):
    """
    نماذج التسجيل للفعاليات
    """
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='forms')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    max_responses = models.IntegerField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'forms'
        indexes = [
            models.Index(fields=['event']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return self.title

class FormField(models.Model):
    """
    حقول النماذج
    """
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
    options = models.JSONField(default=list, blank=True, help_text="For select/radio/checkbox types")
    is_required = models.BooleanField(default=False)
    order_index = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'form_fields'
        ordering = ['order_index']
        indexes = [
            models.Index(fields=['form']),
        ]
    
    def __str__(self):
        return f"{self.form.title} - {self.label}"

class FormResponse(models.Model):
    """
    الردود على النماذج
    """
    form = models.ForeignKey(Form, on_delete=models.CASCADE, related_name='responses')
    respondent_name = models.CharField(max_length=200)
    respondent_email = models.EmailField()
    submitted_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'form_responses'
        ordering = ['-submitted_at']
        indexes = [
            models.Index(fields=['form']),
            models.Index(fields=['respondent_email']),
        ]
    
    def __str__(self):
        return f"Response to {self.form.title} from {self.respondent_name}"

class FormResponseData(models.Model):
    """
    بيانات الردود على الحقول
    """
    response = models.ForeignKey(FormResponse, on_delete=models.CASCADE, related_name='data')
    field = models.ForeignKey(FormField, on_delete=models.CASCADE)
    value = models.TextField()
    
    class Meta:
        db_table = 'form_response_data'
        unique_together = ['response', 'field']
    
    def __str__(self):
        return f"{self.field.label}: {self.value}"

# ==================== QR CODE MODEL ====================
class QRCode(models.Model):
    """
    رموز QR للحضور
    """
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='qr_codes')
    response = models.ForeignKey(FormResponse, on_delete=models.CASCADE, related_name='qr_code', null=True, blank=True)
    code = models.CharField(max_length=255, unique=True, default=uuid.uuid4)
    scanned_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'qr_codes'
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['event', 'scanned_at']),
        ]
    
    def __str__(self):
        return f"QR for {self.event.title}"

# ==================== PAYMENT MODELS ====================
class PaymentProof(models.Model):
    """
    وصل الدفع
    """
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
    
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='payment_proofs')
    organizer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='payment_proofs', limit_choices_to={'role': 'organizer'})
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    file = models.FileField(upload_to='payment_proofs/', validators=[FileExtensionValidator(['pdf', 'jpg', 'jpeg', 'png'])])
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    admin_notes = models.TextField(blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    processed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='processed_payments')
    
    class Meta:
        db_table = 'payment_proofs'
        ordering = ['-uploaded_at']
        indexes = [
            models.Index(fields=['event']),
            models.Index(fields=['organizer']),
            models.Index(fields=['status']),
        ]
    
    def __str__(self):
        return f"Payment for {self.event.title} - {self.amount}"

# ==================== CERTIFICATE MODELS ====================
class CertificateTemplate(models.Model):
    """
    قوالب الشهادات
    """
    name = models.CharField(max_length=100)
    html_template = models.TextField(help_text="HTML template with placeholders")
    thumbnail = models.ImageField(upload_to='certificate_templates/', null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'certificate_templates'
    
    def __str__(self):
        return self.name

class GeneratedCertificate(models.Model):
    """
    الشهادات المصدرة
    """
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='certificates')
    response = models.ForeignKey(FormResponse, on_delete=models.CASCADE, related_name='certificate', null=True, blank=True)
    template = models.ForeignKey(CertificateTemplate, on_delete=models.SET_NULL, null=True)
    certificate_data = models.JSONField(default=dict, help_text="JSON data used to generate certificate")
    pdf_file = models.FileField(upload_to='certificates/')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'generated_certificates'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Certificate for {self.event.title}"

# ==================== CHAT MODELS ====================
class Conversation(models.Model):
    """
    المحادثات
    """
    class Type(models.TextChoices):
        PRIVATE = 'private', 'Private'
        EVENT = 'event', 'Event'
    
    type = models.CharField(max_length=20, choices=Type.choices)
    event = models.ForeignKey(Event, on_delete=models.CASCADE, null=True, blank=True, related_name='conversations')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'conversations'
        indexes = [
            models.Index(fields=['type']),
            models.Index(fields=['event']),
        ]
    
    def __str__(self):
        return f"Conversation {self.id} - {self.type}"

class ConversationParticipant(models.Model):
    """
    المشاركون في المحادثات
    """
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='participants')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    joined_at = models.DateTimeField(auto_now_add=True)
    left_at = models.DateTimeField(null=True, blank=True)
    last_read_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        db_table = 'conversation_participants'
        unique_together = ['conversation', 'user']
        indexes = [
            models.Index(fields=['conversation', 'last_read_at']),
        ]
    
    def __str__(self):
        return f"{self.user.email} in conv {self.conversation_id}"

class Message(models.Model):
    """
    الرسائل
    """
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
        indexes = [
            models.Index(fields=['conversation', 'sent_at']),
            models.Index(fields=['sender']),
            models.Index(fields=['is_read']),
        ]
    
    def __str__(self):
        return f"Message from {self.sender.email}"

# ==================== REPORT MODELS ====================
class Report(models.Model):
    """
    البلاغات والشكايات
    """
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
        indexes = [
            models.Index(fields=['reporter']),
            models.Index(fields=['reported_user']),
            models.Index(fields=['status']),
        ]
    
    def __str__(self):
        return f"Report by {self.reporter.email} - {self.reason}"

# ==================== NOTIFICATION & ACTIVITY MODELS ====================
class Notification(models.Model):
    """
    الإشعارات
    """
    class Type(models.TextChoices):
        EVENT = 'event', 'Event'
        PAYMENT = 'payment', 'Payment'
        CHAT = 'chat', 'Chat'
        REVIEW = 'review', 'Review'
        SYSTEM = 'system', 'System'
    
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
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return self.title

class ActivityLog(models.Model):
    """
    سجل نشاطات المستخدمين (للأدمن)
    """
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='activities')
    action = models.CharField(max_length=100)
    details = models.JSONField(default=dict)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'activity_logs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['action']),
        ]
    
    def __str__(self):
        return f"{self.action} by {self.user.email if self.user else 'Unknown'}"

# ==================== REVIEW MODEL ====================
class Review(models.Model):
    """
    تقييمات المنظمين
    """
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='reviews')
    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_given')
    simpleuser = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_received', limit_choices_to={'role': 'simpleuser'})
    rating = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    is_helpful = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'reviews'
        ordering = ['-created_at']
        unique_together = ['event', 'simpleuser']
        indexes = [
            models.Index(fields=['simpleuser']),
            models.Index(fields=['rating']),
        ]
    
    def __str__(self):
        return f"Review for {self.simpleuser.email} - {self.rating}⭐"
```

## 4. تصميم REST APIs

### **ملاحظة مهمة**: لاحظت نقصاً في الواجهة الأمامية في نظام الدفع:
- لا يوجد تكامل مع بوابات دفع حقيقية (فقط رفع وصل)
- **اقتراح**: إضافة دعم لـ Stripe/PayPal/CCP

### Authentication APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register/` | تسجيل مستخدم جديد | No |
| POST | `/api/auth/login/` | تسجيل الدخول | No |
| POST | `/api/auth/logout/` | تسجيل الخروج | Yes |
| POST | `/api/auth/refresh/` | تجديد JWT token | Yes |
| POST | `/api/auth/verify-email/` | تأكيد البريد الإلكتروني | No |
| POST | `/api/auth/reset-password/` | طلب إعادة تعيين كلمة المرور | No |
| POST | `/api/auth/reset-password/confirm/` | تأكيد إعادة تعيين كلمة المرور | No |

### User APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/users/profile/` | عرض ملف المستخدم | Yes |
| PUT | `/api/users/profile/` | تحديث ملف المستخدم | Yes |
| PATCH | `/api/users/profile/` | تحديث جزئي للملف | Yes |
| GET | `/api/users/wallet/` | عرض المحفظة | Yes |
| GET | `/api/users/notifications/` | عرض الإشعارات | Yes |
| PUT | `/api/users/notifications/{id}/read/` | تحديد إشعار كمقروء | Yes |
| POST | `/api/users/notifications/read-all/` | تحديد كل الإشعارات كمقروءة | Yes |

### simpleuser APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/simpleusers/` | قائمة المنظمين | Yes |
| GET | `/api/simpleusers/{id}/` | تفاصيل منظم | Yes |
| GET | `/api/simpleusers/portfolio/` | معرض أعمال المنظم الحالي | Yes (simpleuser) |
| POST | `/api/simpleusers/portfolio/` | إضافة عنصر للمعرض | Yes (simpleuser) |
| PUT | `/api/simpleusers/portfolio/{id}/` | تحديث عنصر في المعرض | Yes (simpleuser) |
| DELETE | `/api/simpleusers/portfolio/{id}/` | حذف عنصر من المعرض | Yes (simpleuser) |
| GET | `/api/simpleusers/earnings/` | أرباح المنظم | Yes (simpleuser) |
| GET | `/api/simpleusers/reviews/` | تقييمات المنظم | Yes (simpleuser) |

### Event APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/events/` | قائمة الفعاليات | Yes |
| POST | `/api/events/` | إنشاء فعالية جديدة | Yes (Organizer) |
| GET | `/api/events/{id}/` | تفاصيل فعالية | Yes |
| PUT | `/api/events/{id}/` | تحديث فعالية | Yes (Organizer) |
| DELETE | `/api/events/{id}/` | حذف فعالية | Yes (Organizer) |
| POST | `/api/events/{id}/requirements/` | إضافة متطلبات | Yes (Organizer) |
| GET | `/api/events/{id}/requirements/` | عرض المتطلبات | Yes |
| POST | `/api/events/{id}/invite-simpleuser/` | دعوة منظم | Yes (Organizer) |
| POST | `/api/events/{id}/respond-invitation/` | الرد على دعوة | Yes (simpleuser) |
| POST | `/api/events/{id}/payment/` | دفع ثمن الفعالية | Yes (Organizer) |
| GET | `/api/events/{id}/qr-code/` | إنشاء QR code | Yes (Organizer) |

### Form APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/forms/` | قائمة النماذج | Yes |
| POST | `/api/forms/` | إنشاء نموذج جديد | Yes (Organizer) |
| GET | `/api/forms/{id}/` | تفاصيل نموذج | Yes |
| PUT | `/api/forms/{id}/` | تحديث نموذج | Yes (Organizer) |
| DELETE | `/api/forms/{id}/` | حذف نموذج | Yes (Organizer) |
| POST | `/api/forms/{id}/submit/` | تقديم رد على نموذج | Yes |
| GET | `/api/forms/{id}/responses/` | عرض الردود | Yes (Organizer) |
| GET | `/api/forms/{id}/export-csv/` | تصدير الردود كـ CSV | Yes (Organizer) |

### Service APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/services/` | قائمة الخدمات | No |
| GET | `/api/services/{id}/` | تفاصيل خدمة | No |
| GET | `/api/services/{id}/simpleusers/` | منظمين يقدمون خدمة معينة | No |

### Payment APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/payments/create-payment-intent/` | إنشاء نية دفع (Stripe) | Yes |
| POST | `/api/payments/confirm-payment/` | تأكيد دفع | Yes |
| POST | `/api/payments/upload-proof/` | رفع وصل دفع | Yes (Organizer) |
| GET | `/api/payments/transactions/` | سجل المعاملات | Yes |
| POST | `/api/payments/withdraw/` | طلب سحب أرباح | Yes (simpleuser) |

### Chat APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/chat/conversations/` | قائمة المحادثات | Yes |
| GET | `/api/chat/conversations/{id}/` | تفاصيل محادثة | Yes |
| POST | `/api/chat/conversations/` | إنشاء محادثة جديدة | Yes |
| POST | `/api/chat/conversations/{id}/messages/` | إرسال رسالة | Yes |
| GET | `/api/chat/conversations/{id}/messages/` | عرض الرسائل | Yes |
| PUT | `/api/chat/messages/{id}/read/` | تحديد رسالة كمقروءة | Yes |

### Certificate APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/certificates/templates/` | قوالب الشهادات | Yes |
| POST | `/api/certificates/generate/` | إنشاء شهادة | Yes |
| GET | `/api/certificates/my-certificates/` | شهاداتي | Yes |
| GET | `/api/certificates/{id}/download/` | تحميل شهادة | Yes |

### Admin APIs

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/admin/stats/` | إحصائيات المنصة | Admin |
| GET | `/api/admin/users/` | إدارة المستخدمين | Admin |
| PUT | `/api/admin/users/{id}/verify/` | تفعيل منظم | Admin |
| GET | `/api/admin/payment-proofs/` | مراجعة وصل الدفع | Admin |
| PUT | `/api/admin/payment-proofs/{id}/` | تأكيد/رفض وصل دفع | Admin |
| GET | `/api/admin/reports/` | البلاغات | Admin |
| PUT | `/api/admin/reports/{id}/` | تحديث حالة بلاغ | Admin |

## 5. أمثلة على الـ Serializers

```python
# app/serializers.py
from rest_framework import serializers
from .models import *
from django.contrib.auth import authenticate

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True, min_length=8)
    
    class Meta:
        model = User
        fields = ['email', 'username', 'password', 'password2', 'role', 'phone', 'bio']
    
    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError("Passwords do not match")
        return data
    
    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        
        # Create wallet for user
        Wallet.objects.create(user=user)
        
        # Create simpleuser profile if role is simpleuser
        if user.role == User.Role.simpleuser:
            simpleuserProfile.objects.create(user=user)
        
        return user

class UserLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    
    def validate(self, data):
        email = data.get('email')
        password = data.get('password')
        
        if email and password:
            user = authenticate(email=email, password=password)
            if user:
                if not user.is_active:
                    raise serializers.ValidationError("User account is disabled")
                data['user'] = user
            else:
                raise serializers.ValidationError("Unable to log in with provided credentials")
        else:
            raise serializers.ValidationError("Must include email and password")
        
        return data

class UserProfileSerializer(serializers.ModelSerializer):
    wallet_balance = serializers.SerializerMethodField()
    simpleuser_profile = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = ['id', 'email', 'username', 'role', 'phone', 'bio', 'avatar', 
                  'location', 'date_of_birth', 'is_verified', 'wallet_balance', 'simpleuser_profile']
        read_only_fields = ['id', 'email', 'role', 'is_verified']
    
    def get_wallet_balance(self, obj):
        try:
            return obj.wallet.balance
        except Wallet.DoesNotExist:
            return 0
    
    def get_simpleuser_profile(self, obj):
        if obj.role == User.Role.simpleuser:
            try:
                profile = obj.simpleuser_profile
                return {
                    'verified': profile.verified,
                    'rating': profile.rating,
                    'total_events': profile.total_events,
                    'is_available': profile.is_available
                }
            except simpleuserProfile.DoesNotExist:
                return None
        return None

class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ['id', 'name', 'icon', 'description', 'is_active']

class simpleuserServiceSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source='service.name', read_only=True)
    service_icon = serializers.CharField(source='service.icon', read_only=True)
    
    class Meta:
        model = simpleuserService
        fields = ['id', 'service', 'service_name', 'service_icon', 'hourly_rate', 
                  'package_rate', 'experience_years', 'is_active']

class PortfolioImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioImage
        fields = ['id', 'image', 'order_index']

class PortfolioItemSerializer(serializers.ModelSerializer):
    images = PortfolioImageSerializer(many=True, read_only=True)
    simpleuser_name = serializers.CharField(source='simpleuser.username', read_only=True)
    
    class Meta:
        model = PortfolioItem
        fields = ['id', 'simpleuser', 'simpleuser_name', 'title', 'description', 'category', 
                  'tags', 'images', 'views', 'likes', 'created_at']
        read_only_fields = ['simpleuser', 'views', 'likes']

class simpleuserListSerializer(serializers.ModelSerializer):
    services = serializers.SerializerMethodField()
    rating = serializers.FloatField(source='simpleuser_profile.rating', read_only=True)
    total_events = serializers.IntegerField(source='simpleuser_profile.total_events', read_only=True)
    verified = serializers.BooleanField(source='simpleuser_profile.verified', read_only=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'avatar', 'bio', 'location', 
                  'rating', 'total_events', 'verified', 'services']
    
    def get_services(self, obj):
        simpleuser_services = simpleuserService.objects.filter(simpleuser=obj, is_active=True)
        return simpleuserServiceSerializer(simpleuser_services, many=True).data

class RequirementSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source='service.name', read_only=True)
    
    class Meta:
        model = Requirement
        fields = ['id', 'service', 'service_name', 'hours', 'quantity', 
                  'assigned_simpleuser', 'is_fulfilled', 'notes']

class EventsimpleuserSerializer(serializers.ModelSerializer):
    simpleuser_name = serializers.CharField(source='simpleuser.username', read_only=True)
    simpleuser_avatar = serializers.ImageField(source='simpleuser.avatar', read_only=True)
    service_name = serializers.CharField(source='service.name', read_only=True)
    
    class Meta:
        model = Eventsimpleuser
        fields = ['id', 'simpleuser', 'simpleuser_name', 'simpleuser_avatar', 'service', 
                  'service_name', 'status', 'payment_amount', 'is_paid', 
                  'organizer_rating', 'simpleuser_rating', 'feedback', 'invited_at', 'responded_at']

class EventSerializer(serializers.ModelSerializer):
    organizer_name = serializers.CharField(source='organizer.username', read_only=True)
    requirements = RequirementSerializer(many=True, read_only=True)
    event_simpleusers = EventsimpleuserSerializer(many=True, read_only=True)
    
    class Meta:
        model = Event
        fields = ['id', 'organizer', 'organizer_name', 'title', 'description', 
                  'category', 'location', 'start_date', 'end_date', 'budget', 
                  'status', 'max_attendees', 'current_attendees', 'cover_image',
                  'requirements', 'event_simpleusers', 'created_at']
        read_only_fields = ['organizer', 'current_attendees', 'created_at']
    
    def create(self, validated_data):
        validated_data['organizer'] = self.context['request'].user
        return super().create(validated_data)

class EventCreateSerializer(serializers.ModelSerializer):
    requirements = RequirementSerializer(many=True, required=False)
    
    class Meta:
        model = Event
        fields = ['title', 'description', 'category', 'location', 'start_date', 
                  'end_date', 'budget', 'max_attendees', 'cover_image', 'requirements']
    
    def create(self, validated_data):
        requirements_data = validated_data.pop('requirements', [])
        validated_data['organizer'] = self.context['request'].user
        validated_data['status'] = Event.Status.PENDING
        
        event = Event.objects.create(**validated_data)
        
        # Create requirements
        for req_data in requirements_data:
            Requirement.objects.create(event=event, **req_data)
        
        return event

class FormFieldSerializer(serializers.ModelSerializer):
    class Meta:
        model = FormField
        fields = ['id', 'label', 'field_type', 'options', 'is_required', 'order_index']

class FormSerializer(serializers.ModelSerializer):
    fields = FormFieldSerializer(many=True, read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True)
    
    class Meta:
        model = Form
        fields = ['id', 'event', 'event_title', 'title', 'description', 
                  'max_responses', 'is_active', 'fields', 'created_at']
        read_only_fields = ['created_at']

class FormCreateSerializer(serializers.ModelSerializer):
    fields = FormFieldSerializer(many=True)
    
    class Meta:
        model = Form
        fields = ['event', 'title', 'description', 'max_responses', 'fields']
    
    def create(self, validated_data):
        fields_data = validated_data.pop('fields')
        form = Form.objects.create(**validated_data)
        
        for field_data in fields_data:
            FormField.objects.create(form=form, **field_data)
        
        return form

class FormResponseDataSerializer(serializers.ModelSerializer):
    field_label = serializers.CharField(source='field.label', read_only=True)
    
    class Meta:
        model = FormResponseData
        fields = ['field', 'field_label', 'value']

class FormResponseSerializer(serializers.ModelSerializer):
    data = FormResponseDataSerializer(many=True, read_only=True)
    
    class Meta:
        model = FormResponse
        fields = ['id', 'respondent_name', 'respondent_email', 'submitted_at', 'data']

class FormSubmitSerializer(serializers.Serializer):
    respondent_name = serializers.CharField(max_length=200)
    respondent_email = serializers.EmailField()
    responses = serializers.ListField(
        child=serializers.DictField()
    )
    
    def validate(self, data):
        form = self.context['form']
        
        # Validate required fields
        required_fields = form.fields.filter(is_required=True)
        submitted_fields = {item['field'] for item in data['responses']}
        
        for field in required_fields:
            if field.id not in submitted_fields:
                raise serializers.ValidationError(f"Field '{field.label}' is required")
        
        return data

class QRCodeSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source='event.title', read_only=True)
    
    class Meta:
        model = QRCode
        fields = ['id', 'event', 'event_title', 'code', 'scanned_at', 'created_at']

class PaymentProofSerializer(serializers.ModelSerializer):
    organizer_name = serializers.CharField(source='organizer.username', read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True)
    
    class Meta:
        model = PaymentProof
        fields = ['id', 'event', 'event_title', 'organizer', 'organizer_name', 
                  'amount', 'file', 'status', 'admin_notes', 'uploaded_at', 'processed_at']
        read_only_fields = ['organizer', 'status', 'uploaded_at', 'processed_at']

class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = ['id', 'amount', 'type', 'status', 'description', 'created_at']

class WithdrawRequestSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=100)
    payment_method = serializers.ChoiceField(choices=['baridi', 'ccp'])
    account_details = serializers.CharField(max_length=255)

class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.username', read_only=True)
    
    class Meta:
        model = Message
        fields = ['id', 'sender', 'sender_name', 'content', 'file', 'sent_at', 'is_read', 'read_at']
        read_only_fields = ['sender', 'sent_at', 'is_read', 'read_at']

class ConversationSerializer(serializers.ModelSerializer):
    participants = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Conversation
        fields = ['id', 'type', 'event', 'participants', 'last_message', 
                  'unread_count', 'created_at', 'updated_at']
    
    def get_participants(self, obj):
        participants = obj.participants.all()
        return [
            {
                'id': p.user.id,
                'username': p.user.username,
                'avatar': p.user.avatar.url if p.user.avatar else None
            }
            for p in participants
        ]
    
    def get_last_message(self, obj):
        last_msg = obj.messages.order_by('-sent_at').first()
        if last_msg:
            return MessageSerializer(last_msg).data
        return None
    
    def get_unread_count(self, obj):
        user = self.context['request'].user
        participant = obj.participants.filter(user=user).first()
        if participant:
            return obj.messages.filter(
                sent_at__gt=participant.last_read_at,
                is_read=False
            ).exclude(sender=user).count()
        return 0

class CertificateTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CertificateTemplate
        fields = ['id', 'name', 'html_template', 'thumbnail', 'is_active']

class GeneratedCertificateSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source='event.title', read_only=True)
    template_name = serializers.CharField(source='template.name', read_only=True)
    
    class Meta:
        model = GeneratedCertificate
        fields = ['id', 'event', 'event_title', 'response', 'template', 
                  'template_name', 'certificate_data', 'pdf_file', 'created_at']

class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source='reviewer.username', read_only=True)
    reviewer_avatar = serializers.ImageField(source='reviewer.avatar', read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True)
    
    class Meta:
        model = Review
        fields = ['id', 'event', 'event_title', 'reviewer', 'reviewer_name', 
                  'reviewer_avatar', 'simpleuser', 'rating', 'comment', 
                  'is_helpful', 'created_at']
        read_only_fields = ['reviewer', 'is_helpful']

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'type', 'title', 'content', 'link', 'is_read', 'created_at']

class ReportSerializer(serializers.ModelSerializer):
    reporter_name = serializers.CharField(source='reporter.username', read_only=True)
    reported_user_name = serializers.CharField(source='reported_user.username', read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True)
    
    class Meta:
        model = Report
        fields = ['id', 'reporter', 'reporter_name', 'reported_user', 
                  'reported_user_name', 'event', 'event_title', 'reason', 
                  'description', 'status', 'created_at']
        read_only_fields = ['reporter', 'status', 'created_at']

class AdminStatsSerializer(serializers.Serializer):
    total_users = serializers.IntegerField()
    total_organizers = serializers.IntegerField()
    total_simpleusers = serializers.IntegerField()
    total_events = serializers.IntegerField()
    pending_events = serializers.IntegerField()
    active_events = serializers.IntegerField()
    total_transactions = serializers.IntegerField()
    total_revenue = serializers.DecimalField(max_digits=10, decimal_places=2)
    pending_payment_proofs = serializers.IntegerField()
    pending_reports = serializers.IntegerField()
```

## 6. أمثلة على الـ Views

```python
# app/views.py
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.decorators import action
from django.db.models import Q, Count, Sum
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
import stripe

from .models import *
from .serializers import *
from .permissions import *
from .services.token_service import generate_qr_code
from .services.email_service import send_notification_email

# ==================== AUTH VIEWS ====================
class RegisterView(generics.CreateAPIView):
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]
    
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Send verification email
        # send_verification_email(user)
        
        return Response({
            'user': UserProfileSerializer(user).data,
            'message': 'User created successfully'
        }, status=status.HTTP_201_CREATED)

class LoginView(generics.GenericAPIView):
    serializer_class = UserLoginSerializer
    permission_classes = [permissions.AllowAny]
    
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        
        # Generate JWT token
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': UserProfileSerializer(user).data
        })

# ==================== USER VIEWS ====================
class UserProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user

class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)
    
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.read_at = timezone.now()
        notification.save()
        return Response({'status': 'marked as read'})
    
    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        self.get_queryset().update(is_read=True, read_at=timezone.now())
        return Response({'status': 'all marked as read'})

# ==================== simpleuser VIEWS ====================
class simpleuserListView(generics.ListAPIView):
    serializer_class = simpleuserListSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        queryset = User.objects.filter(role=User.Role.simpleuser, is_active=True)
        
        # Filter by service
        service_id = self.request.query_params.get('service')
        if service_id:
            queryset = queryset.filter(simpleuserservice__service_id=service_id, 
                                       simpleuserservice__is_active=True).distinct()
        
        # Filter by availability
        available = self.request.query_params.get('available')
        if available == 'true':
            queryset = queryset.filter(simpleuser_profile__is_available=True)
        
        # Search by name
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(username__icontains=search) | 
                Q(bio__icontains=search)
            )
        
        return queryset

class simpleuserDetailView(generics.RetrieveAPIView):
    serializer_class = simpleuserListSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = User.objects.filter(role=User.Role.simpleuser)

class PortfolioViewSet(viewsets.ModelViewSet):
    serializer_class = PortfolioItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.simpleuser:
            return PortfolioItem.objects.filter(simpleuser=user)
        return PortfolioItem.objects.all()
    
    def perform_create(self, serializer):
        serializer.save(simpleuser=self.request.user)
    
    @action(detail=True, methods=['post'])
    def upload_image(self, request, pk=None):
        portfolio = self.get_object()
        image_file = request.FILES.get('image')
        
        if not image_file:
            return Response({'error': 'No image provided'}, status=status.HTTP_400_BAD_REQUEST)
        
        image = PortfolioImage.objects.create(
            portfolio_item=portfolio,
            image=image_file,
            order_index=portfolio.images.count()
        )
        
        return Response(PortfolioImageSerializer(image).data, status=status.HTTP_201_CREATED)

class simpleuserEarningsView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated, Issimpleuser]
    
    def get(self, request):
        user = request.user
        wallet = user.wallet
        
        # Get earnings from event_simpleusers
        completed_events = Eventsimpleuser.objects.filter(
            simpleuser=user,
            status=Eventsimpleuser.Status.WORKED,
            is_paid=True
        )
        
        total_earned = completed_events.aggregate(Sum('payment_amount'))['payment_amount__sum'] or 0
        
        pending_events = Eventsimpleuser.objects.filter(
            simpleuser=user,
            status=Eventsimpleuser.Status.ACCEPTED,
            is_paid=False
        )
        
        pending_amount = pending_events.aggregate(Sum('payment_amount'))['payment_amount__sum'] or 0
        
        # Get transaction history
        transactions = Transaction.objects.filter(wallet=wallet)[:20]
        
        return Response({
            'balance': wallet.balance,
            'total_earned': total_earned,
            'pending_amount': pending_amount,
            'withdrawn': wallet.total_withdrawn,
            'transactions': TransactionSerializer(transactions, many=True).data
        })

# ==================== EVENT VIEWS ====================
class EventViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action == 'create':
            return EventCreateSerializer
        return EventSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role == User.Role.ADMIN:
            return Event.objects.all()
        elif user.role == User.Role.ORGANIZER:
            return Event.objects.filter(organizer=user)
        elif user.role == User.Role.simpleuser:
            # simpleusers see events they're involved in
            event_ids = Eventsimpleuser.objects.filter(simpleuser=user).values_list('event_id', flat=True)
            return Event.objects.filter(id__in=event_ids)
        
        return Event.objects.none()
    
    @action(detail=True, methods=['post'])
    def add_requirements(self, request, pk=None):
        event = self.get_object()
        
        if event.organizer != request.user:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        
        serializer = RequirementSerializer(data=request.data, many=True)
        serializer.is_valid(raise_exception=True)
        
        requirements = []
        for req_data in serializer.validated_data:
            req = Requirement.objects.create(event=event, **req_data)
            requirements.append(req)
        
        return Response(RequirementSerializer(requirements, many=True).data, 
                       status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def invite_simpleuser(self, request, pk=None):
        event = self.get_object()
        
        if event.organizer != request.user:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        
        simpleuser_id = request.data.get('simpleuser_id')
        service_id = request.data.get('service_id')
        
        try:
            simpleuser = User.objects.get(id=simpleuser_id, role=User.Role.simpleuser)
            service = Service.objects.get(id=service_id)
            
            # Check if already invited
            existing = Eventsimpleuser.objects.filter(event=event, simpleuser=simpleuser, service=service)
            if existing.exists():
                return Response({'error': 'simpleuser already invited for this service'}, 
                              status=status.HTTP_400_BAD_REQUEST)
            
            event_simpleuser = Eventsimpleuser.objects.create(
                event=event,
                simpleuser=simpleuser,
                service=service,
                status=Eventsimpleuser.Status.INVITED
            )
            
            # Create notification
            Notification.objects.create(
                user=simpleuser,
                type=Notification.Type.EVENT,
                title=f"New invitation: {event.title}",
                content=f"You've been invited to provide {service.name} for {event.title}",
                link=f"/events/{event.id}"
            )
            
            # Send email
            # send_invitation_email(simpleuser.email, event)
            
            return Response(EventsimpleuserSerializer(event_simpleuser).data, 
                          status=status.HTTP_201_CREATED)
            
        except User.DoesNotExist:
            return Response({'error': 'simpleuser not found'}, status=status.HTTP_404_NOT_FOUND)
        except Service.DoesNotExist:
            return Response({'error': 'Service not found'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=True, methods=['post'])
    def respond_invitation(self, request, pk=None):
        event = self.get_object()
        
        if request.user.role != User.Role.simpleuser:
            return Response({'error': 'Only simpleusers can respond to invitations'}, 
                          status=status.HTTP_403_FORBIDDEN)
        
        service_id = request.data.get('service_id')
        response_status = request.data.get('status')
        
        if response_status not in ['accepted', 'declined']:
            return Response({'error': 'Invalid status'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            event_simpleuser = Eventsimpleuser.objects.get(
                event=event,
                simpleuser=request.user,
                service_id=service_id,
                status=Eventsimpleuser.Status.INVITED
            )
            
            event_simpleuser.status = Eventsimpleuser.Status.ACCEPTED if response_status == 'accepted' else Eventsimpleuser.Status.DECLINED
            event_simpleuser.responded_at = timezone.now()
            event_simpleuser.save()
            
            # Notify organizer
            Notification.objects.create(
                user=event.organizer,
                type=Notification.Type.EVENT,
                title=f"{request.user.username} {response_status} your invitation",
                content=f"simpleuser {response_status} invitation for {event.title}",
                link=f"/events/{event.id}"
            )
            
            return Response(EventsimpleuserSerializer(event_simpleuser).data)
            
        except Eventsimpleuser.DoesNotExist:
            return Response({'error': 'Invitation not found'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=True, methods=['get'])
    def qr_code(self, request, pk=None):
        event = self.get_object()
        
        # Generate unique QR code for event
        qr_code, created = QRCode.objects.get_or_create(event=event)
        
        # Generate QR image
        qr_image = generate_qr_code(qr_code.code)
        
        return Response({
            'code': qr_code.code,
            'qr_image': qr_image,
            'created_at': qr_code.created_at
        })

# ==================== FORM VIEWS ====================
class FormViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action == 'create':
            return FormCreateSerializer
        return FormSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role == User.Role.ADMIN:
            return Form.objects.all()
        elif user.role == User.Role.ORGANIZER:
            return Form.objects.filter(event__organizer=user)
        
        return Form.objects.filter(event__event_simpleusers__simpleuser=user).distinct()
    
    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        form = self.get_object()
        
        if not form.is_active:
            return Response({'error': 'Form is not active'}, status=status.HTTP_400_BAD_REQUEST)
        
        if form.max_responses and form.responses.count() >= form.max_responses:
            return Response({'error': 'Maximum responses reached'}, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = FormSubmitSerializer(data=request.data, context={'form': form})
        serializer.is_valid(raise_exception=True)
        
        # Create response
        response = FormResponse.objects.create(
            form=form,
            respondent_name=serializer.validated_data['respondent_name'],
            respondent_email=serializer.validated_data['respondent_email']
        )
        
        # Create response data
        for item in serializer.validated_data['responses']:
            FormResponseData.objects.create(
                response=response,
                field_id=item['field'],
                value=item['value']
            )
        
        # Generate QR code
        QRCode.objects.create(event=form.event, response=response)
        
        # Update event attendee count
        form.event.current_attendees += 1
        form.event.save()
        
        return Response({'message': 'Response submitted successfully', 'response_id': response.id}, 
                       status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['get'])
    def responses(self, request, pk=None):
        form = self.get_object()
        
        # Check permission
        if request.user.role != User.Role.ADMIN and request.user != form.event.organizer:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        
        responses = form.responses.all()
        serializer = FormResponseSerializer(responses, many=True)
        
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def export_csv(self, request, pk=None):
        form = self.get_object()
        
        # Check permission
        if request.user.role != User.Role.ADMIN and request.user != form.event.organizer:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        
        import csv
        from django.http import HttpResponse
        
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="{form.title}_responses.csv"'
        
        writer = csv.writer(response)
        
        # Get all fields
        fields = form.fields.all()
        headers = ['Response ID', 'Name', 'Email', 'Submitted At'] + [f.label for f in fields]
        writer.writerow(headers)
        
        # Write data
        for resp in form.responses.all():
            row = [
                resp.id,
                resp.respondent_name,
                resp.respondent_email,
                resp.submitted_at
            ]
            
            # Get values for each field
            for field in fields:
                value_obj = resp.data.filter(field=field).first()
                row.append(value_obj.value if value_obj else '')
            
            writer.writerow(row)
        
        return response

# ==================== PAYMENT VIEWS ====================
class PaymentView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['post'])
    def create_payment_intent(self, request):
        amount = request.data.get('amount')
        
        try:
            stripe.api_key = settings.STRIPE_SECRET_KEY
            intent = stripe.PaymentIntent.create(
                amount=int(float(amount) * 100),  # Convert to cents
                currency='usd',
                metadata={'user_id': request.user.id}
            )
            
            return Response({'clientSecret': intent.client_secret})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class PaymentProofViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentProofSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role == User.Role.ADMIN:
            return PaymentProof.objects.all()
        elif user.role == User.Role.ORGANIZER:
            return PaymentProof.objects.filter(organizer=user)
        
        return PaymentProof.objects.none()
    
    def perform_create(self, serializer):
        serializer.save(organizer=self.request.user)
    
    @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
    def approve(self, request, pk=None):
        proof = self.get_object()
        
        proof.status = PaymentProof.Status.APPROVED
        proof.processed_at = timezone.now()
        proof.processed_by = request.user
        proof.save()
        
        # Add coins to wallet
        wallet = proof.organizer.wallet
        wallet.balance += proof.amount
        wallet.save()
        
        # Create transaction
        Transaction.objects.create(
            wallet=wallet,
            amount=proof.amount,
            type=Transaction.TransactionType.DEPOSIT,
            status=Transaction.Status.COMPLETED,
            description=f"Payment approved for {proof.event.title}",
            reference_id=proof.id,
            reference_type='payment_proof'
        )
        
        # Notify user
        Notification.objects.create(
            user=proof.organizer,
            type=Notification.Type.PAYMENT,
            title="Payment Approved",
            content=f"Your payment of {proof.amount} has been approved",
            link="/payments"
        )
        
        return Response({'status': 'approved'})
    
    @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
    def reject(self, request, pk=None):
        proof = self.get_object()
        
        proof.status = PaymentProof.Status.REJECTED
        proof.processed_at = timezone.now()
        proof.processed_by = request.user
        proof.admin_notes = request.data.get('notes', '')
        proof.save()
        
        # Notify user
        Notification.objects.create(
            user=proof.organizer,
            type=Notification.Type.PAYMENT,
            title="Payment Rejected",
            content=f"Your payment of {proof.amount} has been rejected. Reason: {proof.admin_notes}",
            link="/payments"
        )
        
        return Response({'status': 'rejected'})

class WithdrawView(generics.GenericAPIView):
    serializer_class = WithdrawRequestSerializer
    permission_classes = [permissions.IsAuthenticated, Issimpleuser]
    
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = request.user
        wallet = user.wallet
        amount = serializer.validated_data['amount']
        
        if wallet.balance < amount:
            return Response({'error': 'Insufficient balance'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Create withdrawal transaction
        transaction = Transaction.objects.create(
            wallet=wallet,
            amount=-amount,
            type=Transaction.TransactionType.WITHDRAWAL,
            status=Transaction.Status.PENDING,
            description=f"Withdrawal via {serializer.validated_data['payment_method']}",
            metadata=serializer.validated_data
        )
        
        # Update wallet
        wallet.balance -= amount
        wallet.pending_balance += amount
        wallet.save()
        
        # Notify admin
        Notification.objects.create(
            user=User.objects.filter(role=User.Role.ADMIN).first(),
            type=Notification.Type.PAYMENT,
            title="Withdrawal Request",
            content=f"{user.username} requested withdrawal of {amount}",
            link=f"/admin/withdrawals/{transaction.id}"
        )
        
        return Response({
            'message': 'Withdrawal request submitted',
            'transaction_id': transaction.id
        })

# ==================== CHAT VIEWS ====================
class ConversationViewSet(viewsets.ModelViewSet):
    serializer_class = ConversationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Conversation.objects.filter(participants__user=self.request.user)
    
    def perform_create(self, serializer):
        conversation = serializer.save()
        ConversationParticipant.objects.create(
            conversation=conversation,
            user=self.request.user
        )
    
    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        conversation = self.get_object()
        
        # Update last_read
        participant = conversation.participants.filter(user=request.user).first()
        if participant:
            participant.last_read_at = timezone.now()
            participant.save()
        
        # Mark messages as read
        conversation.messages.filter(
            sender__ne=request.user,
            is_read=False
        ).update(is_read=True, read_at=timezone.now())
        
        messages = conversation.messages.all()
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def send_message(self, request, pk=None):
        conversation = self.get_object()
        
        content = request.data.get('content')
        file = request.FILES.get('file')
        
        if not content and not file:
            return Response({'error': 'Message content or file required'}, 
                          status=status.HTTP_400_BAD_REQUEST)
        
        message = Message.objects.create(
            conversation=conversation,
            sender=request.user,
            content=content or '',
            file=file
        )
        
        # Notify other participants
        other_participants = conversation.participants.exclude(user=request.user)
        for participant in other_participants:
            Notification.objects.create(
                user=participant.user,
                type=Notification.Type.CHAT,
                title=f"New message from {request.user.username}",
                content=content[:50] + '...' if content else "Sent a file",
                link=f"/chat/{conversation.id}"
            )
        
        return Response(MessageSerializer(message).data, status=status.HTTP_201_CREATED)

# ==================== CERTIFICATE VIEWS ====================
class CertificateTemplateViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = CertificateTemplate.objects.filter(is_active=True)
    serializer_class = CertificateTemplateSerializer
    permission_classes = [permissions.IsAuthenticated]

class CertificateViewSet(viewsets.ModelViewSet):
    serializer_class = GeneratedCertificateSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.ADMIN:
            return GeneratedCertificate.objects.all()
        return GeneratedCertificate.objects.filter(event__organizer=user)
    
    @action(detail=False, methods=['post'])
    def generate(self, request):
        event_id = request.data.get('event_id')
        template_id = request.data.get('template_id')
        certificate_data = request.data.get('data', {})
        
        try:
            event = Event.objects.get(id=event_id)
            template = CertificateTemplate.objects.get(id=template_id)
            
            # Generate PDF (implementation in utils)
            from .utils import generate_certificate_pdf
            pdf_file = generate_certificate_pdf(template, certificate_data)
            
            certificate = GeneratedCertificate.objects.create(
                event=event,
                template=template,
                certificate_data=certificate_data,
                pdf_file=pdf_file
            )
            
            return Response(GeneratedCertificateSerializer(certificate).data, 
                          status=status.HTTP_201_CREATED)
            
        except Event.DoesNotExist:
            return Response({'error': 'Event not found'}, status=status.HTTP_404_NOT_FOUND)
        except CertificateTemplate.DoesNotExist:
            return Response({'error': 'Template not found'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        certificate = self.get_object()
        
        from django.http import FileResponse
        return FileResponse(certificate.pdf_file, as_attachment=True, 
                          filename=f"certificate_{certificate.id}.pdf")

# ==================== ADMIN VIEWS ====================
class AdminStatsView(generics.GenericAPIView):
    permission_classes = [IsAdmin]
    
    def get(self, request):
        total_users = User.objects.count()
        total_organizers = User.objects.filter(role=User.Role.ORGANIZER).count()
        total_simpleusers = User.objects.filter(role=User.Role.simpleuser).count()
        total_events = Event.objects.count()
        pending_events = Event.objects.filter(status=Event.Status.PENDING).count()
        active_events = Event.objects.filter(status=Event.Status.IN_PROGRESS).count()
        total_transactions = Transaction.objects.count()
        total_revenue = Transaction.objects.filter(
            type=Transaction.TransactionType.PLATFORM_FEE,
            status=Transaction.Status.COMPLETED
        ).aggregate(Sum('amount'))['amount__sum'] or 0
        pending_payment_proofs = PaymentProof.objects.filter(status=PaymentProof.Status.PENDING).count()
        pending_reports = Report.objects.filter(status=Report.Status.OPEN).count()
        
        data = {
            'total_users': total_users,
            'total_organizers': total_organizers,
            'total_simpleusers': total_simpleusers,
            'total_events': total_events,
            'pending_events': pending_events,
            'active_events': active_events,
            'total_transactions': total_transactions,
            'total_revenue': total_revenue,
            'pending_payment_proofs': pending_payment_proofs,
            'pending_reports': pending_reports,
        }
        
        serializer = AdminStatsSerializer(data)
        return Response(serializer.data)

class AdminUserViewSet(viewsets.ModelViewSet):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAdmin]
    queryset = User.objects.all()
    
    @action(detail=True, methods=['post'])
    def verify_simpleuser(self, request, pk=None):
        user = self.get_object()
        
        if user.role != User.Role.simpleuser:
            return Response({'error': 'User is not a simpleuser'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            profile = user.simpleuser_profile
            profile.verified = True
            profile.verified_at = timezone.now()
            profile.save()
            
            # Notify simpleuser
            Notification.objects.create(
                user=user,
                type=Notification.Type.SYSTEM,
                title="Account Verified",
                content="Your simpleuser account has been verified. You can now receive job offers.",
                link="/profile"
            )
            
            return Response({'status': 'verified'})
        except simpleuserProfile.DoesNotExist:
            return Response({'error': 'simpleuser profile not found'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        user.is_active = not user.is_active
        user.save()
        
        return Response({'is_active': user.is_active})
```

## 7. الـ Permissions المخصصة

```python
# app/permissions.py
from rest_framework import permissions

class IsOrganizer(permissions.BasePermission):
    """
    يسمح فقط للمنظمين (Organizers)
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'organizer'

class Issimpleuser(permissions.BasePermission):
    """
    يسمح فقط للمنظمين (simpleusers)
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'simpleuser'

class IsAdmin(permissions.BasePermission):
    """
    يسمح فقط للمشرفين (Admins)
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'

class IsOwnerOrAdmin(permissions.BasePermission):
    """
    يسمح للمالك أو المشرف
    """
    def has_object_permission(self, request, view, obj):
        if request.user.role == 'admin':
            return True
        
        # Check if user is owner (varies by model)
        if hasattr(obj, 'organizer'):
            return obj.organizer == request.user
        elif hasattr(obj, 'user'):
            return obj.user == request.user
        elif hasattr(obj, 'simpleuser'):
            return obj.simpleuser == request.user
        
        return False

class CanManageEvent(permissions.BasePermission):
    """
    يسمح للمنظم الذي أنشأ الفعالية أو المشرف
    """
    def has_object_permission(self, request, view, obj):
        if request.user.role == 'admin':
            return True
        
        return obj.organizer == request.user

class CanRespondToInvitation(permissions.BasePermission):
    """
    يسمح للمنظمين (simpleusers) بالرد على الدعوات الخاصة بهم
    """
    def has_object_permission(self, request, view, obj):
        return obj.simpleuser == request.user
```

## 8. خدمات إضافية (Services)

```python
# app/services/token_service.py
import jwt
import qrcode
import io
import base64
from django.conf import settings
from datetime import datetime, timedelta

def generate_jwt_token(user):
    """توليد JWT token للمستخدم"""
    payload = {
        'user_id': user.id,
        'email': user.email,
        'role': user.role,
        'exp': datetime.utcnow() + timedelta(days=7),
        'iat': datetime.utcnow()
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm='HS256')

def generate_qr_code(data):
    """توليد QR code"""
    qr = qrcode.QRCode(
        version=1,
        box_size=10,
        border=5
    )
    qr.add_data(data)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    img_str = base64.b64encode(buffer.getvalue()).decode()
    
    return f"data:image/png;base64,{img_str}"

# app/services/email_service.py
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings

def send_verification_email(user, token):
    """إرسال بريد تأكيد الحساب"""
    context = {
        'user': user,
        'verification_link': f"{settings.FRONTEND_URL}/verify-email?token={token}"
    }
    
    html_message = render_to_string('emails/verification.html', context)
    
    send_mail(
        subject='Verify your email - Event Pro',
        message='Please verify your email address.',
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        html_message=html_message,
        fail_silently=False
    )

def send_invitation_email(simpleuser_email, event, organizer):
    """إرسال دعوة لمنظم"""
    context = {
        'event': event,
        'organizer': organizer,
        'accept_link': f"{settings.FRONTEND_URL}/events/{event.id}/invitation?response=accept",
        'decline_link': f"{settings.FRONTEND_URL}/events/{event.id}/invitation?response=decline"
    }
    
    html_message = render_to_string('emails/invitation.html', context)
    
    send_mail(
        subject=f"Event Invitation: {event.title}",
        message=f"You've been invited to {event.title}",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[simpleuser_email],
        html_message=html_message,
        fail_silently=False
    )

def send_payment_notification(user, amount, type):
    """إرسال إشعار دفع"""
    context = {
        'user': user,
        'amount': amount,
        'type': type,
        'link': f"{settings.FRONTEND_URL}/payments"
    }
    
    html_message = render_to_string('emails/payment_notification.html', context)
    
    send_mail(
        subject=f"Payment {type} - Event Pro",
        message=f"Your payment of {amount} has been {type}.",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        html_message=html_message,
        fail_silently=False
    )

# app/services/auth_service.py
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken

def login_user(email, password):
    """تسجيل دخول المستخدم وإرجاع JWT tokens"""
    user = authenticate(email=email, password=password)
    
    if user:
        refresh = RefreshToken.for_user(user)
        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': {
                'id': user.id,
                'email': user.email,
                'role': user.role,
                'is_verified': user.is_verified
            }
        }
    return None

def register_user(data):
    """تسجيل مستخدم جديد"""
    from ..models import User, Wallet, simpleuserProfile
    
    user = User.objects.create_user(
        email=data['email'],
        username=data.get('username', data['email']),
        password=data['password'],
        role=data.get('role', 'organizer'),
        phone=data.get('phone', ''),
        bio=data.get('bio', '')
    )
    
    # Create wallet
    Wallet.objects.create(user=user)
    
    # Create simpleuser profile if needed
    if user.role == 'simpleuser':
        simpleuserProfile.objects.create(user=user)
    
    return user
```

## 9. إعدادات Django الأساسية

```python
# eventpro/settings.py
import os
from pathlib import Path
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY', 'your-secret-key-here')

DEBUG = True

ALLOWED_HOSTS = ['localhost', '127.0.0.1', '.yourdomain.com']

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    
    # Third party apps
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'channels',
    'django_filters',
    'storages',  # For S3 or cloud storage
    
    # Local apps
    'app',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'eventpro.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'eventpro.wsgi.application'
ASGI_APPLICATION = 'eventpro.asgi.application'

# Database
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.environ.get('DB_NAME', 'eventpro'),
        'USER': os.environ.get('DB_USER', 'postgres'),
        'PASSWORD': os.environ.get('DB_PASSWORD', 'password'),
        'HOST': os.environ.get('DB_HOST', 'localhost'),
        'PORT': os.environ.get('DB_PORT', '5432'),
    }
}

# Custom user model
AUTH_USER_MODEL = 'app.User'

# Authentication backends
AUTHENTICATION_BACKENDS = [
    'django.contrib.auth.backends.ModelBackend',
]

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Africa/Algiers'
USE_I18N = True
USE_TZ = True

# Static files
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'static'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# REST Framework settings
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
}

# JWT Settings
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# CORS settings
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://yourdomain.com",
]
CORS_ALLOW_CREDENTIALS = True

# Channel layers (for WebSockets)
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            'hosts': [('127.0.0.1', 6379)],
        },
    },
}

# Email settings
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = os.environ.get('EMAIL_HOST', 'smtp.gmail.com')
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', 587))
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
DEFAULT_FROM_EMAIL = 'Event Pro <noreply@eventpro.com>'

# Stripe settings
STRIPE_PUBLIC_KEY = os.environ.get('STRIPE_PUBLIC_KEY', '')
STRIPE_SECRET_KEY = os.environ.get('STRIPE_SECRET_KEY', '')

# Frontend URL
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')

# Logging
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '{levelname} {asctime} {module} {process:d} {thread:d} {message}',
            'style': '{',
        },
    },
    'handlers': {
        'file': {
            'level': 'INFO',
            'class': 'logging.FileHandler',
            'filename': BASE_DIR / 'logs' / 'eventpro.log',
            'formatter': 'verbose',
        },
    },
    'loggers': {
        'django': {
            'handlers': ['file'],
            'level': 'INFO',
            'propagate': True,
        },
        'app': {
            'handlers': ['file'],
            'level': 'INFO',
            'propagate': True,
        },
    },
}
```

## 10. الـ URLs الرئيسية

```python
# eventpro/urls.py
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('app.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# app/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'events', views.EventViewSet, basename='event')
router.register(r'forms', views.FormViewSet, basename='form')
router.register(r'conversations', views.ConversationViewSet, basename='conversation')
router.register(r'portfolio', views.PortfolioViewSet, basename='portfolio')
router.register(r'notifications', views.NotificationViewSet, basename='notification')
router.register(r'certificates', views.CertificateViewSet, basename='certificate')
router.register(r'certificate-templates', views.CertificateTemplateViewSet, basename='certificate-template')
router.register(r'payment-proofs', views.PaymentProofViewSet, basename='payment-proof')

urlpatterns = [
    # Auth
    path('auth/register/', views.RegisterView.as_view(), name='register'),
    path('auth/login/', views.LoginView.as_view(), name='login'),
    
    # Users
    path('users/profile/', views.UserProfileView.as_view(), name='user-profile'),
    path('users/wallet/', views.WalletView.as_view(), name='wallet'),
    
    # simpleusers
    path('simpleusers/', views.simpleuserListView.as_view(), name='simpleuser-list'),
    path('simpleusers/<int:pk>/', views.simpleuserDetailView.as_view(), name='simpleuser-detail'),
    path('simpleusers/earnings/', views.simpleuserEarningsView.as_view(), name='simpleuser-earnings'),
    
    # Payments
    path('payments/create-intent/', views.PaymentView.as_view(), name='create-payment-intent'),
    path('payments/withdraw/', views.WithdrawView.as_view(), name='withdraw'),
    
    # Admin
    path('admin/stats/', views.AdminStatsView.as_view(), name='admin-stats'),
    path('admin/users/', views.AdminUserViewSet.as_view({'get': 'list'}), name='admin-users'),
    path('admin/users/<int:pk>/verify/', views.AdminUserViewSet.as_view({'post': 'verify_simpleuser'}), name='admin-verify-simpleuser'),
    path('admin/users/<int:pk>/toggle/', views.AdminUserViewSet.as_view({'post': 'toggle_active'}), name='admin-toggle-user'),
    
    # Services
    path('services/', views.ServiceListView.as_view(), name='service-list'),
    
    # Include router URLs
    path('', include(router.urls)),
]
```

## 11. WebSocket Consumers (للمحادثات الفورية)

```python
# app/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import AccessToken
from .models import Conversation, Message, User, Notification

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.conversation_id = self.scope['url_route']['kwargs']['conversation_id']
        self.conversation_group_name = f'chat_{self.conversation_id}'
        
        # Authenticate user
        user = await self.get_user()
        if not user or user.is_anonymous:
            await self.close()
            return
        
        self.user = user
        
        # Check if user is participant
        is_participant = await self.is_participant()
        if not is_participant:
            await self.close()
            return
        
        # Join room group
        await self.channel_layer.group_add(
            self.conversation_group_name,
            self.channel_name
        )
        
        await self.accept()
    
    async def disconnect(self, close_code):
        # Leave room group
        await self.channel_layer.group_discard(
            self.conversation_group_name,
            self.channel_name
        )
    
    async def receive(self, text_data):
        text_data_json = json.loads(text_data)
        message_type = text_data_json.get('type', 'message')
        
        if message_type == 'message':
            content = text_data_json['content']
            
            # Save message to database
            message = await self.save_message(content)
            
            # Send message to room group
            await self.channel_layer.group_send(
                self.conversation_group_name,
                {
                    'type': 'chat_message',
                    'message': {
                        'id': message.id,
                        'sender': self.user.username,
                        'sender_id': self.user.id,
                        'content': content,
                        'sent_at': str(message.sent_at),
                        'is_read': False
                    }
                }
            )
            
            # Notify other participants
            await self.notify_participants(content)
        
        elif message_type == 'typing':
            await self.channel_layer.group_send(
                self.conversation_group_name,
                {
                    'type': 'typing_indicator',
                    'user': self.user.username,
                    'is_typing': text_data_json['is_typing']
                }
            )
    
    async def chat_message(self, event):
        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'message',
            'message': event['message']
        }))
    
    async def typing_indicator(self, event):
        await self.send(text_data=json.dumps({
            'type': 'typing',
            'user': event['user'],
            'is_typing': event['is_typing']
        }))
    
    @database_sync_to_async
    def get_user(self):
        token_key = self.scope['query_string'].decode().split('token=')[-1]
        try:
            access_token = AccessToken(token_key)
            user = User.objects.get(id=access_token['user_id'])
            return user
        except:
            return AnonymousUser()
    
    @database_sync_to_async
    def is_participant(self):
        return Conversation.objects.filter(
            id=self.conversation_id,
            participants__user=self.user
        ).exists()
    
    @database_sync_to_async
    def save_message(self, content):
        conversation = Conversation.objects.get(id=self.conversation_id)
        message = Message.objects.create(
            conversation=conversation,
            sender=self.user,
            content=content
        )
        return message
    
    @database_sync_to_async
    def notify_participants(self, content):
        conversation = Conversation.objects.get(id=self.conversation_id)
        participants = conversation.participants.exclude(user=self.user)
        
        for participant in participants:
            Notification.objects.create(
                user=participant.user,
                type='chat',
                title=f"New message from {self.user.username}",
                content=content[:50] + '...' if len(content) > 50 else content,
                link=f"/chat/{self.conversation_id}"
            )

# app/routing.py
from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'ws/chat/(?P<conversation_id>\d+)/$', consumers.ChatConsumer.as_asgi()),
]
```

## 12. الإشارات (Signals) للمهام التلقائية

```python
# app/signals.py
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.core.mail import send_mail
from django.conf import settings
from .models import User, Wallet, simpleuserProfile, Eventsimpleuser, Notification

@receiver(post_save, sender=User)
def create_user_wallet(sender, instance, created, **kwargs):
    """إنشاء محفظة عند إنشاء مستخدم جديد"""
    if created:
        Wallet.objects.create(user=instance)

@receiver(post_save, sender=User)
def create_simpleuser_profile(sender, instance, created, **kwargs):
    """إنشاء ملف منظم إذا كان الدور simpleuser"""
    if created and instance.role == User.Role.simpleuser:
        simpleuserProfile.objects.create(user=instance)

@receiver(post_save, sender=Eventsimpleuser)
def update_simpleuser_stats(sender, instance, **kwargs):
    """تحديث إحصائيات المنظم عند تغيير حالة مشاركته"""
    if instance.status == Eventsimpleuser.Status.WORKED and instance.is_paid:
        simpleuser_profile = instance.simpleuser.simpleuser_profile
        simpleuser_profile.total_events += 1
        simpleuser_profile.save()
        
        # Update rating
        if instance.organizer_rating:
            reviews = Eventsimpleuser.objects.filter(
                simpleuser=instance.simpleuser,
                organizer_rating__isnull=False
            ).exclude(organizer_rating=None)
            
            total_rating = reviews.aggregate(models.Sum('organizer_rating'))['organizer_rating__sum']
            count = reviews.count()
            
            if count > 0:
                simpleuser_profile.rating = total_rating / count
                simpleuser_profile.total_reviews = count
                simpleuser_profile.save()

@receiver(post_save, sender=Eventsimpleuser)
def notify_status_change(sender, instance, created, **kwargs):
    """إرسال إشعار عند تغيير حالة دعوة منظم"""
    if created:
        # New invitation created
        Notification.objects.create(
            user=instance.simpleuser,
            type='event',
            title=f"New invitation: {instance.event.title}",
            content=f"You've been invited to provide {instance.service.name}",
            link=f"/events/{instance.event.id}"
        )
    else:
        # Status changed
        if instance.status == Eventsimpleuser.Status.ACCEPTED:
            Notification.objects.create(
                user=instance.event.organizer,
                type='event',
                title="Invitation Accepted",
                content=f"{instance.simpleuser.username} accepted your invitation",
                link=f"/events/{instance.event.id}"
            )
        elif instance.status == Eventsimpleuser.Status.DECLINED:
            Notification.objects.create(
                user=instance.event.organizer,
                type='event',
                title="Invitation Declined",
                content=f"{instance.simpleuser.username} declined your invitation",
                link=f"/events/{instance.event.id}"
            )
```

## 13. المهام المجدولة (Celery Tasks)

```python
# app/tasks.py
from celery import shared_task
from django.core.mail import send_mass_mail
from django.utils import timezone
from datetime import timedelta
from .models import Event, Notification, User

@shared_task
def send_event_reminders():
    """إرسال تذكيرات بالفعاليات القادمة"""
    tomorrow = timezone.now() + timedelta(days=1)
    events = Event.objects.filter(
        start_date__date=tomorrow.date(),
        status=Event.Status.APPROVED
    )
    
    for event in events:
        # Notify organizer
        Notification.objects.create(
            user=event.organizer,
            type='event',
            title=f"Event Reminder: {event.title}",
            content=f"Your event is tomorrow at {event.start_date.strftime('%H:%M')}",
            link=f"/events/{event.id}"
        )
        
        # Notify simpleusers
        for ev in event.event_simpleusers.filter(status=Eventsimpleuser.Status.ACCEPTED):
            Notification.objects.create(
                user=ev.simpleuser,
                type='event',
                title=f"Event Reminder: {event.title}",
                content=f"Event {event.title} is tomorrow at {event.start_date.strftime('%H:%M')}",
                link=f"/events/{event.id}"
            )

@shared_task
def cleanup_expired_qr_codes():
    """تنظيف رموز QR منتهية الصلاحية"""
    from .models import QRCode
    # حذف رموز QR الأقدم من 30 يوماً
    expired = QRCode.objects.filter(created_at__lt=timezone.now() - timedelta(days=30))
    count = expired.count()
    expired.delete()
    return f"Deleted {count} expired QR codes"

@shared_task
def process_pending_withdrawals():
    """معالجة طلبات السحب المعلقة (محاكاة)"""
    from .models import Transaction
    pending = Transaction.objects.filter(
        type=Transaction.TransactionType.WITHDRAWAL,
        status=Transaction.Status.PENDING
    )
    
    for transaction in pending:
        # محاكاة معالجة الدفع
        transaction.status = Transaction.Status.COMPLETED
        transaction.save()
        
        wallet = transaction.wallet
        wallet.pending_balance -= abs(transaction.amount)
        wallet.total_withdrawn += abs(transaction.amount)
        wallet.save()
        
        # Notify user
        Notification.objects.create(
            user=wallet.user,
            type='payment',
            title="Withdrawal Completed",
            content=f"Your withdrawal of {abs(transaction.amount)} has been processed",
            link="/payments"
        )
    
    return f"Processed {pending.count()} withdrawals"

@shared_task
def mark_inactive_simpleusers():
    """تحديد المنظمين غير النشطين"""
    from .models import simpleuserProfile
    inactive_threshold = timezone.now() - timedelta(days=90)
    
    # منظمين لم يشاركوا في أي حدث منذ 90 يوماً
    from django.db.models import Max
    from .models import Eventsimpleuser
    
    simpleusers = simpleuserProfile.objects.filter(
        user__event_simpleusers__responded_at__lt=inactive_threshold
    ).distinct()
    
    for simpleuser in simpleusers:
        simpleuser.is_available = False
        simpleuser.save()
    
    return f"Marked {simpleusers.count()} simpleusers as inactive"
```

## 14. ملف requirements.txt

```
# requirements.txt
Django==4.2.0
djangorestframework==3.14.0
djangorestframework-simplejwt==5.2.2
django-cors-headers==3.14.0
django-filter==23.2
psycopg2-binary==2.9.6
celery==5.3.1
redis==4.5.4
channels==4.0.0
channels-redis==4.1.0
Pillow==9.5.0
django-storages==1.13.2
boto3==1.26.137
stripe==5.5.0
qrcode==7.4.2
gunicorn==20.1.0
python-dotenv==1.0.0
drf-yasg==1.21.5  # لإنشاء توثيق API
django-debug-toolbar==4.0.0
django-extensions==3.2.3
django-celery-beat==2.5.0
django-celery-results==2.4.0
django-ckeditor==6.5.1  # لتحرير قوالب الشهادات
django-import-export==3.2.0
django-countries==7.5
phonenumbers==8.13.10
django-phonenumber-field==7.1.0
```

## 15. ملاحظات وتحسينات مقترحة للواجهة الأمامية

بعد تحليل الواجهة الأمامية، لاحظت بعض النقاط التي قد تسبب مشاكل في التكامل مع الـ Backend:

### نقاط تحتاج إلى تعديل في الواجهة الأمامية:

1. **نظام الدفع**: 
   - الواجهة الحالية تعتمد فقط على رفع وصل الدفع
   - **اقتراح**: إضافة دعم لبوابات دفع حقيقية (Stripe, PayPal, CCP)

2. **البيانات الوهمية**:
   - معظم البيانات في ملفات `data.js` هي بيانات ثابتة
   - **اقتراح**: تعديل الكود لاستخدام API حقيقية

3. **معرفات المستخدمين**:
   - تستخدم أرقاماً ثابتة للمستخدمين (organiser.id = 1)
   - **اقتراح**: استخدام المعرفات من الـ Backend

4. **الصور**:
   - تستخدم روابط Unsplash ثابتة
   - **اقتراح**: رفع الصور إلى الخادم واستخدام الروابط المُرجعة من API

5. **التحقق من البيانات**:
   - لا يوجد تحقق كافٍ من صحة البيانات
   - **اقتراح**: إضافة validation قبل إرسال الطلبات

6. **معالجة الأخطاء**:
   - معالجة الأخطاء بسيطة جداً
   - **اقتراح**: تحسين معالجة الأخطاء وعرض رسائل مفهومة

### هيكلة الملفات المقترحة للواجهة الأمامية للتكامل مع Backend:

```
frontend/
├── api/
│   ├── auth.js          # دوال تسجيل الدخول والتسجيل
│   ├── events.js        # دوال الفعاليات
│   ├── simpleusers.js       # دوال المنظمين
│   ├── payments.js      # دوال الدفع
│   └── chat.js          # دوال المحادثة
├── config/
│   └── axios.js         # إعدادات Axios
├── utils/
│   ├── errorHandler.js  # معالجة الأخطاء
│   └── validators.js    # دوال التحقق
└── hooks/
    └── useApi.js        # هوك مخصص للـ API
```

## الخلاصة

هذا التصميم يقدم حلاً كاملاً ومتكاملاً لـ Backend منصة Event Pro مع:

1. **نماذج Django متكاملة** تغطي جميع كيانات النظام
2. **واجهات برمجة تطبيقات RESTful** لكل وظيفة
3. **نظام صلاحيات محكم** للأدوار الثلاثة
4. **محادثات فورية** باستخدام WebSockets
5. **نظام دفع متكامل** مع دعم بوابات الدفع ووصل الدفع
6. **معرض أعمال** للمنظمين
7. **نماذج ديناميكية** للتسجيل
8. **شهادات قابلة للتخصيص**
9. **إشعارات فورية** للمستخدمين
10. **سجل نشاطات** للمشرفين

النظام قابل للتوسع ويمكن إضافة المزيد من الميزات بسهولة مثل:
- دفع تلقائي للمنظمين بعد انتهاء الفعالية
- نظام تقييم متطور
- تحليلات متقدمة
- تكامل مع بوابات دفع محلية (Baridi, CCP)
- دعم العملات المتعددة