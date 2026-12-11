from datetime import date

from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import ServiceRecord, Vehicle

User = get_user_model()


def _person(user):
    if user is None:
        return None
    return {
        "id": user.id,
        "name": user.get_full_name() or user.username,
        "phone": user.phone,
        "email": user.email,
    }


class ServiceRecordSerializer(serializers.ModelSerializer):
    vehicle_detail = serializers.SerializerMethodField()
    technician_detail = serializers.SerializerMethodField()

    class Meta:
        model = ServiceRecord
        fields = [
            "id", "vehicle", "vehicle_detail", "service_date", "service_type", "description",
            "parts_used", "odometer_km", "cost", "status", "technician", "technician_detail",
            "next_service_date", "next_service_km", "notes", "created_by", "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]

    def get_vehicle_detail(self, obj):
        v = obj.vehicle
        return {
            "id": v.id,
            "chassis_number": v.chassis_number,
            "registration_number": v.registration_number,
            "make": v.make,
            "model": v.model,
            "year": v.year,
        }

    def get_technician_detail(self, obj):
        return _person(obj.technician)

    def validate_technician(self, value):
        if value is not None and value.role not in ("staff", "admin"):
            raise serializers.ValidationError("Technician must be a staff or admin user.")
        return value

    def validate(self, attrs):
        service_date = attrs.get("service_date", getattr(self.instance, "service_date", None))
        next_date = attrs.get("next_service_date", getattr(self.instance, "next_service_date", None))
        if service_date and next_date and next_date < service_date:
            raise serializers.ValidationError(
                {"next_service_date": "Next service date cannot be before the service date."}
            )
        return attrs

    @staticmethod
    def _sync_mileage(record):
        """Keep the vehicle's odometer in step with the latest service reading."""
        vehicle = record.vehicle
        if record.odometer_km and record.odometer_km > vehicle.mileage:
            vehicle.mileage = record.odometer_km
            vehicle.save(update_fields=["mileage", "updated_at"])

    def create(self, validated_data):
        record = super().create(validated_data)
        self._sync_mileage(record)
        return record

    def update(self, instance, validated_data):
        record = super().update(instance, validated_data)
        self._sync_mileage(record)
        return record


class ServiceRecordInlineSerializer(serializers.ModelSerializer):
    """Service history shown inside a vehicle's detail view."""

    technician_detail = serializers.SerializerMethodField()

    class Meta:
        model = ServiceRecord
        fields = [
            "id", "service_date", "service_type", "description", "parts_used", "odometer_km",
            "cost", "status", "technician", "technician_detail", "next_service_date",
            "next_service_km", "notes",
        ]

    def get_technician_detail(self, obj):
        return _person(obj.technician)


class VehicleSerializer(serializers.ModelSerializer):
    owner_detail = serializers.SerializerMethodField()
    service_count = serializers.SerializerMethodField()
    last_service_date = serializers.SerializerMethodField()

    class Meta:
        model = Vehicle
        fields = [
            "id", "chassis_number", "registration_number", "engine_number", "make", "model",
            "variant", "year", "color", "fuel_type", "transmission", "mileage", "price",
            "status", "owner", "owner_detail", "owner_name", "owner_phone", "notes",
            "service_count", "last_service_date", "created_by", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]

    # --- computed fields (use annotations from the viewset when present) ---
    def get_owner_detail(self, obj):
        return _person(obj.owner)

    def get_service_count(self, obj):
        value = getattr(obj, "service_count", None)
        return value if value is not None else obj.service_records.count()

    def get_last_service_date(self, obj):
        if hasattr(obj, "last_service_date"):
            return obj.last_service_date
        latest = obj.service_records.order_by("-service_date").first()
        return latest.service_date if latest else None

    # --- validation ---
    def validate_chassis_number(self, value):
        value = value.strip().upper()
        qs = Vehicle.objects.filter(chassis_number__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A vehicle with this chassis number already exists.")
        return value

    def validate_registration_number(self, value):
        value = (value or "").strip().upper()
        if not value:
            return None  # optional
        qs = Vehicle.objects.filter(registration_number__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                "A vehicle with this registration number already exists."
            )
        return value

    def validate_year(self, value):
        max_year = date.today().year + 1
        if value < 1950 or value > max_year:
            raise serializers.ValidationError(f"Year must be between 1950 and {max_year}.")
        return value

    def validate_owner(self, value):
        if value is not None and value.role != "customer":
            raise serializers.ValidationError("Owner must be a customer account.")
        return value


class VehicleDetailSerializer(VehicleSerializer):
    service_records = ServiceRecordInlineSerializer(many=True, read_only=True)

    class Meta(VehicleSerializer.Meta):
        fields = VehicleSerializer.Meta.fields + ["service_records"]
