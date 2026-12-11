from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models

phone_validator = RegexValidator(
    r"^\+?[0-9\s\-]{7,20}$",
    "Enter a valid phone number (digits, spaces and hyphens, 7-20 characters).",
)


class User(AbstractUser):
    """Custom user with a role.

    admin    - full access, manages users, can delete records
    staff    - workshop / dealership staff: add and edit vehicles and service records
    customer - read-only access to their own vehicles and service history
    """

    class Role(models.TextChoices):
        ADMIN = "admin", "Admin"
        STAFF = "staff", "Workshop Staff"
        CUSTOMER = "customer", "Customer"

    email = models.EmailField("email address", unique=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CUSTOMER)
    phone = models.CharField(max_length=20, blank=True, validators=[phone_validator])

    def save(self, *args, **kwargs):
        # Superusers are always admins; admins can use the Django admin site.
        if self.is_superuser:
            self.role = self.Role.ADMIN
        self.is_staff = self.is_superuser or self.role == self.Role.ADMIN
        if self.email:
            self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} ({self.role})"
