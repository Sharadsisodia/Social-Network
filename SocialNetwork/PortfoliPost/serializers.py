from rest_framework import serializers
from Signup.models import User
from .models import Post

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "full_name", "city", "email", "date_of_birth", "profile_picture"]
        read_only_fields = ["email"]

    def update(self, instance, validated_data):
        profile_picture = validated_data.get("profile_picture", None)
        if profile_picture:
            instance.profile_picture = profile_picture
        instance.full_name = validated_data.get("full_name", instance.full_name)
        instance.city = validated_data.get("city", instance.city)
        instance.date_of_birth = validated_data.get("date_of_birth", instance.date_of_birth)
        instance.save()
        return instance


class PostSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)

    user_profile_picture = serializers.ImageField(source="user.profile_picture", read_only=True)

    total_likes = serializers.SerializerMethodField()
    total_dislikes = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            "id",
            "user",
            "user_name",
            "user_profile_picture",
            "image",
            "description",
            "total_likes",
            "total_dislikes",
            "created_at"
        ]
        read_only_fields = [
            "user",
            "user_name",
            "user_profile_picture",
            "total_likes",
            "total_dislikes",
            "created_at",
        ]

    def get_total_likes(self, obj):
        return obj.likes.count()

    def get_total_dislikes(self, obj):
        return obj.dislikes.count()



class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'full_name', 'city', 'email', 'date_of_birth', 'profile_picture']
        read_only_fields = ['email']