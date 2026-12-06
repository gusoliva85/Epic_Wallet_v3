"""El administrador · F22-T01 a T03.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

    GET   /api/admin/ping                      ¿esta sesión pasa?
    GET   /api/admin/tablero                   todo lo de la pantalla
    GET   /api/admin/usuarios/{id}             una cuenta
    POST  /api/admin/usuarios/{id}/clave-nueva el enlace, una vez
    POST  /api/admin/usuarios/{id}/activa      activar o desactivar
    POST  /api/admin/usuarios/{id}/descartar   sacar el pedido de la cola

REGLA DE ESTE ARCHIVO, y vale para todo lo que se agregue acá:
**ningún endpoint devuelve un importe, una descripción, un nombre de
categoría ni nada de lo que una persona cargó.** Devuelve cuentas y
fechas. No es una omisión de la pantalla: es que el dato no está en la
respuesta. Lo comprueba `tests/api/test_admin.py`, que recorre el
esquema de todas las rutas de este enrutador.

DE LAS SEIS, CUATRO SÓLO LEEN. Las dos que escriben no tocan ningún
dato de contabilidad: una emite un enlace de contraseña —lo mismo que
`python -m app.cli recuperar`— y la otra prende o apaga una cuenta.
Ninguna borra nada.
"""

from __future__ import annotations

import datetime as dt
from zoneinfo import ZoneInfo

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..core.admin import AdminActual, SesionDeAdmin
from ..core.config import get_settings
from ..core.errors import ErrorDeApi, conflicto, no_encontrado
from ..core.respaldos import evaluar, leer_constancia
from ..models.password_request import ATENDIDO, DESCARTADO
from ..repos import admin as repo
from ..schemas.admin import (
    Alta,
    CambioDeEstado,
    Cuenta,
    EnlaceDeClave,
    Resumen,
    Tablero,
)
from ..services import sesiones

router = APIRouter(prefix="/admin", tags=["admin"])

SITIO_POR_DEFECTO = "https://13-140-36-93.sslip.io"

# «Los últimos 7 días» se cuenta contra el día de Buenos Aires, no
# contra el del servidor: a las 22 de acá en UTC ya es mañana, y el
# conteo saltaría un día antes de tiempo.
ZONA = ZoneInfo("America/Argentina/Buenos_Aires")


class Saludo(BaseModel):
    """Lo mínimo para saber que la puerta abre y a nombre de quién."""

    ok: bool
    admin: str


def _sitio() -> str:
    return (get_settings().PUBLIC_APP_URL or SITIO_POR_DEFECTO).rstrip("/")


def _no_esta() -> ErrorDeApi:
    return no_encontrado("No hay ninguna cuenta con ese identificador.")


def _poner_activa(db: Session, user_id: str, activa: bool) -> None:
    """Prende o apaga la cuenta. Es la única escritura sobre `profiles`
    que hace el administrador, y no toca ninguna otra columna."""
    db.execute(
        text("update profiles set active = :a, updated_at = now() where id = cast(:id as uuid)"),
        {"a": activa, "id": user_id},
    )


def _a_schema(c: repo.Cuenta) -> Cuenta:
    return Cuenta(
        id=c.id,
        email=c.email,
        username=c.username,
        display_name=c.display_name,
        activa=c.activa,
        es_admin=c.es_admin,
        alta=c.alta,
        ultimo_ingreso=c.ultimo_ingreso,
        ultimo_movimiento=c.ultimo_movimiento,
        movimientos=c.movimientos,
        meses=c.meses,
        categorias=c.categorias,
        pide_clave=c.pide_clave,
    )


# ===================================================================
#  Leer
# ===================================================================


@router.get("/ping", summary="¿Esta sesión es de administrador?")
def ping(admin: AdminActual) -> Saludo:
    """Responde sólo si quien pregunta es administrador.

    Es lo que usa la pantalla de entrada para saber, después de un
    login correcto, si esta cuenta puede pasar o si hay que devolverla
    al login con «esta cuenta no tiene acceso».
    """
    return Saludo(ok=True, admin=admin.email or admin.id)


@router.get("/tablero", summary="Todo lo que muestra la pantalla")
def tablero(admin: AdminActual, db: SesionDeAdmin) -> Tablero:
    """Una sola llamada, igual que `/api/dashboard` en la billetera.

    Tres llamadas en serie desde un teléfono son tres esperas, y acá
    las tres cosas se dibujan juntas.
    """
    r = repo.resumen(db, dt.datetime.now(ZONA).date())

    # El estado del respaldo sale de la misma constancia que mira el
    # portón de las migraciones. Es el dato más útil de la pantalla:
    # es lo único que avisa si los respaldos dejaron de correr.
    veredicto = evaluar(leer_constancia(), dt.datetime.now(dt.UTC))

    return Tablero(
        resumen=Resumen(
            cuentas=r.cuentas,
            activas=r.activas,
            con_datos=r.con_datos,
            movieron_7=r.movieron_7,
            movieron_30=r.movieron_30,
            movimientos=r.movimientos,
            pedidos=r.pedidos,
            altas=[Alta(mes=m, cuantas=n) for m, n in r.altas],
            respaldo_horas=veredicto.horas,
            respaldo_verificado=veredicto.hay_red,
        ),
        cuentas=[_a_schema(c) for c in repo.listar(db)],
    )


@router.get("/usuarios/{user_id}", summary="Una cuenta")
def una_cuenta(user_id: str, admin: AdminActual, db: SesionDeAdmin) -> Cuenta:
    cuenta = repo.una(db, user_id)
    if cuenta is None:
        raise _no_esta()
    return _a_schema(cuenta)


# ===================================================================
#  Las dos que escriben
# ===================================================================


@router.post("/usuarios/{user_id}/clave-nueva", summary="Enlace de contraseña nueva")
def clave_nueva(user_id: str, admin: AdminActual, db: SesionDeAdmin) -> EnlaceDeClave:
    """Emite el enlace de un solo uso y cierra el pedido si lo había.

    Hace exactamente lo mismo que `python -m app.cli recuperar`, que
    es lo que venía haciendo Gustavo por consola. El enlace se
    devuelve **una vez** y no queda guardado en ninguna parte: la
    pantalla lo muestra, él lo copia, y si cierra sin copiarlo tiene
    que generar otro. Es lo mismo que pasa con la consola.

    PEDIR UNO QUEMA EL ANTERIOR, y usarlo tira todas las sesiones
    abiertas de esa cuenta. Las dos cosas las hace `emitir_enlace` y
    no cambian acá.
    """
    cuenta = repo.una(db, user_id)
    if cuenta is None:
        raise _no_esta()

    token = sesiones.emitir_enlace(db, cuenta.email)
    if token is None:  # pragma: no cover — la cuenta existe, se acaba de leer
        raise _no_esta()

    repo.cerrar_pedidos(db, user_id, ATENDIDO)

    return EnlaceDeClave(
        enlace=f"{_sitio()}/?token_hash={token}&type=recovery#/nueva-clave",
        minutos=sesiones.MINUTOS_DE_RECUPERACION,
        email=cuenta.email,
    )


@router.post("/usuarios/{user_id}/activa", summary="Activar o desactivar")
def cambiar_estado(
    user_id: str, datos: CambioDeEstado, admin: AdminActual, db: SesionDeAdmin
) -> Cuenta:
    """Prende o apaga una cuenta. No borra nada.

    Desactivar es reversible y deja todos los datos donde están; por
    eso existe esto y no existe «borrar la cuenta».

    NO SE PUEDE DESACTIVAR A SÍ MISMO: sería la única acción de esta
    pantalla sin vuelta atrás, porque después no habría con qué
    entrar a deshacerla.
    """
    if user_id == admin.id and not datos.activa:
        raise conflicto(
            "No podés desactivar tu propia cuenta: después no tendrías "
            "cómo volver a entrar para activarla."
        )

    cuenta = repo.una(db, user_id)
    if cuenta is None:
        raise _no_esta()

    _poner_activa(db, user_id, datos.activa)
    vuelta = repo.una(db, user_id)
    assert vuelta is not None
    return _a_schema(vuelta)


@router.post("/usuarios/{user_id}/descartar", summary="Sacar el pedido de la cola")
def descartar(user_id: str, admin: AdminActual, db: SesionDeAdmin) -> Cuenta:
    """Apaga el aviso sin emitir ningún enlace.

    Para cuando el pedido se resolvió por otro lado, o no era real.
    """
    cuenta = repo.una(db, user_id)
    if cuenta is None:
        raise _no_esta()
    repo.cerrar_pedidos(db, user_id, DESCARTADO)
    vuelta = repo.una(db, user_id)
    assert vuelta is not None
    return _a_schema(vuelta)


