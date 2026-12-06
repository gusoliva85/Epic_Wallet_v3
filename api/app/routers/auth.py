"""Endpoints de sesión · F17-T02.

Referencia: 02_Documento_Tecnico.md §8

**Este router es público**: se monta fuera del `APIRouter` que exige
`current_user_id`. Tiene que serlo —quien va a entrar todavía no tiene
token—, y es la única parte de la API que vive afuera de esa puerta.
Por eso cada endpoint de acá valida por su cuenta lo que los demás dan
por hecho.

La excepción es `PUT /api/auth/password`, que sí pide sesión: cambiar
la contraseña es algo que hace alguien que ya entró.

LOS NOMBRES DE LOS CAMPOS SON LOS DE ANTES

`access_token`, `refresh_token`, `expires_in`. No se renombraron al
castellano, aunque el resto del código lo esté: son el contrato con el
frontend, y mantenerlos es lo que permite reemplazar la librería del
proveedor sin tocar las pantallas.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from ..core.db import get_session
from ..core.limites import Limitador
from ..core.security import UsuarioActual
from ..repos import admin as repo_admin
from ..repos import auth as repo_auth
from ..schemas.auth import (
    CambioDeClave,
    Credenciales,
    PedidoAnotado,
    PedidoDeClave,
    Renovacion,
    RespuestaDeSesion,
    Restablecimiento,
    Salida,
    UsuarioDeLaSesion,
)
from ..services import sesiones

router = APIRouter(prefix="/auth", tags=["sesión"])

Db = Annotated[Session, Depends(get_session)]

#: Tres pedidos de contraseña por hora y por dirección de origen.
#: Tres es más que suficiente para alguien que se equivocó de correo,
#: y corta en seco a quien quiera llenar la cola del administrador.
_PEDIDOS = Limitador(cuantos=3, segundos=3600)


def _respuesta(s: sesiones.Sesion) -> RespuestaDeSesion:
    return RespuestaDeSesion(
        access_token=s.token_de_acceso,
        refresh_token=s.token_de_renovacion,
        expires_in=s.vence_en,
        user=UsuarioDeLaSesion(id=s.usuario_id, email=s.email),
    )


@router.post(
    "/signup",
    response_model=RespuestaDeSesion,
    status_code=status.HTTP_201_CREATED,
    summary="Crear una cuenta y entrar",
)
def signup(datos: Credenciales, db: Db) -> RespuestaDeSesion:
    """Da de alta la cuenta y la deja adentro.

    No hay confirmación por correo porque no hay correo: el servidor no
    manda mensajes a propósito (General §48.1). La cuenta queda usable
    en el acto, con su perfil y sus 21 categorías creados por el
    trigger de la base.
    """
    return _respuesta(sesiones.registrar(db, datos.email, datos.password))


@router.post(
    "/login",
    response_model=RespuestaDeSesion,
    summary="Entrar",
)
def login(datos: Credenciales, db: Db) -> RespuestaDeSesion:
    return _respuesta(sesiones.ingresar(db, datos.email, datos.password))


@router.post(
    "/refresh",
    response_model=RespuestaDeSesion,
    summary="Renovar la sesión",
)
def refresh(datos: Renovacion, db: Db) -> RespuestaDeSesion:
    """Canjea el token de renovación por un par nuevo.

    El viejo se quema. Si vuelve a aparecer, se corta la cadena entera:
    el detalle está en `services/sesiones.py`.
    """
    return _respuesta(sesiones.renovar(db, datos.refresh_token))


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Cerrar sesión",
)
def logout(datos: Salida, db: Db) -> None:
    """Siempre devuelve 204, haya o no algo que cortar.

    Cerrar sesión no puede fallar: un error acá dejaría a la persona
    con la pantalla trabada y la sesión abierta.
    """
    sesiones.salir(db, datos.refresh_token)


@router.post(
    "/reset",
    response_model=RespuestaDeSesion,
    summary="Poner una contraseña nueva con un enlace",
)
def reset(datos: Restablecimiento, db: Db) -> RespuestaDeSesion:
    """Canjea un enlace de un solo uso por una contraseña nueva.

    Es público porque quien llega acá, por definición, no puede entrar.
    Lo que lo protege no es una sesión: es que el token tiene 32 bytes
    de azar, vale media hora, se quema al usarse y **no hay forma de
    pedir uno desde afuera**. Los enlaces los emite `app.cli` dentro
    del servidor.
    """
    return _respuesta(sesiones.restablecer(db, datos.token, datos.new_password))


@router.put(
    "/password",
    response_model=RespuestaDeSesion,
    summary="Cambiar la contraseña",
)
def cambiar_password(datos: CambioDeClave, usuario: UsuarioActual, db: Db) -> RespuestaDeSesion:
    """Pide la contraseña actual y devuelve una sesión nueva.

    Todas las demás sesiones de la cuenta se caen. Es el punto de
    cambiar una contraseña: si alguien había entrado con la vieja,
    tiene que quedar afuera.
    """
    return _respuesta(
        sesiones.cambiar_clave(db, usuario, datos.current_password, datos.new_password)
    )


@router.post(
    "/pedir-clave",
    response_model=PedidoAnotado,
    summary="Avisar que no se puede entrar",
)
def pedir_clave(datos: PedidoDeClave, pedido: Request, db: Db) -> PedidoAnotado:
    """Deja el aviso en la cola del administrador. **No emite nada.**

    LA DISTINCIÓN QUE SOSTIENE TODO ESTO: un enlace de contraseña es
    una llave, y por eso sólo lo emite el administrador adentro del
    servidor; esto es un golpe en la puerta, y por eso puede venir de
    afuera sin token. Quien llama acá no recibe ningún secreto: recibe
    `{"ok": true}`, exista o no la cuenta.

    De ahí salen las tres reglas:

    1. **La respuesta es siempre la misma.** Si cambiara según el
       correo, cualquiera podría averiguar quién tiene cuenta.
    2. **Tres por hora y por origen.** Lo de arriba, sin esto, es un
       botón para llenarle la cola a Gustavo.
    3. **Un pendiente por cuenta.** Lo garantiza `anotar_pedido`: diez
       clics son un aviso, no diez.

    No manda ningún correo: no hay servidor de correo en el proyecto y
    no se agrega uno para esto. El aviso aparece en la pantalla del
    administrador y el enlace se entrega por donde ya se entregaba.
    """
    origen = pedido.client.host if pedido.client else "desconocido"
    if not _PEDIDOS.permitido(origen):
        return PedidoAnotado()

    usuario = repo_auth.buscar_por_correo(db, datos.email)
    if usuario is not None:
        repo_admin.anotar_pedido(db, usuario.id)

    return PedidoAnotado()
