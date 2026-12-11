from rest_framework.permissions import SAFE_METHODS, BasePermission


def _role(request):
    user = request.user
    return getattr(user, "role", None) if user and user.is_authenticated else None


class IsAdminRole(BasePermission):
    """Admins only."""

    def has_permission(self, request, view):
        return _role(request) == "admin"


class IsStaffOrAdmin(BasePermission):
    """Workshop staff and admins."""

    def has_permission(self, request, view):
        return _role(request) in ("admin", "staff")


class IsStaffOrAdminOrReadOnly(BasePermission):
    """Any logged-in user may read; only staff/admin may write."""

    def has_permission(self, request, view):
        role = _role(request)
        if role is None:
            return False
        if request.method in SAFE_METHODS:
            return True
        return role in ("admin", "staff")
