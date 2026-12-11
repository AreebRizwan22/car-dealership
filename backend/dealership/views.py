from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Count, Max, Sum
from django.utils import timezone
from rest_framework import generics, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsStaffOrAdmin, IsStaffOrAdminOrReadOnly
from accounts.serializers import UserBriefSerializer

from .models import ServiceRecord, Vehicle
from .serializers import (
    ServiceRecordSerializer,
    VehicleDetailSerializer,
    VehicleSerializer,
)

User = get_user_model()


def _apply_filters(qs, params, text_fields, id_fields):
    """Exact-match filters from the query string; a malformed id is a 400, not a crash."""
    for field in (*text_fields, *id_fields):
        value = params.get(field)
        if not value:
            continue
        if field in id_fields and not (value.isdecimal() and len(value) < 19):
            raise ValidationError({field: "Must be a numeric id."})
        qs = qs.filter(**{field: value})
    return qs


class RoleScopedPermissionsMixin:
    """Staff/admin write, admin-only delete, customers read their own data."""

    def get_permissions(self):
        if self.action == "destroy":
            return [IsAdminRole()]
        return [IsStaffOrAdminOrReadOnly()]


class VehicleViewSet(RoleScopedPermissionsMixin, viewsets.ModelViewSet):
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = [
        "chassis_number", "registration_number", "engine_number", "make", "model",
        "owner_name", "owner_phone", "owner__username", "owner__first_name", "owner__last_name",
    ]
    ordering_fields = ["created_at", "year", "make", "model", "mileage", "price"]
    ordering = ["-created_at"]

    def get_serializer_class(self):
        return VehicleDetailSerializer if self.action == "retrieve" else VehicleSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Vehicle.objects.select_related("owner").annotate(
            service_count=Count("service_records", distinct=True),
            last_service_date=Max("service_records__service_date"),
        )
        if self.action == "retrieve":
            qs = qs.prefetch_related("service_records__technician")
        if user.role == "customer":
            qs = qs.filter(owner=user)

        return _apply_filters(
            qs, self.request.query_params,
            text_fields=("status", "make", "fuel_type", "transmission"), id_fields=("owner",),
        )

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class ServiceRecordViewSet(RoleScopedPermissionsMixin, viewsets.ModelViewSet):
    serializer_class = ServiceRecordSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = [
        "vehicle__chassis_number", "vehicle__registration_number", "description", "parts_used",
        "vehicle__make", "vehicle__model",
    ]
    ordering_fields = ["service_date", "cost", "created_at"]
    ordering = ["-service_date", "-id"]

    def get_queryset(self):
        user = self.request.user
        qs = ServiceRecord.objects.select_related("vehicle", "technician")
        if user.role == "customer":
            qs = qs.filter(vehicle__owner=user)

        return _apply_filters(
            qs, self.request.query_params,
            text_fields=("status", "service_type"), id_fields=("vehicle", "technician"),
        )

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class TechnicianListView(generics.ListAPIView):
    """GET /api/technicians/ - active staff/admin users for the technician dropdown."""

    serializer_class = UserBriefSerializer
    permission_classes = [IsStaffOrAdmin]
    pagination_class = None

    def get_queryset(self):
        return User.objects.filter(role__in=["staff", "admin"], is_active=True).order_by(
            "first_name", "username"
        )


class CustomerListView(generics.ListAPIView):
    """GET /api/customers/?search= - active customers for the vehicle-owner dropdown."""

    serializer_class = UserBriefSerializer
    permission_classes = [IsStaffOrAdmin]
    pagination_class = None
    filter_backends = [SearchFilter]
    search_fields = ["username", "first_name", "last_name", "phone", "email"]

    def get_queryset(self):
        return User.objects.filter(role="customer", is_active=True).order_by(
            "first_name", "username"
        )


class DashboardStatsView(APIView):
    """GET /api/dashboard/stats/ - numbers for the dashboard, scoped by role."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        today = timezone.localdate()

        vehicles = Vehicle.objects.all()
        services = ServiceRecord.objects.select_related("vehicle", "technician")
        if user.role == "customer":
            vehicles = vehicles.filter(owner=user)
            services = services.filter(vehicle__owner=user)

        by_status = {row["status"]: row["count"]
                     for row in vehicles.values("status").annotate(count=Count("id"))}
        service_status = {row["status"]: row["count"]
                          for row in services.values("status").annotate(count=Count("id"))}
        by_type = list(
            services.values("service_type").annotate(count=Count("id")).order_by("-count")
        )
        money = services.filter(status="completed").aggregate(total=Sum("cost"))["total"] or 0

        upcoming = services.filter(
            next_service_date__gte=today,
            next_service_date__lte=today + timedelta(days=30),
        ).order_by("next_service_date")[:5]

        data = {
            "role": user.role,
            "vehicles_total": vehicles.count(),
            "vehicles_by_status": by_status,
            "services_total": services.count(),
            "services_by_status": service_status,
            "services_by_type": by_type,
            # for customers this is "total spent", for staff/admin it is revenue
            "revenue": money,
            "recent_services": ServiceRecordSerializer(services[:5], many=True).data,
            "upcoming_due": ServiceRecordSerializer(upcoming, many=True).data,
        }

        if user.role == "admin":
            data["users_total"] = User.objects.count()
            data["users_by_role"] = {
                row["role"]: row["count"]
                for row in User.objects.values("role").annotate(count=Count("id"))
            }
            data["pending_approvals"] = User.objects.filter(role="staff", is_active=False).count()

        return Response(data)
