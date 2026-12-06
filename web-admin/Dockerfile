# ============================================================
#  Compila el administrador y termina.
#
#  El mismo patrón que web/Dockerfile: contenedor efímero, no
#  queda Node corriendo en el servidor, deja el compilado en un
#  volumen que lee el proxy de borde.
#
#  COPIA `web/` TAMBIÉN, Y ES NECESARIO: el CSS del administrador
#  importa los tres archivos de estilo de la billetera desde su
#  lugar, y `scripts/compartir-admin.mjs` le lleva tres módulos de
#  JavaScript. Una sola fuente para las dos aplicaciones.
#
#  El contexto de build es la RAÍZ del repositorio.
# ============================================================
FROM node:20-alpine

WORKDIR /build

COPY package.json package-lock.json ./
RUN npm ci

COPY web/ ./web/
COPY web-admin/ ./web-admin/
COPY scripts/ ./scripts/

RUN npm run build:admin

CMD ["sh", "-c", "rm -rf /destino/* /destino/.[!.]* 2>/dev/null; cp -a /build/web-admin/. /destino/"]
