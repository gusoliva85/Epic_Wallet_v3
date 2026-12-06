"""Pedidos de contraseña nueva · F22-T01.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

LA DIFERENCIA CON `password_resets`, QUE ES TODA LA GRACIA. Un
`password_reset` es **una llave**: vale media hora y abre la cuenta.
Un `password_request` es **un golpe en la puerta**: dice "alguien que
dice ser el dueño de esta cuenta no puede entrar", y nada más. No abre
nada, no se puede canjear por nada y caducar no le cambia el sentido.

Por eso ésta sí puede nacer de un endpoint público y la otra no.
Insertar una fila acá es lo máximo que puede lograr alguien de afuera,
y lo máximo que logra es que a Gustavo le aparezca un aviso.

El endpoint que la escribe contesta **siempre lo mismo**, exista o no
la cuenta: si contestara distinto sería una forma de averiguar quién
tiene cuenta en la aplicación.
"""

from __future__ import annotations

import datetime as dt

from sqlalchemy import DateTime, ForeignKey, Index, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base

#: Los estados por los que pasa un pedido. `pendiente` es el único que
#: se muestra como aviso; los otros dos son historia.
PENDIENTE = "pendiente"
ATENDIDO = "atendido"
DESCARTADO = "descartado"


class PasswordRequest(Base):
    """Alguien pidió poder cambiar su contraseña."""

    __tablename__ = "password_requests"

    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False), primary_key=True, server_default=func.gen_random_uuid()
    )

    user_id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("auth.users.id", ondelete="CASCADE"),
        nullable=False,
    )

    state: Mapped[str] = mapped_column(Text, nullable=False, server_default=PENDIENTE)

    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # Cuándo Gustavo apretó el botón. Con fecha acá, el aviso se apaga.
    attended_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))

    __table_args__ = (
        Index("ix_password_requests_user_id", "user_id"),
        # El índice que usa la pantalla: los pendientes, el más nuevo
        # primero. Parcial, porque los atendidos no se miran nunca.
        Index(
            "ix_password_requests_pendientes",
            "created_at",
            postgresql_where=state == PENDIENTE,
        ),
    )
