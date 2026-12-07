from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import CategoryListView, IncidentViewSet
router = DefaultRouter()
router.register("incidents", IncidentViewSet, basename="incident")
urlpatterns = [path("categories/", CategoryListView.as_view()), path("", include(router.urls))]
