"""Lo que el administrador devuelve · F22-T02.

MIRÁ LO QUE NO ESTÁ. No hay `amount`, no hay `description`, no hay
nombre de categoría ni total de ningún mes. Son cuentas y fechas.

Estos modelos son la frontera: aunque alguien escribiera una consulta
que trajera de más, no habría por dónde sacarlo. `tests/api/
test_admin.py` recorre el esquema de todas las rutas de administrador
y falla si aparece cualquiera de esos campos.
"""

from __future__ import annotations

import datetime as dt

from pydantic import BaseModel, Field


class Cuenta(BaseModel):
    """Una cuenta, vista desde afuera."""

    id: str
    email: str
    username: str
    display_name: str | None = None
    activa: bool
    es_admin: bool
    alta: dt.datetime
    ultimo_ingreso: dt.datetime | None = None
    ultimo_movimiento: dt.date | None = None
    movimientos: int
    meses: int
    categorias: int
    pide_clave: bool


class Alta(BaseModel):
    """Cuántas cuentas se dieron de alta en un mes."""

    mes: str = Field(description="AAAA-MM")
    cuantas: int


class Resumen(BaseModel):
    """Los números de arriba de la pantalla."""

    cuentas: int
    activas: int
    con_datos: int
    movieron_7: int
    movieron_30: int
    movimientos: int
    pedidos: int
    altas: list[Alta]
    respaldo_horas: float | None = None
    respaldo_verificado: bool = False


class Tablero(BaseModel):
    """Todo lo que la pantalla necesita, en una sola llamada.

    Igual que `/api/dashboard` en la billetera, y por el mismo motivo:
    tres llamadas en serie desde un teléfono son tres esperas.
    """

    resumen: Resumen
    cuentas: list[Cuenta]


class EnlaceDeClave(BaseModel):
    """El enlace de contraseña nueva. Se muestra UNA vez."""

    enlace: str
    minutos: int
    email: str


class CambioDeEstado(BaseModel):
    """Activar o desactivar una cuenta."""

    activa: bool


class Pedido(BaseModel):
    """Lo que contesta el endpoint público de pedido.

    Siempre lo mismo, exista o no la cuenta.
    """

    ok: bool = True
