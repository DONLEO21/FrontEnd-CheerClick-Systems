// Reseñas. Backend: /api/resena (una reseña por cada producto de un pedido entregado)
import { resenasApi } from '../api/resenas.api'

export async function getResenas() {
  const { data } = await resenasApi.list()
  // las reseñas antiguas eran de todo el pedido: se muestran una sola vez con todos los productos
  return (data ?? []).map((r) => ({
    id: r._id,
    implementoId: r.implemento?._id ?? null,
    implementoNombre: (r.implementos ?? []).join(', '),
    atleta: r.atleta ?? '',
    calificacion: Number(r.estrella) || 0,
    comentario: r.comentario ?? '',
    fecha: String(r.createdAt ?? '').slice(0, 10),
  }))
}

// datos: { pedidoId, implementoId, calificacion, comentario }
export async function crearResena(datos) {
  const { data } = await resenasApi.create({ solicitud: datos.pedidoId, implemento: datos.implementoId, estrella: datos.calificacion, comentario: datos.comentario || undefined })
  return data
}
