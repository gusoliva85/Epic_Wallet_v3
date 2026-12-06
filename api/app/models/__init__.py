"""Modelos de SQLAlchemy.

Todos se importan acá para que `Base.metadata` los conozca. Alembic
compara contra esos metadatos: un modelo que no se importe no aparece
en `autogenerate`, y la migración saldría vacía sin avisar.
"""

# auth_users va PRIMERO: declara auth.users, a la que apunta profiles.
from . import auth_users as _auth_users  # noqa: F401
from .app_setting import AppSetting
from .base import Base, esquema_actual, metadata
from .category import Category
from .category_due import CategoryDue
from .investment import Investment
from .liability import Liability
from .month import Month
from .monthly_category_total import MonthlyCategoryTotal
from .password_request import PasswordRequest
from .password_reset import PasswordReset
from .profile import Profile
from .refresh_token import RefreshToken
from .transaction import Transaction

__all__ = [
    "AppSetting",
    "Base",
    "Category",
    "CategoryDue",
    "Investment",
    "Liability",
    "Month",
    "MonthlyCategoryTotal",
    "PasswordRequest",
    "PasswordReset",
    "Profile",
    "RefreshToken",
    "Transaction",
    "esquema_actual",
    "metadata",
]
