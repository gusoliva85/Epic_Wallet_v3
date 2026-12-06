"""Un limitador de intentos, en memoria · F22-T03.

Referencia: `documentacion/03_Roadmap.md` · Fase 22

LO SIMPLE QUE ALCANZA A ESTA ESCALA. Son pocos usuarios conocidos y un
solo proceso de API: un diccionario en memoria frena a quien aprieta
el botón cincuenta veces, que es el único abuso realista acá. No hay
Redis, no hay tabla, no hay nada que mantener.

Lo que NO hace, y hay que saberlo antes de usarlo para otra cosa: no
sobrevive a un reinicio del contenedor, y con dos procesos cada uno
cuenta por su lado. Para el pedido de contraseña da igual —lo único
que puede pasar de más es una fila en la cola del administrador—, pero
para el login no alcanzaría.

Es una ventana corrediza: se guardan los momentos de cada intento y se
tiran los que ya salieron de la ventana. Sin tarea de limpieza: cada
consulta limpia su propia clave, y las claves que nadie vuelve a tocar
se borran cuando el diccionario pasa de `_MAXIMO_DE_CLAVES`.
"""

from __future__ import annotations

import time
from collections import deque

#: Cuántas claves distintas se recuerdan antes de hacer una limpieza.
_MAXIMO_DE_CLAVES = 2_000


class Limitador:
    """Cuántas veces se puede hacer algo por ventana de tiempo."""

    def __init__(self, *, cuantos: int, segundos: float) -> None:
        self.cuantos = cuantos
        self.segundos = segundos
        self._intentos: dict[str, deque[float]] = {}

    def permitido(self, clave: str, *, ahora: float | None = None) -> bool:
        """`True` si el intento entra, y lo anota. `False` si se pasó.

        Consultar ES gastar: no hay un `mirar` separado, para que no se
        pueda preguntar sin consumir y perder la cuenta.
        """
        t = time.monotonic() if ahora is None else ahora

        if len(self._intentos) > _MAXIMO_DE_CLAVES:
            self._limpiar(t)

        cola = self._intentos.setdefault(clave, deque())
        while cola and t - cola[0] > self.segundos:
            cola.popleft()

        if len(cola) >= self.cuantos:
            return False

        cola.append(t)
        return True

    def olvidar(self, clave: str) -> None:
        """Borra lo anotado para esa clave. Para las pruebas."""
        self._intentos.pop(clave, None)

    def _limpiar(self, t: float) -> None:
        for clave, cola in list(self._intentos.items()):
            while cola and t - cola[0] > self.segundos:
                cola.popleft()
            if not cola:
                del self._intentos[clave]
