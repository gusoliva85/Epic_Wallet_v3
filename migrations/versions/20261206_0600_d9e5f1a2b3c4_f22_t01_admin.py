"""F22-T01 is_admin y password_requests

ID de revisión: d9e5f1a2b3c4
Revisión anterior: b8c4d2e5f3a1
Creada: 2026-12-06

Referencia: `documentacion/03_Roadmap.md` · Fase 22

Las dos piezas que necesita el administrador para existir:

1. `profiles.is_admin`, que arranca en **false para todo el mundo**,
   Gustavo incluido. Quién es administrador se decide después, con
   `python -m app.cli admin <correo>`, y queda escrito en el registro
   del servidor. Que la migración no lo ponga sola es a propósito: una
   migración que reparte privilegios según un correo escrito adentro
   es una migración que nadie vuelve a leer.

2. `password_requests`, la cola de "alguien no puede entrar". No es
   una llave y no se canjea por nada: el motivo largo está en
   `api/app/models/password_request.py`.

**ESTA MIGRACIÓN SÓLO AGREGA.** Una columna con valor por defecto y
una tabla nueva y vacía. No borra, no renombra, no toca una sola fila
de contabilidad. `downgrade` las saca a las dos y deja la base
exactamente como estaba.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import context, op

revision: str = "d9e5f1a2b3c4"
down_revision: str | None = "b8c4d2e5f3a1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _esquema() -> str:
    esquema = context.get_context().version_table_schema
    assert esquema, "la migración necesita un esquema explícito"
    return esquema


def upgrade() -> None:
    e = _esquema()

    # 1 · el portón
    op.add_column(
        "profiles",
        sa.Column(
            "is_admin",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
        schema=e,
    )

    # 2 · la cola
    op.create_table(
        "password_requests",
        sa.Column(
            "id",
            sa.dialects.postgresql.UUID(as_uuid=False),
            nullable=False,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("user_id", sa.dialects.postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column("state", sa.Text(), nullable=False, server_default=sa.text("'pendiente'")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("attended_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id", name="pk_password_requests"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["auth.users.id"],
            name="fk_password_requests_user_id_users",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "state in ('pendiente', 'atendido', 'descartado')",
            name="ck_password_requests_state",
        ),
        schema=e,
    )

    op.create_index("ix_password_requests_user_id", "password_requests", ["user_id"], schema=e)
    op.execute(
        f"""
        create index ix_password_requests_pendientes
          on "{e}".password_requests (created_at)
          where state = 'pendiente';
        """
    )

    # RLS, igual que en toda tabla de datos de usuario. Acá no la
    # necesita ningún endpoint de usuario —la escribe el endpoint
    # público con el rol dueño y la lee el administrador—, pero va
    # puesta por la misma razón que en `password_resets`: para que el
    # día que alguien reparta permisos por defecto, esta tabla no
    # quede abierta sin que nadie lo haya decidido.
    op.execute(f'alter table "{e}".password_requests enable row level security;')
    op.execute(f'alter table "{e}".password_requests force row level security;')
    op.execute(
        f"""
        create policy own_password_requests on "{e}".password_requests
          for all
          using (user_id = (select auth.uid()))
          with check (user_id = (select auth.uid()));
        """
    )


def downgrade() -> None:
    """Deja la base como estaba antes de la Fase 22.

    Se pierde la cola de pedidos pendientes —que son avisos, no datos
    de contabilidad— y quien fuera administrador deja de serlo. Ningún
    movimiento, mes, categoría ni sesión se toca.
    """
    e = _esquema()

    op.execute(f'drop policy if exists own_password_requests on "{e}".password_requests;')
    op.execute(f'drop index if exists "{e}".ix_password_requests_pendientes;')
    op.drop_index("ix_password_requests_user_id", table_name="password_requests", schema=e)
    op.drop_table("password_requests", schema=e)
    op.drop_column("profiles", "is_admin", schema=e)
