import getpass

from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError

from traffic.models import AdminUser


class Command(BaseCommand):
    help = "Create an admin dashboard user, or reset an existing user's password."

    def add_arguments(self, parser):
        parser.add_argument("username")

    def handle(self, *args, **options):
        password = getpass.getpass("Password: ")
        if password != getpass.getpass("Password again: "):
            raise CommandError("The passwords do not match.")
        try:
            validate_password(password)
        except ValidationError as error:
            raise CommandError(" ".join(error.messages))
        AdminUser.objects.update_or_create(
            username=options["username"],
            defaults={"password_hash": make_password(password)},
        )
        self.stdout.write(self.style.SUCCESS("Admin user saved."))
