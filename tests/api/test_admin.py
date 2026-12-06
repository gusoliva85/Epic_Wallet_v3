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


# ===================================================================
#  Lo que lee · F22-T02
# ===================================================================


def _anotar_pedido(uid: str) -> None:
    """Un pedido de contraseña en la cola, puesto a mano.

    El endpoint público que lo crea es F22-T03; acá hace falta la fila
    para probar que el tablero la cuenta y que atenderla la cierra.
    """
    motor = motor_compartido()
    with motor.begin() as con:
        con.execute(text("reset role"))
        con.execute(
            text(
                "insert into public.password_requests (user_id, state) "
                "values (:id, 'pendiente')"
            ),
            {"id": uid},
        )


def _estados_de_pedidos(uid: str) -> list[str]:
    motor = motor_compartido()
    with motor.begin() as con:
        con.execute(text("reset role"))
        filas = con.execute(
            text("select state from public.password_requests where user_id = :id"),
            {"id": uid},
        ).scalars()
        return sorted(filas)


def test_el_tablero_ve_todas_las_cuentas(jefe: Cuenta, comun: Cuenta) -> None:
    """La única consulta del proyecto que cruza cuentas.

    Todo lo demás filtra por `user_id`; esto tiene que ver a los dos,
    porque si viera sólo al administrador la pantalla no serviría.
    """
    r = _cliente().get("/api/admin/tablero", headers=jefe.cabeceras)
    assert r.status_code == 200
    cuerpo = r.json()

    ids = {c["id"] for c in cuerpo["cuentas"]}
    assert {jefe.uid, comun.uid} <= ids
    assert cuerpo["resumen"]["cuentas"] >= 2


def test_el_tablero_cuenta_los_pedidos_en_cola(jefe: Cuenta, comun: Cuenta) -> None:
    antes = _cliente().get("/api/admin/tablero", headers=jefe.cabeceras).json()
    _anotar_pedido(comun.uid)
    despues = _cliente().get("/api/admin/tablero", headers=jefe.cabeceras).json()

    assert despues["resumen"]["pedidos"] == antes["resumen"]["pedidos"] + 1
    fila = next(c for c in despues["cuentas"] if c["id"] == comun.uid)
    assert fila["pide_clave"] is True


def test_una_cuenta_sin_datos_no_miente_con_ceros(jefe: Cuenta, comun: Cuenta) -> None:
    """Una cuenta recién creada tiene cero movimientos y ningún
    último movimiento. Que `ultimo_movimiento` venga en `null` y no en
    una fecha inventada es lo que hace legible la pantalla."""
    r = _cliente().get(f"/api/admin/usuarios/{comun.uid}", headers=jefe.cabeceras)
    assert r.status_code == 200
    c = r.json()
    assert c["movimientos"] == 0
    assert c["meses"] == 0
    assert c["ultimo_movimiento"] is None
    assert c["activa"] is True
    assert c["es_admin"] is False
    # El trigger de alta le deja sus 21 categorías.
    assert c["categorias"] > 0


def test_una_cuenta_que_no_existe_da_404(jefe: Cuenta) -> None:
    import uuid

    r = _cliente().get(f"/api/admin/usuarios/{uuid.uuid4()}", headers=jefe.cabeceras)
    assert r.status_code == 404


def test_la_cuenta_comun_no_puede_mirar_a_nadie(comun: Cuenta, jefe: Cuenta) -> None:
    """La prueba que importa: el aislamiento no se rompe por acá."""
    for ruta in (
        "/api/admin/tablero",
        f"/api/admin/usuarios/{jefe.uid}",
    ):
        assert _cliente().get(ruta, headers=comun.cabeceras).status_code == 404


# ===================================================================
#  Las dos que escriben
# ===================================================================


def test_el_enlace_de_clave_sale_una_vez_y_cierra_el_pedido(
    jefe: Cuenta, comun: Cuenta
) -> None:
    _anotar_pedido(comun.uid)

    r = _cliente().post(
        f"/api/admin/usuarios/{comun.uid}/clave-nueva", headers=jefe.cabeceras
    )
    assert r.status_code == 200
    cuerpo = r.json()
    assert cuerpo["email"] == comun.correo
    assert cuerpo["minutos"] > 0
    assert "token_hash=" in cuerpo["enlace"]
    assert cuerpo["enlace"].startswith("https://")

    assert _estados_de_pedidos(comun.uid) == ["atendido"]

    # Y el tablero ya no lo muestra en cola.
    fila = next(
        c
        for c in _cliente().get("/api/admin/tablero", headers=jefe.cabeceras).json()["cuentas"]
        if c["id"] == comun.uid
    )
    assert fila["pide_clave"] is False


def test_descartar_apaga_el_aviso_sin_emitir_nada(jefe: Cuenta, comun: Cuenta) -> None:
    _anotar_pedido(comun.uid)

    r = _cliente().post(
        f"/api/admin/usuarios/{comun.uid}/descartar", headers=jefe.cabeceras
    )
    assert r.status_code == 200
    assert r.json()["pide_clave"] is False
    assert _estados_de_pedidos(comun.uid) == ["descartado"]


def test_desactivar_y_volver_a_activar(jefe: Cuenta, comun: Cuenta) -> None:
    cliente = _cliente()
    apagada = cliente.post(
        f"/api/admin/usuarios/{comun.uid}/activa",
        json={"activa": False},
        headers=jefe.cabeceras,
    )
    assert apagada.status_code == 200
    assert apagada.json()["activa"] is False

    prendida = cliente.post(
        f"/api/admin/usuarios/{comun.uid}/activa",
        json={"activa": True},
        headers=jefe.cabeceras,
    )
    assert prendida.status_code == 200
    assert prendida.json()["activa"] is True


def test_el_administrador_no_se_puede_desactivar_a_si_mismo(jefe: Cuenta) -> None:
    """Sería la única acción sin vuelta atrás de toda la pantalla."""
    r = _cliente().post(
        f"/api/admin/usuarios/{jefe.uid}/activa",
        json={"activa": False},
        headers=jefe.cabeceras,
    )
    assert r.status_code == 409

    # Y sigue entrando.
    assert _cliente().get("/api/admin/ping", headers=jefe.cabeceras).status_code == 200


def test_las_dos_que_escriben_tampoco_las_puede_llamar_una_comun(
    comun: Cuenta, jefe: Cuenta
) -> None:
    cliente = _cliente()
    assert (
        cliente.post(
            f"/api/admin/usuarios/{jefe.uid}/clave-nueva", headers=comun.cabeceras
        ).status_code
        == 404
    )
    assert (
        cliente.post(
            f"/api/admin/usuarios/{jefe.uid}/activa",
            json={"activa": False},
            headers=comun.cabeceras,
        ).status_code
        == 404
    )


def test_ninguna_ruta_de_admin_se_le_escapa_a_una_cuenta_comun(
    comun: Cuenta, jefe: Cuenta
) -> None:
    """El barrido que `test_aislamiento_f11.py` no puede hacer.

    Ese archivo prueba que nadie alcance un recurso AJENO, y excluye
    `/api/admin/*` porque ahí el id ajeno es el punto del endpoint.
    La exclusión se paga acá: se recorren todas las rutas de
    administrador que hay registradas —del esquema, no de una lista— y
    con el token de una cuenta común ninguna puede responder otra cosa
    que 404.
    """
    cliente = _cliente()
    rutas = _rutas_admin()
    assert rutas

    cuerpos: list[str] = []
    for plantilla in rutas:
        ruta = plantilla.replace("{user_id}", jefe.uid)
        for metodo in app.openapi()["paths"][plantilla]:
            if metodo not in {"get", "post", "put", "patch", "delete"}:
                continue
            r = cliente.request(metodo.upper(), ruta, json={"activa": True}, headers=comun.cabeceras)
            assert r.status_code == 404, f"{metodo.upper()} {ruta} devolvió {r.status_code}"
            cuerpos.append(r.text)

    # Y todas contestan lo mismo: la respuesta no distingue entre
    # «no existe» y «existe pero no es para vos».
    assert len(set(cuerpos)) == 1, cuerpos
