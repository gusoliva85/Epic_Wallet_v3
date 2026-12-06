"""El portón del administrador · F22-T01.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

Lo que se prueba acá es lo que mirar la pantalla no muestra: que una
cuenta común **no pueda** entrar al administrador, y que cuando no
puede, la respuesta no delate que el administrador existe.

Lo otro que se prueba es la regla que define la fase: que ningún
endpoint de `/api/admin/*` sepa devolver un importe o una descripción.
Ese barrido recorre las rutas registradas y no una lista escrita a
mano, porque una lista se queda vieja justo cuando hace falta.
"""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from api.app.main import app
from fastapi.testclient import TestClient
from sqlalchemy import text

from tests.api.entorno import Cuenta, borrar_cuentas, crear_cuenta, motor_compartido

pytestmark = pytest.mark.api


def _nombrar_admin(uid: str, *, si: bool = True) -> None:
    motor = motor_compartido()
    with motor.begin() as con:
        con.execute(text("reset role"))
        con.execute(
            text("update public.profiles set is_admin = :v where id = :id"),
            {"v": si, "id": uid},
        )


@pytest.fixture
def comun(esquema_de_pruebas: None) -> Iterator[Cuenta]:
    """Una cuenta como la de cualquiera."""
    cuenta = crear_cuenta()
    yield cuenta
    borrar_cuentas(None, cuenta.uid)


@pytest.fixture
def jefe(esquema_de_pruebas: None) -> Iterator[Cuenta]:
    """Una cuenta con el permiso puesto."""
    cuenta = crear_cuenta()
    _nombrar_admin(cuenta.uid)
    yield cuenta
    borrar_cuentas(None, cuenta.uid)


def _cliente() -> TestClient:
    return TestClient(app)


def _rutas_admin() -> list[str]:
    """Las direcciones de administrador, leídas del esquema OpenAPI.

    Y no de `app.routes`: esta versión de FastAPI guarda los
    enrutadores incluidos sin desplegar y los prefijos sin resolver,
    así que armar la dirección a mano da cualquier cosa. El esquema lo
    resuelve FastAPI con las mismas reglas con que enruta de verdad.
    Es el mismo motivo que está escrito en `test_api_protegida.py`.
    """
    return [p for p in app.openapi()["paths"] if p.startswith("/api/admin/")]


# ===================================================================
#  El portón
# ===================================================================


def test_una_cuenta_comun_no_entra(comun: Cuenta) -> None:
    r = _cliente().get("/api/admin/ping", headers={"Authorization": f"Bearer {comun.token}"})
    assert r.status_code == 404


def test_y_no_se_entera_de_que_existe(comun: Cuenta) -> None:
    """404 y no 403: un 403 confirmaría que la ruta está ahí."""
    con_permiso = _cliente().get("/api/admin/ping", headers={"Authorization": "Bearer x"})
    sin_ruta = _cliente().get("/api/admin/no-existe-esto")
    de_la_comun = _cliente().get(
        "/api/admin/ping", headers={"Authorization": f"Bearer {comun.token}"}
    )

    assert de_la_comun.status_code == sin_ruta.status_code == 404
    assert de_la_comun.json() == sin_ruta.json()
    # Sin token es 401, que es otra cosa y está bien que lo sea.
    assert con_permiso.status_code == 401


def test_sin_token_no_entra() -> None:
    assert _cliente().get("/api/admin/ping").status_code == 401


def test_el_administrador_entra(jefe: Cuenta) -> None:
    r = _cliente().get("/api/admin/ping", headers={"Authorization": f"Bearer {jefe.token}"})
    assert r.status_code == 200
    assert r.json()["ok"] is True


def test_quitarle_el_permiso_surte_efecto_con_el_mismo_token(jefe: Cuenta) -> None:
    """El permiso se consulta en la base, no se lee del token.

    Si se leyera del token, quien deja de ser administrador seguiría
    entrando hasta que se le venza la sesión.
    """
    cabeceras = {"Authorization": f"Bearer {jefe.token}"}
    assert _cliente().get("/api/admin/ping", headers=cabeceras).status_code == 200

    _nombrar_admin(jefe.uid, si=False)

    assert _cliente().get("/api/admin/ping", headers=cabeceras).status_code == 404


# ===================================================================
#  La regla de la fase: acá no hay datos de nadie
# ===================================================================

#: Lo que una respuesta de administrador no puede contener nunca.
#: Son los nombres de los campos que llevan lo que una persona cargó.
PROHIBIDOS = {"amount", "description", "total_amount", "opening_balance", "closing_balance"}


def _campos_de_respuesta(esquema: dict, ruta: str) -> set[str]:
    """Los nombres de campo que esa ruta puede devolver.

    Se juntan los `properties` de los modelos de respuesta, siguiendo
    los `$ref`: el esquema de una ruta no trae los campos, trae el
    nombre del modelo. Mirar el nodo entero en crudo no sirve —ahí
    `description` es una palabra de OpenAPI, no un campo nuestro— y
    por eso se baja hasta las propiedades.
    """
    modelos = esquema.get("components", {}).get("schemas", {})
    campos: set[str] = set()
    vistos: set[str] = set()

    def bajar(nodo: object) -> None:
        if isinstance(nodo, dict):
            ref = nodo.get("$ref")
            if isinstance(ref, str):
                nombre = ref.rsplit("/", 1)[-1]
                if nombre not in vistos:
                    vistos.add(nombre)
                    bajar(modelos.get(nombre, {}))
                return
            propiedades = nodo.get("properties")
            if isinstance(propiedades, dict):
                campos.update(propiedades)
                for valor in propiedades.values():
                    bajar(valor)
            for clave, valor in nodo.items():
                if clave != "properties":
                    bajar(valor)
        elif isinstance(nodo, list):
            for x in nodo:
                bajar(x)

    for operacion in esquema["paths"][ruta].values():
        if isinstance(operacion, dict):
            bajar(operacion.get("responses", {}))
    return campos


def test_ninguna_ruta_de_admin_promete_un_dato_personal() -> None:
    """Se mira el esquema declarado, no una respuesta de ejemplo.

    Una respuesta de ejemplo depende de que haya datos cargados; el
    esquema dice lo que el endpoint PUEDE devolver, que es lo que hay
    que acotar.
    """
    rutas = _rutas_admin()
    assert rutas, "no hay ninguna ruta de administrador registrada"

    esquema = app.openapi()
    for ruta in rutas:
        campos = _campos_de_respuesta(esquema, ruta)
        assert campos, f"{ruta} no declara ningún campo de respuesta"
        prohibidos = campos & PROHIBIDOS
        assert not prohibidos, f"{ruta} promete devolver {sorted(prohibidos)}"


def test_la_prueba_de_arriba_sabe_fallar() -> None:
    """Que el barrido encuentre un campo prohibido cuando lo hay.

    Sin esto, `_campos_de_respuesta` podría devolver un conjunto vacío
    por un error tonto y la prueba anterior pasaría para siempre sin
    mirar nada.
    """
    falso = {
        "components": {
            "schemas": {"Movimiento": {"properties": {"amount": {}, "fecha": {}}}}
        },
        "paths": {
            "/api/admin/falso": {
                "get": {
                    "responses": {
                        "200": {
                            "content": {
                                "application/json": {
                                    "schema": {"$ref": "#/components/schemas/Movimiento"}
                                }
                            }
                        }
                    }
                }
            }
        },
    }
    campos = _campos_de_respuesta(falso, "/api/admin/falso")
    assert campos == {"amount", "fecha"}
    assert campos & PROHIBIDOS == {"amount"}


def test_las_rutas_de_admin_viven_todas_bajo_el_mismo_prefijo() -> None:
    """Una ruta de administrador fuera de `/api/admin/` no tendría el
    guardia, porque el guardia está puesto en el enrutador."""
    for ruta in app.openapi()["paths"]:
        if "admin" in ruta:
            assert ruta.startswith("/api/admin/"), ruta
