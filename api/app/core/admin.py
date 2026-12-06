"""El portón del administrador · F22-T01.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

POR QUÉ ESTO EXISTE EN UN ARCHIVO SOLO. El administrador es el único
lugar del proyecto que mira **todas** las cuentas, y eso es lo
contrario de la única regla de seguridad que no se negocia. Un permiso
así no puede estar repartido: tiene que vivir en una función, con el
motivo escrito al lado, para que cualquiera que lo cambie sepa lo que
está cambiando.

CÓMO SE SOSTIENE, EN DOS PIEZAS

1. **La dependencia de acá.** Verifica el token como cualquier
   endpoint privado y además lee `profiles.is_admin`. Esa columna no
   la escribe ninguna pantalla ni ningún endpoint: se pone con
   `python -m app.cli admin <correo>`, o sea entrando al servidor.

2. **Lo que el administrador puede pedir.** Sus endpoints devuelven
   cuentas y fechas, nunca un importe ni una descripción. Eso no lo
   cuida esta función —la cuida cada endpoint y el test que los
   recorre todos— pero es la mitad que hace que la otra sea
   tolerable: una puerta que ve todo, a un cuarto donde no hay nada
   personal.

CONTESTA 404, NO 403, y es a propósito. Un 403 confirma que la ruta
existe; un 404 no dice nada. Quien no es administrador no tiene por
qué enterarse de que hay un administrador.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models.profile import Profile
from .db import get_session
from .security import Usuario, UsuarioDelToken


def _no_existe() -> HTTPException:
    """La misma respuesta que daría una ruta que no está."""
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not Found")


def admin_actual(
    usuario: UsuarioDelToken,
    db: Annotated[Session, Depends(get_session)],
) -> Usuario:
    """El usuario de la petición, si es administrador. Si no, 404.

    Se consulta la base en cada petición y no se mira el token: que
    alguien deje de ser administrador tiene que surtir efecto en el
    acto, no cuando se le venza la sesión.
    """
    es_admin = db.execute(
        select(Profile.is_admin).where(Profile.id == usuario.id)
    ).scalar_one_or_none()

    if not es_admin:
        raise _no_existe()

    return usuario


#: La dependencia que protege todo `/api/admin/*`. Va en el enrutador,
#: no en cada función: una ruta nueva nace cerrada sin que nadie tenga
#: que acordarse.
AdminActual = Annotated[Usuario, Depends(admin_actual)]


def sesion_de_admin(
    admin: AdminActual,
    db: Annotated[Session, Depends(get_session)],
) -> Session:
    """La sesión que ve todas las cuentas.

    ES LA ÚNICA DEL PROYECTO QUE NO ACTIVA RLS, y por eso pide
    `AdminActual` antes de existir: no se puede obtener esta sesión
    sin haber pasado el portón, porque FastAPI resuelve primero la
    dependencia de arriba. Un endpoint que la pida sin ser de
    administrador ya contestó 404 antes de llegar al cuerpo.

    Las consultas que corren acá están en `repos/admin.py`, y lo que
    las hace tolerables es lo que devuelven: cuentas y fechas, nunca
    un importe. Ese archivo lo explica.
    """
    return db


#: Para los endpoints de `/api/admin/*` que miran más de una cuenta.
SesionDeAdmin = Annotated[Session, Depends(sesion_de_admin)]
