from rest_framework.routers import DefaultRouter
from .views import UserSignupViewSet

router = DefaultRouter()
router.register(r'signup', UserSignupViewSet, basename='signup')
urlpatterns = router.urls