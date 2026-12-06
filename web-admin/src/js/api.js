/* Cliente de API del administrador · F22-T05
   Referencia: `documentacion/03_Roadmap.md` · Fase 22

   ES PROPIO Y NO EL DE LA BILLETERA, a propósito. El de la billetera
   sabe de rutas por hash, del enrutador y de la pantalla de acceso:
   importarlo acá habría obligado a tocarlo para que entendiera un
   segundo caso, y la consigna de esta fase es no tocar la billetera.
   Lo que sí se comparte es todo lo que no es lógica: los tres CSS y
   las piezas sueltas de `compartido/`.

   Es más chico porque hace menos: acá no hay nada que se pueda perder
   si una llamada falla. Todo es de lectura salvo tres botones, y los
   tres se pueden volver a apretar. */

/* En `localStorage` y no en memoria: si no, recargar la pantalla
   obliga a entrar de nuevo. Es el mismo criterio que la billetera, y
   el mismo riesgo asumido, con la diferencia de que acá no hay ningún
   dato de nadie guardado. */
const CLAVE = "epic-wallet-admin";

/** Error de cualquier llamada. Siempre trae un mensaje en español. */
export class ErrorDeApi extends Error {
  constructor(mensaje, estado, codigo) {
    super(mensaje);
    this.name = "ErrorDeApi";
    this.estado = estado;
    this.codigo = codigo;
  }
}

let sesion = leer();

function leer() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    return crudo ? JSON.parse(crudo) : null;
  } catch {
    return null;
  }
}

function guardar(nueva) {
  sesion = nueva;
  try {
    if (nueva) localStorage.setItem(CLAVE, JSON.stringify(nueva));
    else localStorage.removeItem(CLAVE);
  } catch {
    /* sin almacenamiento la sesión vale sólo para esta visita */
  }
}

export function hayTokenGuardado() {
  return Boolean(sesion?.access_token);
}

/** La llamada cruda. Devuelve el cuerpo ya parseado, o lanza. */
async function pedir(ruta, { metodo = "GET", cuerpo, conToken = true } = {}) {
  const cabeceras = {};
  if (cuerpo !== undefined) cabeceras["Content-Type"] = "application/json";
  if (conToken && sesion?.access_token) {
    cabeceras.Authorization = `Bearer ${sesion.access_token}`;
  }

  let r;
  try {
    r = await fetch(ruta, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorDeApi("No se pudo conectar. Revisá la red.", 0, "SIN_RED");
  }

  if (r.status === 204) return null;

  let datos = null;
  try {
    datos = await r.json();
  } catch {
    datos = null;
  }

  if (!r.ok) {
    const e = datos?.error ?? {};
    throw new ErrorDeApi(
      e.message || "No se pudo completar la operación.",
      r.status,
      e.code,
    );
  }
  return datos;
}

/** Igual que `pedir`, pero si da 401 intenta renovar una vez.
 *
 * Una sola vez: si el segundo intento también da 401, la sesión está
 * muerta y lo que corresponde es volver al login, no seguir
 * reintentando. Es la misma decisión que toma `web/src/js/api.js`. */
export async function api(ruta, opciones = {}) {
  try {
    return await pedir(ruta, opciones);
  } catch (err) {
    if (!(err instanceof ErrorDeApi) || err.estado !== 401) throw err;
    if (!sesion?.refresh_token) throw err;

    try {
      const nueva = await pedir("/api/auth/refresh", {
        metodo: "POST",
        cuerpo: { refresh_token: sesion.refresh_token },
        conToken: false,
      });
      guardar(nueva);
    } catch {
      guardar(null);
      throw err;
    }
    return pedir(ruta, opciones);
  }
}

/** Entra con correo y contraseña, y comprueba que la cuenta pase.
 *
 * Son dos pasos y no uno: el login de la billetera no sabe nada de
 * administradores —cualquiera entra— y `/api/admin/ping` es el que
 * decide. Si el ping da 404, la cuenta existe pero esto no es para
 * ella: se cierra la sesión acá mismo para no dejar un token dando
 * vueltas en una pantalla que no va a usar. */
export async function entrar(email, password) {
  const abierta = await pedir("/api/auth/login", {
    metodo: "POST",
    cuerpo: { email, password },
    conToken: false,
  });
  guardar(abierta);

  try {
    await pedir("/api/admin/ping");
  } catch (err) {
    await salir();
    if (err instanceof ErrorDeApi && err.estado === 404) {
      throw new ErrorDeApi(
        "Esa cuenta no tiene acceso a la administración.",
        404,
        "SIN_ACCESO",
      );
    }
    throw err;
  }
  return abierta.user;
}

/** Comprueba que la sesión guardada siga sirviendo. */
export async function sigueValiendo() {
  if (!hayTokenGuardado()) return false;
  try {
    await api("/api/admin/ping");
    return true;
  } catch {
    guardar(null);
    return false;
  }
}

export async function salir() {
  const token = sesion?.refresh_token;
  guardar(null);
  if (!token) return;
  try {
    await pedir("/api/auth/logout", {
      metodo: "POST",
      cuerpo: { refresh_token: token },
      conToken: false,
    });
  } catch {
    /* cerrar sesión no puede fallar: el token local ya no está */
  }
}

/* ---------- las seis llamadas del administrador ---------- */

export const tablero = () => api("/api/admin/tablero");
export const unaCuenta = (id) => api(`/api/admin/usuarios/${id}`);
export const claveNueva = (id) =>
  api(`/api/admin/usuarios/${id}/clave-nueva`, { metodo: "POST" });
export const descartar = (id) =>
  api(`/api/admin/usuarios/${id}/descartar`, { metodo: "POST" });
export const cambiarEstado = (id, activa) =>
  api(`/api/admin/usuarios/${id}/activa`, { metodo: "POST", cuerpo: { activa } });
