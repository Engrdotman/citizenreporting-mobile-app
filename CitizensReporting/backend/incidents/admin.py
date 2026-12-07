from django.contrib import admin
from .models import Incident, IncidentCategory

@admin.register(IncidentCategory)
class IncidentCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active")
    list_filter = ("is_active",)

@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "user", "status", "created_at")
    list_filter = ("status", "category", "created_at")
    search_fields = ("title", "description", "location_name", "user__username")
