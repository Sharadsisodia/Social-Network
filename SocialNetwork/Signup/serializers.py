from rest_framework import serializers
from .models import User
from django.contrib.auth.password_validation import validate_password
from django.core.files.images import get_image_dimensions
from django.utils import timezone            # Django timezone for date validation 


class UserSignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        style={'input_type': 'password'}
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )

    class Meta:
        model = User
        fields = [
            "full_name",
            "email",
            "city",
            "password",
            "confirm_password",
            "date_of_birth",
            "profile_picture"
        ]

    # Email uniqueness validation
    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email already exists.")
        return value

    # Profile picture size + integrity validation
    def validate_profile_picture(self, value):
        max_size = 2 * 1024 * 1024  # 2 MB

        if value.size > max_size:
            raise serializers.ValidationError(
                "Profile picture size must not exceed 2 MB."
            )

        try:
            # Validates actual image, not just extension
            get_image_dimensions(value)
        except Exception:
            raise serializers.ValidationError(
                "Uploaded file is not a valid image."
            )

        return value

    # Date of Birth validation
    def validate_date_of_birth(self, value):
        today = timezone.now().date()

        if value >= today:
            raise serializers.ValidationError(
                "Date of birth must be in the past."
            )

        return value

    # Password match validation
    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"password": "Passwords do not match."}
            )
        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        password = validated_data.pop("password")

        user = User(**validated_data)
        user.set_password(password)  # secure hashing
        user.save()

        return user
