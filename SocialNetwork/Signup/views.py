from rest_framework import viewsets, status
from rest_framework.response import Response
from .models import User
from .serializers import UserSignupSerializer


class UserSignupViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSignupSerializer

    def create(self, request, *args, **kwargs):
        # print("USER:", request.user, request.user.id)
        # print("DATA:", request.data)
        # print("FILES:", request.FILES)
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "User registered successfully."},
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
