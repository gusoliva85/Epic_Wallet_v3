"""El administrador · F22-T01.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

Por ahora, sólo la puerta. Los números llegan en F22-T02.

REGLA DE ESTE ARCHIVO, y vale para todo lo que se agregue acá:
**ningún endpoint de `/api/admin/*` devuelve un importe, una
descripción, un nombre de categoría ni nada de lo que una persona
cargó.** Devuelve cuentas y fechas. No es una omisión de la pantalla:
es que el dato no está en la respuesta. Lo comprueba
`tests/api/test_admin_sin_datos.py`, que recorre todas las rutas de
este enrutador.
"""

from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel

from ..core.admin import AdminActual

router = APIRouter(prefix="/admin", tags=["admin"])


class Saludo(BaseModel):
    """Lo mínimo para saber que la puerta abre y a nombre de quién."""

    ok: bool
    admin: str


@router.get("/ping", summary="¿Esta sesión es de administrador?")
def ping(admin: AdminActual) -> Saludo:
    """Responde sólo si quien pregunta es administrador.

    Es lo que usa la pantalla de entrada del administrador para saber,
    después de un login correcto, si esta cuenta puede pasar o si hay
    que devolverla al login con «esta cuenta no tiene acceso».
    """
    return Saludo(ok=True, admin=admin.email or admin.id)
