# views.py

from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework import viewsets
from rest_framework.response import Response
from django.contrib.auth import authenticate
from django.utils import timezone
from .models import *
from .serializers import *
from rest_framework.decorators import action
import secrets
import string
from datetime import timedelta
from django.template.loader import render_to_string
from django.core.mail import send_mail
from django.utils.html import strip_tags
from django.conf import settings

class AuthViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    email_verification_tokens = {}
    password_reset_tokens = {}
    
    # ==================== REGISTRATION WITH EMAIL VERIFICATION ====================
    
 # views.py - قم بتعديل register_request
    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def register_request(self, request):
        """
        Step 1: Request registration with email verification code
        """
        serializer = RegisterSerializer(data=request.data)
        
        if serializer.is_valid():
            email = serializer.validated_data['email']
            
            # Check if user already exists
            if User.objects.filter(email=email).exists():
                return Response({
                    'error': 'A user with this email already exists.'
                }, status=400)
            
            # Generate 6-digit verification code
            verification_code = ''.join(secrets.choice(string.digits) for _ in range(6))
            
            # Store user data temporarily
            expiration_time = timezone.now() + timedelta(minutes=15)
            self.email_verification_tokens[email] = {
                'code': verification_code,
                'expires': expiration_time,
                'user_data': serializer.validated_data
            }
            
            # ========== إضافة استدعاء إرسال البريد ==========
            try:
                self.send_verification_email(email, verification_code)
                print(f" email sent to {email}")
            except Exception as e:
                print(f"Failed to send email: {e}")
            
            return Response({
                'message': 'Verification code sent to email',
                'email': email,
                'dev_code': verification_code  # Remove in production
            }, status=200)
        
        return Response(serializer.errors, status=400)


    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def register_verify(self, request): 
        """
        Step 2: Verify code and complete registration
        """
        email = request.data.get('email')
        code = request.data.get('code')
        
        if not email or not code:
            return Response({
                'error': 'Email and code are required'
            }, status=400)
        
        if email in self.email_verification_tokens:
            token_data = self.email_verification_tokens[email]
            
            if timezone.now() > token_data['expires']:
                del self.email_verification_tokens[email]
                return Response({
                    'error': 'Code expired. Please request a new one.'
                }, status=400)
            
            if token_data['code'] == code:
                user_data = token_data['user_data']
                
                try:
                    # ========== استخدم RegisterSerializer لإنشاء المستخدم ==========
                    # هذا يضمن تنفيذ كل منطق ربط الخدمة
                    serializer = RegisterSerializer(data=user_data)
                    if serializer.is_valid():
                        user = serializer.save()
                    else:
                        return Response({
                            'error': f'Invalid data: {serializer.errors}'
                        }, status=400)
                    
                    # Send welcome email
                    self.send_welcome_email(
                        email=user.email,
                        first_name=user.first_name,
                        last_name=user.last_name,
                        role=user.role
                    )
                    
                    # Clean up
                    del self.email_verification_tokens[email]
                    
                    # Generate JWT tokens
                    refresh = RefreshToken.for_user(user)
                    
                    return Response({
                        'message': 'Registration successful!',
                        'refresh': str(refresh),
                        'access': str(refresh.access_token),
                        'user': UserSerializer(user).data
                    }, status=201)
                    
                except Exception as e:
                    import traceback
                    traceback.print_exc()
                    return Response({
                        'error': f'Error creating account: {str(e)}'
                    }, status=500)
            
            return Response({
                'error': 'Invalid code'
            }, status=400)
        
        return Response({
            'error': 'No verification request found for this email'
        }, status=404)
    # from django.shortcuts import render

    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def resend_code(self, request):
        """
        Resend verification code
        """
        email = request.data.get('email')
        
        if not email:
            return Response({
                'error': 'Email is required'
            }, status=400)
        
        if email in self.email_verification_tokens:
            token_data = self.email_verification_tokens[email]
            
            # Generate new code
            new_code = ''.join(secrets.choice(string.digits) for _ in range(6))
            
            # Update token data
            token_data['code'] = new_code
            token_data['expires'] = timezone.now() + timedelta(minutes=15)
            
            # ========== إضافة استدعاء إرسال البريد ==========
            try:
                self.send_verification_email(email, new_code)
                print(f"✓ New verification email sent to {email}")
            except Exception as e:
                print(f"✗ Failed to send email: {e}")
            
            return Response({
                'message': 'New verification code sent',
                'email': email,
                'dev_code': new_code  # Remove in production
            }, status=200)
        
        return Response({
            'error': 'No registration request found for this email'
        }, status=404)
    # ==================== LOGIN ====================
    
    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def login(self, request):
        email = request.data.get('email')
        password = request.data.get('password')
        
        if not email or not password:
            return Response({'error': 'Email and password required'}, status=400)
        
        user = authenticate(request, username=email, password=password)
        
        if user:
            refresh = RefreshToken.for_user(user)
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': UserSerializer(user).data
            })
        
        return Response({'error': 'Invalid credentials'}, status=401)
    
    # ==================== PASSWORD RESET ====================
    
    # views.py - قم بتعديل password_reset_request
    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def password_reset_request(self, request):
        """
        Step 1: Request password reset code
        """
        email = request.data.get('email')
        
        if not email:
            return Response({'error': 'Email is required'}, status=400)
        
        try:
            user = User.objects.get(email=email)
            
            reset_code = ''.join(secrets.choice(string.digits) for _ in range(6))
            
            expiration_time = timezone.now() + timedelta(minutes=15)
            self.password_reset_tokens[email] = {
                'code': reset_code,
                'expires': expiration_time,
                'user_id': user.id
            }
            
            # ========== إضافة استدعاء إرسال البريد ==========
            try:
                self.send_password_reset_email(email, reset_code)
                print(f"✓ Password reset email sent to {email}")
            except Exception as e:
                print(f"✗ Failed to send password reset email: {e}")
            
            return Response({
                'message': 'Password reset code sent to email',
                'email': email,
                'dev_code': reset_code  # Remove in production
            }, status=200)
            
        except User.DoesNotExist:
            return Response({
                'message': 'If the email exists, a reset code has been sent.'
            }, status=200)
    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def password_reset_verify(self, request):
        """
        Step 2: Verify reset code
        """
        email = request.data.get('email')
        code = request.data.get('code')
        
        if not email or not code:
            return Response({
                'error': 'Email and code are required'
            }, status=400)
        
        if email in self.password_reset_tokens:
            token_data = self.password_reset_tokens[email]
            
            if timezone.now() > token_data['expires']:
                del self.password_reset_tokens[email]
                return Response({
                    'error': 'Code expired. Please request a new one.'
                }, status=400)
            
            if token_data['code'] == code:
                verification_token = secrets.token_urlsafe(32)
                token_data['verification_token'] = verification_token
                token_data['verified'] = True
                
                return Response({
                    'message': 'Code verified successfully.',
                    'verification_token': verification_token
                }, status=200)
        
        return Response({
            'error': 'Invalid code.'
        }, status=400)
    
    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def password_reset_confirm(self, request):
        """
        Step 3: Set new password
        """
        email = request.data.get('email')
        verification_token = request.data.get('verification_token')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')
        
        if not all([email, verification_token, new_password, confirm_password]):
            return Response({
                'error': 'All fields are required.'
            }, status=400)
        
        if email in self.password_reset_tokens:
            token_data = self.password_reset_tokens[email]
            
            if timezone.now() > token_data['expires']:
                del self.password_reset_tokens[email]
                return Response({
                    'error': 'Session expired. Please restart the process.'
                }, status=400)
            
            if (token_data.get('verification_token') == verification_token and 
                token_data.get('verified')):
                
                if new_password != confirm_password:
                    return Response({
                        'error': 'Passwords do not match.'
                    }, status=400)
                
                try:
                    user = User.objects.get(id=token_data['user_id'])
                    user.set_password(new_password)
                    user.save()
                    
                    del self.password_reset_tokens[email]
                    
                    return Response({
                        'message': 'Password reset successfully.'
                    }, status=200)
                    
                except User.DoesNotExist:
                    return Response({
                        'error': 'User not found.'
                    }, status=404)
        
        return Response({
            'error': 'Invalid verification token.'
        }, status=400)
    
    # ==================== CHANGE PASSWORD (Authenticated) ====================
    
    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated])
    def change_password(self, request):
        """
        Change password for authenticated user
        """
        current_password = request.data.get('current_password')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')
        
        if not all([current_password, new_password, confirm_password]):
            return Response({
                'error': 'Current password, new password and confirm password are required'
            }, status=400)
        
        user = request.user
        
        # Check current password
        if not user.check_password(current_password):
            return Response({
                'error': 'Current password is incorrect'
            }, status=400)
        
        # Check if new passwords match
        if new_password != confirm_password:
            return Response({
                'error': 'New passwords do not match'
            }, status=400)
        
        # Change password
        user.set_password(new_password)
        user.save()
        
        # Generate new tokens
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'message': 'Password changed successfully',
            'refresh': str(refresh),
            'access': str(refresh.access_token)
        }, status=200)
    
    # ==================== PROFILE ====================
    
    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def profile(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)
    
    @action(detail=False, methods=['put', 'patch'], permission_classes=[IsAuthenticated])
    def update_profile(self, request):
        """
        Update user profile
        """
        user = request.user
        serializer = UserSerializer(user, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        
        return Response(serializer.errors, status=400)
    
    # ==================== LOGOUT ====================
    
    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated])
    def logout(self, request):
        refresh_token = request.data.get('refresh')
        
        if not refresh_token:
            return Response({'error': 'Refresh token required'}, status=400)
        
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'message': 'Logged out successfully'})
        except Exception as e:
            return Response({'error': str(e)}, status=400)
    def send_welcome_email(self, email, first_name, last_name, role):
        """
        Send welcome email after successful registration
        """
    
        
        subject = f'Welcome to Event Pro, {first_name}! 🎉'
        from_email = f'Event Pro <{settings.EMAIL_HOST_USER}>'
        
        context = {
            'first_name': first_name,
            'last_name': last_name,
            'role': role,
            'role_display': 'Client' if role == 'client' else 'Service Provider'
        }
        
        html_message = render_to_string('emails/welcome.html', context)
        plain_message = strip_tags(html_message)
        
        try:
            send_mail(
                subject,
                plain_message,
                from_email,
                [email],
                fail_silently=False,
                html_message=html_message
            )
            print(f"✓ Welcome email sent to {email}")
            return True
        except Exception as e:
            print(f"✗ Failed to send welcome email: {e}")
            return False
    def send_verification_email(self, email, code):
        """
        Send email verification code
        """
        subject = 'Event Pro - Email Verification Code'
        from_email = f'Event Pro <{settings.EMAIL_HOST_USER}>'
        
        try:
            html_message = render_to_string('emails/verification.html', {'code': code})
            plain_message = strip_tags(html_message)
            
            send_mail(
                subject,
                plain_message,
                from_email,
                [email],
                fail_silently=False,
                html_message=html_message
            )
            print(f" sent to {email}")
            return True
        except Exception as e:
            return False

    def send_password_reset_email(self, email, code):
        """
        Send password reset email
        """
        subject = 'Event Pro - Password Reset Code'
        from_email = f'Event Pro <{settings.EMAIL_HOST_USER}>'
        
        try:
            html_message = render_to_string('emails/reset.html', {'code': code})
            plain_message = strip_tags(html_message)
            
            send_mail(
                subject,
                plain_message,
                from_email,
                [email],
                fail_silently=False,
                html_message=html_message
            )
            return True
        except Exception as e:
            return False

# from django.shortcuts import render



# from django.shortcuts import render
# def home(request):

#     return render(request, 'Frontend\Landing page\index.html')
