"""El limitador de intentos · F22-T03.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

Es una función pura con un reloj inyectado, así que se prueba sin
esperar una hora. Vale la prueba porque la ventana corrediza es
exactamente el tipo de cosa que parece bien y se equivoca en el borde,
y mirar la pantalla no lo muestra.
"""

from __future__ import annotations

from api.app.core.limites import Limitador


def test_deja_pasar_los_primeros_y_frena_el_siguiente() -> None:
    lim = Limitador(cuantos=3, segundos=3600)
    assert [lim.permitido("x", ahora=0) for _ in range(3)] == [True, True, True]
    assert lim.permitido("x", ahora=0) is False


def test_cada_clave_cuenta_por_separado() -> None:
    lim = Limitador(cuantos=1, segundos=60)
    assert lim.permitido("a", ahora=0) is True
    assert lim.permitido("a", ahora=0) is False
    assert lim.permitido("b", ahora=0) is True


def test_la_ventana_corre() -> None:
    """Pasada la ventana vuelve a haber lugar, y no de golpe: entra
    uno por cada intento que sale."""
    lim = Limitador(cuantos=2, segundos=100)
    assert lim.permitido("x", ahora=0) is True
    assert lim.permitido("x", ahora=50) is True
    assert lim.permitido("x", ahora=60) is False
    # A los 101 ya salió el de los 0, pero el de los 50 sigue adentro.
    assert lim.permitido("x", ahora=101) is True
    assert lim.permitido("x", ahora=102) is False
    # A los 151 salió también el de los 50.
    assert lim.permitido("x", ahora=151) is True


def test_el_borde_exacto_no_libera() -> None:
    """A los 60 segundos justos de una ventana de 60 todavía cuenta.

    Es la decisión que hay que fijar: la comparación es `>` y no `>=`,
    así que el intento de los 0 sale recién pasado el segundo 60.
    """
    lim = Limitador(cuantos=1, segundos=60)
    assert lim.permitido("x", ahora=0) is True
    assert lim.permitido("x", ahora=60) is False
    assert lim.permitido("x", ahora=60.001) is True


def test_olvidar_limpia_una_sola_clave() -> None:
    lim = Limitador(cuantos=1, segundos=60)
    lim.permitido("a", ahora=0)
    lim.permitido("b", ahora=0)
    lim.olvidar("a")
    assert lim.permitido("a", ahora=0) is True
    assert lim.permitido("b", ahora=0) is False
