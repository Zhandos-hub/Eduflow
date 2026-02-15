from django.contrib import admin
from django.urls import path
from drf_yasg import openapi
from drf_yasg.views import get_schema_view
from rest_framework import permissions

from core.views import (
    register_user,
    login_user,
    CurrentUser,
    SubjectList,
    SubjectDetail,
    TaskListCreate,
    TaskDetail,
    ToggleTaskView,
    SessionListCreate,
    UserStatsView,
    GroupListCreate,
    GroupDetailView,
    JoinGroupView,
    LeaderboardView,
    LeaveGroupView,
)

schema_view = get_schema_view(
    openapi.Info(
        title='EduFlow API',
        default_version='v1',
        description='API documentation for the EduFlow application (Infomatrix Project).',
        contact=openapi.Contact(email='admin@eduflow.com'),
        license=openapi.License(name='BSD License'),
    ),
    public=True,
    permission_classes=(permissions.AllowAny,),
)

urlpatterns = [
    # Auth
    path('api/register/', register_user),
    path('api/login/', login_user),
    path('api/me/', CurrentUser.as_view()),

    # Subjects & tasks
    path('api/subjects/', SubjectList.as_view()),
    path('api/subjects/<int:pk>/', SubjectDetail.as_view()),
    path('api/subjects/<int:subject_pk>/tasks/', TaskListCreate.as_view()),
    path('api/tasks/<int:pk>/', TaskDetail.as_view()),
    path('api/tasks/<int:pk>/toggle/', ToggleTaskView.as_view()),

    # Sessions & stats
    path('api/sessions/', SessionListCreate.as_view()),
    path('api/stats/', UserStatsView.as_view()),

    # Groups
    path('api/groups/', GroupListCreate.as_view()),
    path('api/groups/<int:pk>/', GroupDetailView.as_view()),
    path('api/groups/join/', JoinGroupView.as_view()),
    path('api/groups/<int:pk>/leave/', LeaveGroupView.as_view()),

    # Leaderboard
    path('api/leaderboard/', LeaderboardView.as_view()),

    # Docs & admin
    path('swagger/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
    path('admin/', admin.site.urls),
]
