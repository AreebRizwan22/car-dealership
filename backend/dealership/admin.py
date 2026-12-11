from django.contrib import admin

from .models import ServiceRecord, Vehicle


class ServiceRecordInline(admin.TabularInline):
    model = ServiceRecord
    extra = 0
    fields = ("service_date", "service_type", "status", "odometer_km", "cost", "technician")


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ("chassis_number", "registration_number", "make", "model", "year", "status", "owner")
    list_filter = ("status", "fuel_type", "transmission", "make")
    search_fields = ("chassis_number", "registration_number", "make", "model", "owner_name")
    inlines = [ServiceRecordInline]


@admin.register(ServiceRecord)
class ServiceRecordAdmin(admin.ModelAdmin):
    list_display = ("vehicle", "service_type", "service_date", "status", "cost", "technician")
    list_filter = ("status", "service_type")
    search_fields = ("vehicle__chassis_number", "vehicle__registration_number", "description")
