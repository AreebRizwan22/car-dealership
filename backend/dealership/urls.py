from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("vehicles", views.VehicleViewSet, basename="vehicle")
router.register("service-records", views.ServiceRecordViewSet, basename="service-record")

urlpatterns = [
    path("dashboard/stats/", views.DashboardStatsView.as_view(), name="dashboard-stats"),
    path("technicians/", views.TechnicianListView.as_view(), name="technicians"),
    path("customers/", views.CustomerListView.as_view(), name="customers"),
    path("", include(router.urls)),
]
