from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ViewSet
from django.shortcuts import get_object_or_404
from .serializers import UserProfileSerializer, PostSerializer
from .models import Post
from .permissions import IsOwnerOrReadOnly


# -------------------- PROFILE VIEWSET --------------------
class ProfileViewSet(ViewSet):
    permission_classes = [IsAuthenticated]

    # GET /api/profile/
    def list(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)

    # PATCH /api/profile/update/
    @action(detail=False, methods=["patch"], url_path="update")
    def update_profile(self, request):
        serializer = UserProfileSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({
                "message": "Profile updated successfully",
                "data": serializer.data
            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# -------------------- POST VIEWSET --------------------
class PostViewSet(viewsets.ModelViewSet):
    """
    Handles creating, listing, liking, disliking, and deleting posts.
    Only the owner can delete their posts.
    """
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrReadOnly]
    parser_classes = [MultiPartParser, FormParser]

     # Only return posts of the logged-in user
    def get_queryset(self):
        return Post.objects.filter(user=self.request.user).order_by('-created_at')
        # return Post.objects.all().order_by('-created_at')  # all posts of all users


    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    # Like a post
    @action(detail=True, methods=["post"], url_path="like")
    def like_post(self, request, pk=None):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        if user in post.likes.all():
            post.likes.remove(user)
            liked = False
        else:
            post.likes.add(user)
            post.dislikes.remove(user)
            liked = True

        return Response({
            "liked": liked,
            "likes_count": post.total_likes(),
            "dislikes_count": post.total_dislikes(),
        }, status=status.HTTP_200_OK)

    # Dislike a post
    @action(detail=True, methods=["post"], url_path="dislike")
    def dislike_post(self, request, pk=None):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        if user in post.dislikes.all():
            post.dislikes.remove(user)
            disliked = False
        else:
            post.dislikes.add(user)
            post.likes.remove(user)
            disliked = True

        return Response({
            "disliked": disliked,
            "likes_count": post.total_likes(),
            "dislikes_count": post.total_dislikes(),
        }, status=status.HTTP_200_OK)
