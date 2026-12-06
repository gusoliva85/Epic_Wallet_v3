"""El pedido de contraseña · F22-T03.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

Este endpoint es público, así que lo que hay que probar no es que
funcione —eso se ve en la pantalla— sino las tres cosas que la
pantalla NO muestra:

1. que la respuesta sea idéntica exista o no la cuenta,
2. que no devuelva nunca nada que se parezca a un enlace o un token,
3. que diez clics dejen un aviso y no diez.
"""

from __future__ import annotations

import secrets
from collections.abc import Iterator

import pytest
from api.app.main import app
from api.app.routers.auth import _PEDIDOS
from fastapi.testclient import TestClient
from sqlalchemy import text

from tests.api.entorno import Cuenta, borrar_cuentas, crear_cuenta, motor_compartido

pytestmark = pytest.mark.api

RUTA = "/api/auth/pedir-clave"


@pytest.fixture
def alguien(esquema_de_pruebas: None) -> Iterator[Cuenta]:
    cuenta = crear_cuenta()
    yield cuenta
    borrar_cuentas(None, cuenta.uid)


@pytest.fixture(autouse=True)
def sin_limite_previo() -> Iterator[None]:
    """El limitador vive en memoria del proceso y lo comparten las
    pruebas. Se olvida el origen antes de cada una para que el orden
    en que corren no cambie el resultado."""
    _PEDIDOS.olvidar("testclient")
    yield
    _PEDIDOS.olvidar("testclient")


def _pedidos(uid: str) -> list[str]:
    motor = motor_compartido()
    with motor.begin() as con:
        con.execute(text("reset role"))
        return sorted(
            con.execute(
                text("select state from public.password_requests where user_id = :id"),
                {"id": uid},
            ).scalars()
        )


def test_la_respuesta_es_la_misma_exista_o_no_la_cuenta(alguien: Cuenta) -> None:
    """Si cambiara, el endpoint sería un probador de correos."""
    cliente = TestClient(app)
    existe = cliente.post(RUTA, json={"email": alguien.correo})
    no_existe = cliente.post(RUTA, json={"email": f"no.{secrets.token_hex(5)}@example.com"})

    assert existe.status_code == no_existe.status_code == 200
    assert existe.json() == no_existe.json() == {"ok": True}


def test_la_respuesta_no_trae_nada_parecido_a_una_llave(alguien: Cuenta) -> None:
    cuerpo = TestClient(app).post(RUTA, json={"email": alguien.correo}).json()
    assert set(cuerpo) == {"ok"}
    crudo = str(cuerpo).lower()
    for palabra in ("token", "enlace", "http", "recovery", alguien.uid):
        assert palabra.lower() not in crudo


def test_el_pedido_queda_anotado(alguien: Cuenta) -> None:
    assert _pedidos(alguien.uid) == []
    TestClient(app).post(RUTA, json={"email": alguien.correo})
    assert _pedidos(alguien.uid) == ["pendiente"]


def test_tres_clics_dejan_un_solo_aviso(alguien: Cuenta) -> None:
    """Un pendiente por cuenta: diez clics son un aviso, no diez."""
    cliente = TestClient(app)
    for _ in range(3):
        assert cliente.post(RUTA, json={"email": alguien.correo}).status_code == 200
    assert _pedidos(alguien.uid) == ["pendiente"]


def test_pasado_el_limite_sigue_respondiendo_lo_mismo(alguien: Cuenta) -> None:
    """Frenar no puede ser una señal.

    Un 429 le diría a quien insiste que acertó el camino. Se responde
    `{"ok": true}` igual y no se anota nada más.
    """
    cliente = TestClient(app)
    for _ in range(5):
        r = cliente.post(RUTA, json={"email": alguien.correo})
        assert r.status_code == 200
        assert r.json() == {"ok": True}


def test_un_correo_mal_escrito_no_revienta() -> None:
    cliente = TestClient(app)
    assert cliente.post(RUTA, json={"email": "nada"}).status_code == 200
    assert cliente.post(RUTA, json={}).status_code == 422
