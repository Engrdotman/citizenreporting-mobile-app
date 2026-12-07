from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.authtoken.models import Token

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    class Meta:
        model = User
        fields = ("id", "username", "email", "full_name")
    def get_full_name(self, user):
        return user.get_full_name() or user.username

class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    def validate_username(self, value):
        value = value.strip()
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("That username is already taken.")
        return value
    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account already uses that email.")
        return value
    def validate_password(self, value):
        validate_password(value)
        return value
    def create(self, data):
        parts = data.pop("name", "").strip().split(maxsplit=1)
        user = User.objects.create_user(username=data["username"], email=data["email"], password=data["password"], first_name=parts[0] if parts else "", last_name=parts[1] if len(parts) > 1 else "")
        user.auth_token, _ = Token.objects.get_or_create(user=user)
        return user
