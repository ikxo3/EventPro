# app/permissions.py

from rest_framework.permissions import BasePermission

class IsClient(BasePermission):
    """
    السماح فقط للمستخدمين من نوع client
    """
    def has_permission(self, request, view):
        # السماح للمستخدمين غير المصادقين (للتسجيل مثلاً)
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role == 'client'


class IsProvider(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'provider'

class IsClientOrReadOnly(BasePermission):
    """
    السماح للـ client بالكتابة، وللجميع بالقراءة فقط
    """
    def has_permission(self, request, view):
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role == 'client'


class IsProviderOrReadOnly(BasePermission):
    """
    السماح للـ provider بالكتابة، وللجميع بالقراءة فقط
    """
    def has_permission(self, request, view):
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role == 'provider'


class IsOwnerOrAdmin(BasePermission):
    """
    السماح للمستخدم بتعديل بياناته فقط، أو للمشرف
    """
    def has_object_permission(self, request, view, obj):
        # السماح للمشرفين (superuser/staff)
        if request.user and request.user.is_staff:
            return True
        
        # التحقق من أن المستخدم هو صاحب الكائن
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'client'):
            return obj.client == request.user
        if hasattr(obj, 'provider'):
            return obj.provider == request.user
        
        return obj == request.user