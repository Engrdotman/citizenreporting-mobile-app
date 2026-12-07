from rest_framework import mixins, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.generics import ListAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from .models import Incident, IncidentCategory
from .serializers import IncidentCategorySerializer, IncidentSerializer

class CategoryListView(ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = IncidentCategorySerializer
    queryset = IncidentCategory.objects.filter(is_active=True)

class IncidentViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = IncidentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    parser_classes = [JSONParser, FormParser, MultiPartParser]
    queryset = Incident.objects.select_related("category", "user")
    def get_queryset(self):
        queryset = super().get_queryset()
        if getattr(self, "action", None) == "mine":
            return queryset.filter(user=self.request.user)
        queryset = queryset.filter(status=Incident.Status.PUBLISHED)
        category, query = self.request.query_params.get("category"), self.request.query_params.get("q")
        if category:
            queryset = queryset.filter(category__slug=category, category__is_active=True)
        if query:
            from django.db.models import Q
            queryset = queryset.filter(Q(title__icontains=query) | Q(description__icontains=query) | Q(location_name__icontains=query))
        return queryset
    def perform_create(self, serializer):
        serializer.save(user=self.request.user, status=Incident.Status.PUBLISHED)
    @action(detail=False, methods=["get"], permission_classes=[permissions.IsAuthenticated])
    def mine(self, request):
        page = self.paginate_queryset(self.get_queryset())
        serializer = self.get_serializer(page if page is not None else self.get_queryset(), many=True)
        return self.get_paginated_response(serializer.data) if page is not None else Response(serializer.data)
