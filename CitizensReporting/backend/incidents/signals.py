from django.contrib.auth import get_user_model
from django.db.models.signals import post_migrate, post_save
from django.dispatch import receiver
from .models import Incident, IncidentCategory

DEFAULT_CATEGORIES = (("Accident", "accident"), ("Fighting", "fighting"), ("Rioting", "rioting"), ("Other", "other"))

@receiver(post_migrate)
def seed_categories(sender, **kwargs):
    if sender.name == "incidents":
        for name, slug in DEFAULT_CATEGORIES:
            IncidentCategory.objects.get_or_create(slug=slug, defaults={"name": name})

@receiver(post_save, sender=Incident)
def notify_other_users(sender, instance, created, **kwargs):
    if not created or instance.status != Incident.Status.PUBLISHED:
        return
    from notifications.models import Notification
    recipients = get_user_model().objects.filter(is_active=True).exclude(pk=instance.user_id)
    Notification.objects.bulk_create([Notification(recipient=user, incident=instance, message=f"New {instance.category.name.lower()} report: {instance.title}") for user in recipients.iterator()], ignore_conflicts=True)
