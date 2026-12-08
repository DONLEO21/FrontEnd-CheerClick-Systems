// Cierre de sesión por inactividad (RNF-010). Lo controla solo la interfaz: el backend aparte vence el token a las 5 h.
// La última actividad se guarda en localStorage para que todas las pestañas compartan la misma cuenta.
import { almacenSesion, RUTA_LOGIN } from '../api/client'

export const INACTIVIDAD_MS = 15 * 60 * 1000
export const AVISO_MS = 2 * 60 * 1000

export const RUTA_LOGIN_INACTIVIDAD = `${RUTA_LOGIN}&motivo=inactividad`

export const esRutaDeSesion = (pathname) => pathname !== '/' && !pathname.startsWith('/acceso')

/** Milisegundos que faltan para cerrar la sesión (0 o menos = ya venció), o null si no hay sesión. */
export function tiempoRestante() {
  if (!almacenSesion.token()) return null
  const ultima = almacenSesion.ultimaActividad()
  // Sesión sin marca (p. ej. iniciada antes de existir este control): se empieza a contar desde ahora
  if (!ultima) {
    almacenSesion.marcarActividad()
    return INACTIVIDAD_MS
  }
  return ultima + INACTIVIDAD_MS - Date.now()
}

/** Al abrir la app: si la sesión guardada venció con el navegador cerrado, se borra ANTES de pintar datos o llamar al backend. */
export function descartarSesionInactiva() {
  const restante = tiempoRestante()
  if (restante === null || restante > 0) return
  almacenSesion.limpiar()
  if (esRutaDeSesion(window.location.pathname)) window.history.replaceState(null, '', RUTA_LOGIN_INACTIVIDAD)
}
