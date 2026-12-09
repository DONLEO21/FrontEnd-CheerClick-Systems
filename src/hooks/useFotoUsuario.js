import { useEffect, useSyncExternalStore } from 'react'
import { almacenSesion } from '../api/client'
import { perfilApi } from '../api/perfil.api'

// Fotos de las personas que puede ver quien inició sesión: { [id o código]: ruta }. Se piden UNA vez para todos los avatares.
const VIGENCIA_MS = 5 * 60 * 1000
const VACIO = {}
let fotos = VACIO
let pedido = null // { rol, hora } de la última consulta
const oyentes = new Set()

const publicar = (nuevas) => { fotos = nuevas; oyentes.forEach((avisar) => avisar()) }
const suscribir = (avisar) => { oyentes.add(avisar); return () => oyentes.delete(avisar) }

/** Olvida las fotos (al entrar, salir o cambiar la foto propia); el siguiente avatar las vuelve a pedir. */
export const limpiarFotos = () => { pedido = null; publicar(VACIO) }

function asegurarFotos() {
  if (!almacenSesion.token()) return
  const rol = almacenSesion.rolActivo() // un administrador en vista de entrenador ve solo a sus atletas
  if (pedido && pedido.rol === rol && Date.now() - pedido.hora < VIGENCIA_MS) return
  const actual = { rol, hora: Date.now() }
  pedido = actual
  perfilApi.fotos()
    .then(({ data }) => {
      if (pedido !== actual) return // cambió la sesión o el rol mientras llegaba
      const mapa = {}
      for (const { usuario, codigo, foto } of data ?? []) {
        mapa[usuario] = foto
        if (codigo) mapa[codigo] = foto
      }
      publicar(mapa)
    })
    .catch(() => { /* sin fotos se muestran las iniciales */ })
}

/** Ruta de la foto de una persona según su id o su código, o '' si no tiene. Con `activo` en false no consulta nada. */
export default function useFotoUsuario(claves, activo) {
  const mapa = useSyncExternalStore(suscribir, () => fotos)
  useEffect(() => { if (activo) asegurarFotos() }, [activo, mapa])
  if (!activo) return ''
  const clave = claves.find((c) => c && mapa[c])
  return clave ? mapa[clave] : ''
}
