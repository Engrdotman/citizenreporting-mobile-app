from PIL import Image, UnidentifiedImageError
from rest_framework import serializers
from .models import Incident, IncidentCategory

class IncidentCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = IncidentCategory
        fields = ("id", "name", "slug", "description")

class IncidentSerializer(serializers.ModelSerializer):
    category = serializers.SlugRelatedField(slug_field="slug", queryset=IncidentCategory.objects.filter(is_active=True))
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    reporter = serializers.CharField(source="user.username", read_only=True)
    class Meta:
        model = Incident
        fields = ("id", "title", "description", "category", "category_name", "category_slug", "incident_at", "location_name", "latitude", "longitude", "image", "reporter", "status", "created_at", "updated_at")
        read_only_fields = ("id", "reporter", "status", "created_at", "updated_at")
    def validate(self, attrs):
        if (attrs.get("latitude") is None) != (attrs.get("longitude") is None):
            raise serializers.ValidationError({"latitude": "Provide both coordinates, or leave both empty."})
        return attrs
    def validate_image(self, uploaded):
        if not uploaded:
            return uploaded
        if uploaded.size > 8 * 1024 * 1024:
            raise serializers.ValidationError("Images must be 8 MB or smaller.")
        try:
            image = Image.open(uploaded)
            if image.format not in {"JPEG", "PNG", "WEBP"}:
                raise serializers.ValidationError("Use a JPEG, PNG, or WebP image.")
            image.verify()
        except (UnidentifiedImageError, OSError, ValueError):
            raise serializers.ValidationError("The uploaded file is not a valid image.")
        finally:
            uploaded.seek(0)
        return uploaded
