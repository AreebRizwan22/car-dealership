from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from .validators import chassis_validator, registration_validator


class Vehicle(models.Model):
    class Status(models.TextChoices):
        IN_STOCK = "in_stock", "In Stock"
        SOLD = "sold", "Sold"
        IN_SERVICE = "in_service", "In Service"

    class FuelType(models.TextChoices):
        PETROL = "petrol", "Petrol"
        DIESEL = "diesel", "Diesel"
        HYBRID = "hybrid", "Hybrid"
        ELECTRIC = "electric", "Electric"
        CNG = "cng", "CNG"

    class Transmission(models.TextChoices):
        MANUAL = "manual", "Manual"
        AUTOMATIC = "automatic", "Automatic"

    # Identification
    chassis_number = models.CharField(max_length=50, unique=True, validators=[chassis_validator])
    registration_number = models.CharField(
        max_length=20, unique=True, null=True, blank=True, validators=[registration_validator],
        help_text="Optional - new / unregistered cars may not have one yet.",
    )
    engine_number = models.CharField(max_length=50, blank=True)

    # Details
    make = models.CharField(max_length=100)
    model = models.CharField(max_length=100)
    variant = models.CharField(max_length=100, blank=True)
    year = models.PositiveSmallIntegerField()
    color = models.CharField(max_length=50, blank=True)
    fuel_type = models.CharField(max_length=20, choices=FuelType.choices, default=FuelType.PETROL)
    transmission = models.CharField(
        max_length=20, choices=Transmission.choices, default=Transmission.MANUAL
    )
    mileage = models.PositiveIntegerField(default=0, help_text="Odometer in km")
    price = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)]
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.IN_STOCK)

    # Ownership: a registered customer account, or just a name/phone for walk-ins
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
        related_name="vehicles",
    )
    owner_name = models.CharField(max_length=150, blank=True)
    owner_phone = models.CharField(max_length=20, blank=True)

    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
        related_name="+",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if self.chassis_number:
            self.chassis_number = self.chassis_number.strip().upper()
        reg = (self.registration_number or "").strip().upper()
        self.registration_number = reg or None  # keep NULL (not "") so unique works
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.year} {self.make} {self.model} [{self.chassis_number}]"


class ServiceRecord(models.Model):
    class ServiceType(models.TextChoices):
        OIL_CHANGE = "oil_change", "Oil Change"
        GENERAL = "general", "General Service"
        INSPECTION = "inspection", "Inspection"
        BRAKES = "brakes", "Brakes"
        TYRES = "tyres", "Tyres / Alignment"
        BATTERY = "battery", "Battery / Electrical"
        AC = "ac", "AC Service"
        ENGINE = "engine", "Engine Repair"
        TRANSMISSION = "transmission", "Transmission"
        BODYWORK = "bodywork", "Bodywork / Paint"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"

    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE, related_name="service_records")
    service_date = models.DateField()
    service_type = models.CharField(
        max_length=30, choices=ServiceType.choices, default=ServiceType.GENERAL
    )
    description = models.TextField(help_text="Work carried out / complaint")
    parts_used = models.TextField(blank=True)
    odometer_km = models.PositiveIntegerField(null=True, blank=True)
    cost = models.DecimalField(
        max_digits=10, decimal_places=2, default=0, validators=[MinValueValidator(0)]
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    technician = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
        related_name="assigned_services",
    )
    next_service_date = models.DateField(null=True, blank=True)
    next_service_km = models.PositiveIntegerField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
        related_name="+",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-service_date", "-id"]

    def __str__(self):
        return f"{self.get_service_type_display()} - {self.vehicle.chassis_number} ({self.service_date})"
