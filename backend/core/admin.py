from django.contrib import admin
from .models import Profile, Subject, StudySession, StudyGroup, Task

admin.site.register(Profile)
admin.site.register(Subject)
admin.site.register(StudySession)
admin.site.register(StudyGroup)
admin.site.register(Task)
