import { notificacionesApi } from '../api/notificaciones.api'
// Notificaciones del usuario autenticado. Backend: /api/notificaciones

const aNotificacion = (n) => ({
  id: n._id,
  tipo: n.tipo, // seguridad | perfil | cuenta | pago
  titulo: n.titulo ?? '',
  mensaje: n.mensaje,
  enlace: n.enlace ?? '', // ruta del frontend (p. ej. /atleta/pagos)
  leida: !!n.leida,
  fecha: n.createdAt,
})

export async function listarNotificaciones() {
  const r = await notificacionesApi.list()
  return { items: (r.data ?? []).map(aNotificacion), sinLeer: r.sinLeer ?? 0 }
}

// Solo el contador (liviano): lo consulta el polling de la campanita
export async function contarNotificacionesSinLeer() {
  const r = await notificacionesApi.contar()
  return r.data?.sinLeer ?? 0
}

// Aviso global al marcar como leídas: la campanita y la tarjeta Novedades del dashboard se ponen al día al instante,
// sin importar desde cuál de las dos se hizo. detail: { id } o { todas: true }
export const EVENTO_NOTIFICACIONES_LEIDAS = 'notificaciones:leidas'
const avisarLeidas = (detail) => {
  try { window.dispatchEvent(new CustomEvent(EVENTO_NOTIFICACIONES_LEIDAS, { detail })) } catch { /* sin ventana (pruebas) */ }
}

export async function marcarNotificacionLeida(id) {
  const r = await notificacionesApi.marcarLeida(id)
  avisarLeidas({ id })
  return r
}
export async function marcarTodasLeidas() {
  const r = await notificacionesApi.marcarTodasLeidas()
  avisarLeidas({ todas: true })
  return r
}
