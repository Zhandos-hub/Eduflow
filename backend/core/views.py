import random
import string
from datetime import timedelta

from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import Sum
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Subject, StudySession, StudyGroup, Task
from .serializers import (
    UserSerializer,
    SubjectSerializer,
    SessionSerializer,
    TaskSerializer,
    GroupSerializer,
    GroupDetailSerializer,
)


# --- AUTH ---
@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def register_user(request):
    serializer = UserSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'user': UserSerializer(user).data})
    return Response(serializer.errors, status=400)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def login_user(request):
    user = authenticate(username=request.data.get('username'), password=request.data.get('password'))
    if user:
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'user': UserSerializer(user).data})
    return Response({'error': 'Invalid credentials'}, status=400)


# --- CURRENT USER ---
class CurrentUser(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user

    def perform_update(self, serializer):
        serializer.save()


# --- SUBJECTS ---
class SubjectList(generics.ListCreateAPIView):
    serializer_class = SubjectSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Subject.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SubjectDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SubjectSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Subject.objects.filter(user=self.request.user)


class TaskListCreate(generics.ListCreateAPIView):
    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        subject_id = self.kwargs['subject_pk']
        return Task.objects.filter(subject__id=subject_id, subject__user=self.request.user)

    def perform_create(self, serializer):
        subject_id = self.kwargs['subject_pk']
        subject = get_object_or_404(Subject, id=subject_id, user=self.request.user)
        serializer.save(subject=subject)


class TaskDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Task.objects.filter(subject__user=self.request.user)


class ToggleTaskView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        task = get_object_or_404(Task, id=pk, subject__user=request.user)
        task.is_completed = not task.is_completed
        task.save(update_fields=['is_completed'])
        return Response(TaskSerializer(task).data)


# --- SESSIONS ---
class SessionListCreate(generics.ListCreateAPIView):
    serializer_class = SessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return StudySession.objects.filter(user=self.request.user).order_by('-start_time')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# --- GROUPS ---
class GroupListCreate(generics.ListCreateAPIView):
    serializer_class = GroupSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.request.user.joined_groups.all()

    def perform_create(self, serializer):
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        group = serializer.save(admin=self.request.user, invite_code=code)
        group.members.add(self.request.user)


class GroupDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        group = get_object_or_404(StudyGroup, pk=pk)
        serializer = GroupDetailSerializer(group)
        data = serializer.data
        data['members'] = sorted(data['members'], key=lambda member: member['xp'], reverse=True)
        return Response(data)


class JoinGroupView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        code = request.data.get('invite_code')
        if not code:
            return Response({'error': 'Code required'}, status=400)

        group = get_object_or_404(StudyGroup, invite_code=code.upper())
        if request.user not in group.members.all():
            group.members.add(request.user)

        return Response({'message': 'Joined successfully', 'group': GroupSerializer(group).data})


# --- STATS ---
class UserStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        week_ago = today - timedelta(days=6)

        daily_stats = (
            StudySession.objects.filter(user=request.user, start_time__date__gte=week_ago)
            .annotate(date=TruncDate('start_time'))
            .values('date')
            .annotate(total_seconds=Sum('duration_seconds'))
            .order_by('date')
        )

        stats_dict = {entry['date']: entry['total_seconds'] for entry in daily_stats}
        chart_data = []
        days = []
        total_week_seconds = 0

        for i in range(7):
            date = week_ago + timedelta(days=i)
            seconds = stats_dict.get(date, 0)
            chart_data.append(seconds / 60)
            days.append(date.strftime('%a'))
            total_week_seconds += seconds

        today_data = (
            StudySession.objects.filter(user=request.user, start_time__date=today)
            .values('subject__id')
            .annotate(total=Sum('duration_seconds'))
        )
        today_breakdown = {item['subject__id']: item['total'] for item in today_data}

        totals_data = (
            StudySession.objects.filter(user=request.user)
            .values('subject__name', 'subject__icon_name')
            .annotate(total_seconds=Sum('duration_seconds'))
            .order_by('-total_seconds')
        )

        return Response(
            {
                'chart_data': chart_data,
                'labels': days,
                'total_week_hours': round(total_week_seconds / 3600, 1),
                'total_month_hours': round(request.user.profile.total_study_seconds / 3600, 1),
                'today_breakdown': today_breakdown,
                'subject_totals': totals_data,
            }
        )


class LeaderboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        period = request.query_params.get('period', 'today')
        mode = request.query_params.get('mode', 'users')
        filter_my_groups = request.query_params.get('filter_my_groups', 'false')

        now = timezone.now()
        start_date = now
        if period == 'today':
            start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
        elif period == 'week':
            start_date = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
        elif period == 'month':
            start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        data = []

        if mode == 'users':
            queryset = StudySession.objects.filter(start_time__gte=start_date)

            if filter_my_groups == 'true':
                my_groups = request.user.joined_groups.all()
                friend_ids = User.objects.filter(joined_groups__in=my_groups).values_list('id', flat=True)
                queryset = queryset.filter(user__id__in=friend_ids)

            leaderboard = (
                queryset.values('user__username', 'user__profile__avatar_id')
                .annotate(total_seconds=Sum('duration_seconds'))
                .order_by('-total_seconds')
            )

            for entry in leaderboard:
                seconds = entry['total_seconds']
                xp = (seconds // 60) * 10
                data.append(
                    {
                        'id': entry['user__username'],
                        'name': entry['user__username'],
                        'avatar_seed': entry['user__username'],
                        'xp': xp,
                        'is_me': entry['user__username'] == request.user.username,
                        'type': 'user',
                    }
                )

        elif mode == 'groups':
            groups = StudyGroup.objects.all()
            for group in groups:
                total_seconds = (
                    StudySession.objects.filter(start_time__gte=start_date, user__in=group.members.all()).aggregate(
                        Sum('duration_seconds')
                    )['duration_seconds__sum']
                    or 0
                )

                if total_seconds > 0:
                    xp = (total_seconds // 60) * 10
                    data.append(
                        {
                            'id': str(group.id),
                            'name': group.name,
                            'avatar_seed': group.name,
                            'xp': xp,
                            'is_me': request.user in group.members.all(),
                            'type': 'group',
                        }
                    )

            data.sort(key=lambda item: item['xp'], reverse=True)

        return Response(data)


class LeaveGroupView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        group = get_object_or_404(StudyGroup, pk=pk)

        if group.admin == request.user:
            group.delete()
            return Response({'message': 'Group deleted', 'action': 'deleted'})

        if request.user in group.members.all():
            group.members.remove(request.user)
            return Response({'message': 'You left the group', 'action': 'left'})

        return Response({'error': 'You are not a member of this group'}, status=400)
