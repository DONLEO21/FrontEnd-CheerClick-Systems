import { mensualidadesApi } from "../api/mensualidades.api";
import { listarCompetencias } from "./horariosService";
import { listarPqrs } from "./pqrsService";
import { getPedidos } from "./PedidosService";
import { listarNotificaciones } from "./notificacionesService";

// Datos del dashboard del administrador, calculados con los endpoints que ya existen
// (/mensualidades, /competencias, /pqrs, /solicitud). No hay /dashboard/* en el backend: no hacen falta.

const hoyISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

/** Mensualidades del mes en curso por estado: { pagado, pendiente, vencido } (vencido = pendiente con fecha límite pasada). */
export async function cargarResumenPagos() {
  const { data } = await mensualidadesApi.list();
  const hoy = hoyISO();
  const mesActual = hoy.slice(0, 7);
  const delMes = (data ?? []).filter((m) => String(m.fechaGeneracion ?? "").slice(0, 7) === mesActual);
  const conteo = { pagado: 0, pendiente: 0, vencido: 0 };
  for (const m of delMes) {
    const estado = m.pago?.estado ?? "Pendiente";
    if (estado === "Pagado") conteo.pagado += 1;
    else if (estado === "Vencido" || (m.fechaVencimiento && String(m.fechaVencimiento).slice(0, 10) < hoy)) conteo.vencido += 1;
    else conteo.pendiente += 1;   // incluye "Pendiente de confirmación" (efectivo por confirmar)
  }
  return { ...conteo, total: delMes.length };
}

/** Próximos campeonatos activos (fecha de hoy en adelante), el más cercano primero. */
export async function cargarProximosCampeonatos() {
  const hoy = hoyISO();
  return (await listarCompetencias())
    .filter((c) => c.activa && c.fecha && c.fecha >= hoy)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

// Título de respaldo de una notificación que llega sin título, según su tipo
const TITULO_NOTIFICACION = { seguridad: "Aviso de seguridad", perfil: "Cambio en el perfil", cuenta: "Cambio en la cuenta", pago: "Aviso de pago" };

/**
 * Novedades reales, máximo lo que quepa en la tarjeta:
 *  · notificaciones del administrador, leídas o no (las no leídas llevan `nueva`): las mismas de la campanita, así la
 *    tarjeta nunca dice «no hay novedades» mientras la campanita tiene algo
 *  · tareas pendientes: PQRS sin resolver, pedidos de implementos pendientes y pagos en efectivo por confirmar
 * Orden: primero lo que pide atención (no leídas y pendientes) y luego lo ya leído; dentro de cada grupo, lo más reciente.
 * Si una notificación y una tarea hablan del mismo código (p. ej. el pedido SL003), se muestra solo la notificación.
 */
export async function cargarNovedades() {
  const [pqrs, pedidos, mens, notificaciones] = await Promise.all([
    listarPqrs().catch(() => []),
    getPedidos().catch(() => []),
    mensualidadesApi.list().then((r) => r.data ?? []).catch(() => []),
    listarNotificaciones().then((r) => r.items).catch(() => []),
  ]);
  const avisos = notificaciones.map((n) => ({
    id: `notif-${n.id}`, tipo: "notificacion", notificacionId: n.id, ruta: n.enlace || null, nueva: !n.leida,
    titulo: n.titulo || TITULO_NOTIFICACION[n.tipo] || "Notificación", detalle: n.mensaje, fecha: n.fecha ?? "",
  }));
  const yaAvisado = (codigo) => !!codigo && avisos.some((a) => String(a.detalle ?? "").includes(codigo));

  const novedades = [
    ...avisos,
    ...pqrs.filter((p) => p.estado === "pendiente" && !p.inhabilitada && !yaAvisado(p.radicado)).map((p) => ({
      id: `pqrs-${p.id}`, tipo: "pqrs", pendiente: true, titulo: "Nueva PQRS registrada", detalle: `${p.radicado} · ${p.remitente || "Sin remitente"}`, fecha: p.fecha,
    })),
    ...pedidos.filter((p) => p.estado === "Pendiente" && !yaAvisado(p.codigo)).map((p) => ({
      id: `pedido-${p.id}`, tipo: "pedido", pendiente: true, titulo: "Pedido de implementos por revisar", detalle: `${p.codigo || "—"} · ${p.atleta}`, fecha: p.fecha,
    })),
    ...mens.filter((m) => m.pago?.estado === "Pendiente de confirmación" && !yaAvisado(m.pago?.codigo)).map((m) => ({
      id: `efectivo-${m._id}`, tipo: "pago", pendiente: true, titulo: "Pago en efectivo por confirmar", detalle: `${m.pago?.codigo || "—"} · ${[m.usuario?.nombre, m.usuario?.apellido].filter(Boolean).join(" ")}`,
      fecha: String(m.pago?.fechaPago ?? m.fechaGeneracion ?? "").slice(0, 10),
    })),
  ];
  const pideAtencion = (n) => (n.nueva || n.pendiente ? 0 : 1);
  return novedades.sort((a, b) => pideAtencion(a) - pideAtencion(b) || String(b.fecha).localeCompare(String(a.fecha)));
}
