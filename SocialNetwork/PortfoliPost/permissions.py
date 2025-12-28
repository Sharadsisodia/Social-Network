from rest_framework import permissions

class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Only the owner of the post can edit or delete it.
    Others can only view (GET, HEAD, OPTIONS).
    """
    def has_object_permission(self, request, view, obj):
        # Safe methods: anyone can view
        if request.method in permissions.SAFE_METHODS:
            return True
        # Only the owner can modify
        return obj.user == request.user
