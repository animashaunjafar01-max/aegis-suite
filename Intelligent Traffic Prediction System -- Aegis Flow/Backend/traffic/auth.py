"""Password checks and signed login tokens for the admin dashboard."""
from functools import wraps

from django.contrib.auth.hashers import check_password, make_password
from django.core import signing
from django.http import JsonResponse

from .models import AdminUser

TOKEN_SALT = "traffic.admin"
TOKEN_MAX_AGE_SECONDS = 12 * 60 * 60


def authenticate(username, password):
    user = AdminUser.objects.filter(username=username).first()
    if user is None:
        make_password(password)  # Take similar time whether or not the user exists.
        return None
    return user if check_password(password, user.password_hash) else None


def create_token(username):
    return signing.dumps(username, salt=TOKEN_SALT)


def username_from_token(token):
    """Return the username for a valid, unexpired token, otherwise None."""
    try:
        username = signing.loads(token, salt=TOKEN_SALT, max_age=TOKEN_MAX_AGE_SECONDS)
    except signing.BadSignature:
        return None
    return username if AdminUser.objects.filter(username=username).exists() else None


def admin_required(view):
    """Reject requests without a valid "Authorization: Bearer <token>" header."""
    @wraps(view)
    def wrapped(request, *args, **kwargs):
        scheme, _, token = request.headers.get("Authorization", "").partition(" ")
        if scheme != "Bearer" or username_from_token(token) is None:
            return JsonResponse({"error": "Admin login required"}, status=401)
        return view(request, *args, **kwargs)
    return wrapped
