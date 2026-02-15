import datetime
from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import serializers

from .models import Profile, Subject, StudySession, StudyGroup, Task


# --- USER & PROFILE ---
class ProfileSerializer(serializers.ModelSerializer):
    current_streak = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = ['level', 'xp', 'total_study_seconds', 'avatar_id', 'bio', 'current_streak']

    def get_current_streak(self, obj):
        today = timezone.now().date()
        yesterday = today - timedelta(days=1)
        if obj.last_study_date == today or obj.last_study_date == yesterday:
            return obj.streak_days
        return 0


class UserSerializer(serializers.ModelSerializer):
    profile = ProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'profile', 'password']
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        Profile.objects.create(user=user)
        return user


# --- SUBJECTS, TASKS, SESSIONS ---
class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = ['id', 'name', 'icon_name', 'color_hex', 'daily_goal_seconds']
        read_only_fields = ['id']


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = ['id', 'subject', 'title', 'is_completed']
        read_only_fields = ['id', 'subject']


class SessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudySession
        fields = ['id', 'subject', 'duration_seconds', 'start_time']


# --- GROUPS ---
class MemberSerializer(serializers.ModelSerializer):
    avatar_id = serializers.CharField(source='profile.avatar_id', read_only=True)
    level = serializers.IntegerField(source='profile.level', read_only=True)
    xp = serializers.IntegerField(source='profile.xp', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'avatar_id', 'level', 'xp']


class GroupSerializer(serializers.ModelSerializer):
    members_count = serializers.IntegerField(source='members.count', read_only=True)
    admin_name = serializers.CharField(source='admin.username', read_only=True)

    class Meta:
        model = StudyGroup
        fields = ['id', 'name', 'invite_code', 'members_count', 'admin_name']
        read_only_fields = ['invite_code']


class GroupMemberSerializer(serializers.ModelSerializer):
    avatar = serializers.CharField(source='profile.avatar_id')
    xp = serializers.IntegerField(source='profile.xp')
    status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'avatar', 'xp', 'status']

    def get_status(self, obj):
        last_session = obj.sessions.order_by('-start_time').first()
        if last_session and timezone.now() - last_session.start_time < datetime.timedelta(minutes=60):
            return f'Studying {last_session.subject.name}'
        return 'Offline'


class GroupDetailSerializer(serializers.ModelSerializer):
    admin_name = serializers.CharField(source='admin.username')
    members = GroupMemberSerializer(many=True, read_only=True)
    total_xp = serializers.SerializerMethodField()

    class Meta:
        model = StudyGroup
        fields = ['id', 'name', 'invite_code', 'description', 'admin_name', 'members', 'total_xp', 'created_at']
        read_only_fields = ['invite_code']

    def get_total_xp(self, obj):
        return sum(member.profile.xp for member in obj.members.all())
