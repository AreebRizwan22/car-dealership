"""Create demo users, vehicles and service history for local development.

    python manage.py seed_demo

DEV ONLY - these accounts use well-known passwords.
"""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from dealership.models import ServiceRecord, Vehicle

User = get_user_model()


class Command(BaseCommand):
    help = "Seed demo users, vehicles and service records (development only)."

    def handle(self, *args, **options):
        today = timezone.localdate()

        admin, _ = User.objects.get_or_create(
            username="admin",
            defaults={"email": "admin@example.com", "first_name": "Ayesha", "last_name": "Admin",
                      "is_superuser": True, "role": "admin"},
        )
        staff, _ = User.objects.get_or_create(
            username="mechanic1",
            defaults={"email": "mechanic1@example.com", "first_name": "Bilal", "last_name": "Ahmed",
                      "role": "staff", "phone": "0300-1234567"},
        )
        customer, _ = User.objects.get_or_create(
            username="customer1",
            defaults={"email": "customer1@example.com", "first_name": "Sara", "last_name": "Khan",
                      "role": "customer", "phone": "0321-7654321"},
        )
        for user, pw in ((admin, "Admin@12345"), (staff, "Staff@12345"), (customer, "Customer@12345")):
            user.set_password(pw)
            user.save()

        corolla, _ = Vehicle.objects.get_or_create(
            chassis_number="NZE141-1234567",
            defaults=dict(registration_number="LEA-21-1234", make="Toyota", model="Corolla",
                          variant="Axio", year=2012, color="White", fuel_type="petrol",
                          transmission="automatic", mileage=84500, status="sold",
                          owner=customer, created_by=staff),
        )
        Vehicle.objects.get_or_create(
            chassis_number="MHFAA3CD5L0123456",  # no registration number yet
            defaults=dict(make="Toyota", model="Hilux", variant="Revo", year=2024, color="Black",
                          fuel_type="diesel", transmission="manual", mileage=15,
                          price="14500000", status="in_stock", created_by=staff),
        )
        Vehicle.objects.get_or_create(
            chassis_number="ZE1-100234",
            defaults=dict(registration_number="ABC-123", make="Honda", model="City", year=2019,
                          color="Silver", fuel_type="petrol", transmission="automatic",
                          mileage=42000, status="in_service", owner_name="Walk-in: M. Usman",
                          owner_phone="0345-1112223", created_by=staff),
        )

        if not corolla.service_records.exists():
            ServiceRecord.objects.create(
                vehicle=corolla, service_date=today - timedelta(days=120), service_type="oil_change",
                description="Engine oil and filter change", parts_used="5W-30 oil, oil filter",
                odometer_km=79000, cost="9500", status="completed", technician=staff,
                next_service_date=today - timedelta(days=30), next_service_km=84000, created_by=staff,
            )
            ServiceRecord.objects.create(
                vehicle=corolla, service_date=today - timedelta(days=10), service_type="brakes",
                description="Front brake pads replaced, rotors skimmed", parts_used="Front pad set",
                odometer_km=84500, cost="18000", status="completed", technician=staff,
                next_service_date=today + timedelta(days=20), next_service_km=89500, created_by=staff,
            )

        self.stdout.write(self.style.SUCCESS("Demo data ready."))
        self.stdout.write("  admin      / Admin@12345")
        self.stdout.write("  mechanic1  / Staff@12345   (workshop staff)")
        self.stdout.write("  customer1  / Customer@12345")
