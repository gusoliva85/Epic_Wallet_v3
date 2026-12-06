"""Creación de la aplicación FastAPI.

Punto de entrada: `uvicorn app.main:app`, que es lo que arranca el
contenedor. En la máquina de desarrollo, lo mismo con `--reload`
desde `api/`.

Referencia: 02_Documento_Tecnico.md §5, §9, §16.1
"""

from __future__ import annotations

import logging
import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import settings
from .core.errors import registrar_manejadores
from .core.security import current_user_id
from .routers import (
    admin,
    auth,
    categories,
    dashboard,
    dues,
    health,
    investments,
    me,
    months,
    patrimony,
    respaldo,
    transactions,
)
from .routers import settings as settings_router

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(levelname)-5.5s [%(name)s] %(message)s",
)
log = logging.getLogger("epic_wallet")


def _verificar_arranque() -> None:
    """Un único control: que haya un esquema donde escribir.

    El proyecto usa **un solo esquema** (`public`). No hay entorno de
    desarrollo separado, así que no hay cruce posible entre esquemas que
    haya que vigilar. Lo único que no puede faltar es el esquema mismo.
    """
    if not settings.es_sqlite and not settings.esquema:
        log.critical("DB_SCHEMA vacía: no hay esquema donde leer ni escribir.")
        sys.exit(1)


@asynccontextmanager
async def ciclo_de_vida(_: FastAPI) -> AsyncIterator[None]:
    _verificar_arranque()
    destino = "SQLite" if settings.es_sqlite else f"esquema '{settings.esquema}'"
    log.info("Epic Wallet %s · %s · %s", settings.APP_VERSION, settings.APP_ENV, destino)
    for aviso in settings.validar_coherencia():
        log.warning("configuración: %s", aviso)
    yield
    log.info("apagando")


def crear_app() -> FastAPI:
    app = FastAPI(
        title="Epic Wallet API",
        version=settings.APP_VERSION,
        description="API de la aplicación personal de gestión financiera.",
        lifespan=ciclo_de_vida,
        # La documentación interactiva sólo fuera de producción.
        docs_url=None if settings.es_produccion else "/api/docs",
        redoc_url=None,
        openapi_url=None if settings.es_produccion else "/api/openapi.json",
        root_path="",
    )

    # En producción el frontend y la API comparten dominio, así que no
    # hay CORS. Esto es sólo para el desarrollo local, donde el frontend
    # se sirve en otro puerto.
    if settings.origenes_permitidos and not settings.es_produccion:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.origenes_permitidos,
            allow_credentials=True,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
            allow_headers=["Authorization", "Content-Type"],
        )

    registrar_manejadores(app)

    # Todas las rutas bajo /api. El proxy de borde manda /api/* acá.
    #
    # `/api/health` es la ÚNICA pública: sirve para saber si el
    # despliegue vive, y pedirle una sesión para eso no tendría sentido.
    app.include_router(health.router, prefix="/api")

    # `/api/auth` también es pública, y no puede no serlo: quien va a
    # entrar todavía no tiene token. Es la única otra excepción, y cada
    # endpoint de ahí valida por su cuenta lo que los demás dan por
    # hecho. La excepción de la excepción es `PUT /auth/password`, que
    # pide la sesión con su propia dependencia.
    app.include_router(auth.router, prefix="/api")

    # Y todo lo demás cuelga de un enrutador que exige la sesión. La
    # dependencia está acá y no en cada endpoint a propósito: una ruta
    # nueva nace protegida sin que nadie tenga que acordarse. El olvido
    # más caro de una API es el endpoint al que no le pusieron el
    # guardia, y así ese olvido no es posible.
    # El administrador cuelga aparte y con SU PROPIO guardia, que no es
    # el de la sesión sino el de `is_admin`. No va dentro de `privado`
    # porque entonces tendría dos dependencias haciendo lo mismo y la
    # de adentro decidiría el código de respuesta: `privado` contesta
    # 401 "hace falta iniciar sesión", y acá lo que corresponde es un
    # 404 que no delate que la ruta existe. Ver `core/admin.py`.
    app.include_router(admin.router, prefix="/api")

    privado = APIRouter(prefix="/api", dependencies=[Depends(current_user_id)])
    privado.include_router(me.router)
    privado.include_router(months.router)
    privado.include_router(categories.router)
    privado.include_router(dues.router)
    privado.include_router(transactions.router)
    privado.include_router(dashboard.router)
    privado.include_router(patrimony.router)
    privado.include_router(investments.router)
    privado.include_router(settings_router.router)
    privado.include_router(respaldo.router)
    app.include_router(privado)

    return app


app = crear_app()
