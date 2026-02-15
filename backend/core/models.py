from datetime import timedelta

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone


# --- 1. PROFILE ---
class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    bio = models.TextField(max_length=500, blank=True)
    avatar_id = models.CharField(max_length=20, default='avatar_1')

    # Gamification
    level = models.IntegerField(default=1)
    xp = models.IntegerField(default=0)
    total_study_seconds = models.BigIntegerField(default=0)

    # Streak tracking
    streak_days = models.IntegerField(default=0)
    last_study_date = models.DateField(null=True, blank=True)

    def __str__(self):
        return self.user.username


# --- 2. SUBJECT ---
class Subject(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='subjects')
    name = models.CharField(max_length=100)
    icon_name = models.CharField(max_length=50, default='book-outline')
    color_hex = models.CharField(max_length=7, default='#38BDF8')
    daily_goal_seconds = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.name} ({self.user.username})'


# --- 3. SESSION WITH STREAK LOGIC ---
class StudySession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessions')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='sessions')
    start_time = models.DateTimeField(default=timezone.now)
    duration_seconds = models.IntegerField()

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)

        if is_new:
            profile = self.user.profile
            today = timezone.now().date()
            yesterday = today - timedelta(days=1)

            # Update total study stats
            profile.total_study_seconds += self.duration_seconds

            # XP: 10 per minute, minimum 1 XP
            xp_gained = (self.duration_seconds // 60) * 10
            if xp_gained < 1:
                xp_gained = 1
            profile.xp += xp_gained
            profile.level = 1 + (profile.xp // 1000)

            # Keep streak alive only for continuous daily activity
            if profile.last_study_date != today:
                if profile.last_study_date == yesterday:
                    profile.streak_days += 1
                else:
                    profile.streak_days = 1
                profile.last_study_date = today

            profile.save()

    def __str__(self):
        return f'{self.user.username} - {self.duration_seconds}s'


class Task(models.Model):
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='tasks')
    title = models.CharField(max_length=200)
    is_completed = models.BooleanField(default=False)

    def __str__(self):
        return self.title


# --- 4. GROUPS ---
class StudyGroup(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    invite_code = models.CharField(max_length=6, unique=True)
    admin = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_groups')
    members = models.ManyToManyField(User, related_name='joined_groups')
    created_at = models.DateTimeField(auto_now_add=True)
