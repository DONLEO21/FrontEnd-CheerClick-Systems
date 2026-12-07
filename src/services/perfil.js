// Perfil propio (/api/perfilusuario/me) y conversión backend <-> formulario
import { getImageUrl } from '../api/client'
import { perfilApi } from '../api/perfil.api'

/* ───────── equivalencias formulario <-> backend ───────── */
const DOC = {
  cedula: 'Cédula de Ciudadanía', tarjeta: 'Tarjeta de Identidad', pasaporte: 'Pasaporte', extranjeria: 'Cédula de Extranjeria',
  'registro-civil': 'Registro Civil',
}
const EPS = {
  compensar: 'Compensar', coomeva: 'Coomeva', famisanar: 'Famisanar', nuevaeps: 'Nueva EPS',
  'salud-total': 'Salud Total', sanitas: 'Sanitas', sura: 'SURA', otra: 'Otra',
}
// perfiles viejos con «Prefiere no decirlo» quedan como Otro + ese texto
const GENERO = { femenino: 'Femenino', masculino: 'Masculino', otro: 'Otro' }
const PARENTESCOS_API = ['Madre', 'Padre', 'Tutor', 'Cónyuge', 'Otro']

const invertir = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [v, k]))
const DOC_INV = invertir(DOC)
const EPS_INV = invertir(EPS)

export const generoDesdeApi = (g) => (g ?? '').toLowerCase()
export const parentescoDesdeApi = (p) => (PARENTESCOS_API.includes(p) ? p : 'Madre')
export const tipoDocDesdeApi = (t) => DOC_INV[t] ?? 'cedula'
export const epsDesdeApi = (e) => EPS_INV[e] ?? ''

const fechaISO = (f) => (f ? String(f).slice(0, 10) : '')

const contactoVacio = () => ({ nombre: '', apellido: '', telefono: '', parentesco: 'Madre', parentescoOtro: '' })

/** Respuesta de GET /perfilusuario/me -> datos del formulario + bloqueos */
export function perfilDesdeApi(mi, cantidadContactos) {
  const { usuario, perfil, contactos = [], camposBloqueados = [] } = mi
  const lista = contactos
    .slice().sort((a, b) => Number(b.principal) - Number(a.principal)) // el principal va primero
    .map((c) => ({
      nombre: c.nombre ?? '', apellido: c.apellido ?? '', telefono: c.telefono ?? '',
      parentesco: parentescoDesdeApi(c.parentesco), parentescoOtro: c.parentescoOtro ?? '',
    }))
  while (lista.length < cantidadContactos) lista.push(contactoVacio())

  const datos = {
    nombre: usuario?.nombre ?? '',
    apellido: usuario?.apellido ?? '',
    fotoUrl: getImageUrl(perfil?.fotoPerfil) || null,
    tipoDocumento: tipoDocDesdeApi(perfil?.tipoDocumento),
    numeroDocumento: perfil?.numDocumento ?? '',
    genero: generoDesdeApi(perfil?.genero),
    generoOtro: perfil?.generoOtro ?? '',
    fechaNacimiento: fechaISO(perfil?.fechaNacimiento),
    correo: usuario?.email ?? '',
    telefono: perfil?.telefono ?? '',
    eps: epsDesdeApi(perfil?.eps),
    epsOtra: perfil?.epsOtra ?? '',
    certificadoEpsNombre: perfil?.tieneCertificadoEps ? 'Certificado de EPS' : '',
    certificadoEpsPath: perfil?.tieneCertificadoEps ? 'me' : '',
    certificadoEpsUrl: '',
    certificadoEpsArchivo: null,
    nivel: usuario?.nivel?.nombre ?? '',
    planMensualidad: usuario?.planAsociado?.nombre ?? '',
    preferencias: {
      notificaciones: usuario?.preferencias?.notificaciones !== false,
      correos: usuario?.preferencias?.correos !== false,
    },
    contactos: lista.slice(0, Math.max(cantidadContactos, 1)),
    // si existe se hace PATCH, si no POST
    _existePerfil: !!perfil,
  }
  const bloqueos = {
    genero: camposBloqueados.includes('genero'),
    fechaNacimiento: camposBloqueados.includes('fechaNacimiento'),
    numeroDocumento: camposBloqueados.includes('numDocumento'),
  }
  return { datos, bloqueos }
}

export async function cargarMiPerfil() {
  const { data } = await perfilApi.me()
  return data // { nombreCompleto, usuario, perfil, camposBloqueados, contactos }
}

// Descarga el certificado (ruta protegida) y devuelve una URL temporal para abrirlo
export async function urlCertificadoPropio() {
  const blob = await perfilApi.descargarCertificadoEps()
  return URL.createObjectURL(blob)
}

// Si el perfil ya se creó en un intento anterior (409), se actualiza.
export async function guardarPerfilPropio(borrador, cantidadContactos) {
  const camposPerfil = {
    tipoDocumento: DOC[borrador.tipoDocumento],
    numDocumento: borrador.numeroDocumento,
    genero: GENERO[borrador.genero],
    generoOtro: borrador.genero === 'otro' ? borrador.generoOtro.trim() : null,
    telefono: borrador.telefono,
    fechaNacimiento: borrador.fechaNacimiento || undefined,
    eps: EPS[borrador.eps],
    epsOtra: borrador.eps === 'otra' ? borrador.epsOtra.trim() : null,
  }

  // nombre, apellido y correo son del usuario, no del perfil
  const datosUsuario = { nombre: borrador.nombre.trim(), apellido: borrador.apellido.trim() }
  const correo = borrador.correo ? { email: borrador.correo } : {}

  let existe = borrador._existePerfil
  if (!existe) {
    try {
      await perfilApi.crear(camposPerfil)
    } catch (err) {
      // 409 con errors = documento repetido, ese sí se muestra
      if (err.status !== 409 || err.detalle?.errors) throw err
      existe = true
    }
  }
  await perfilApi.actualizarMe(existe ? { ...camposPerfil, ...datosUsuario, ...correo } : { ...datosUsuario, ...correo })

  if (borrador.certificadoEpsArchivo) {
    await perfilApi.subirCertificadoEps({ certificado: borrador.certificadoEpsArchivo })
  }

  const contactos = borrador.contactos.slice(0, cantidadContactos)
  const hayContactos = contactos.some((c) => c.nombre || c.apellido || c.telefono)
  if (hayContactos) {
    await perfilApi.guardarContactos({
      contactos: contactos.map((c, i) => ({
        nombre: c.nombre, apellido: c.apellido, telefono: c.telefono,
        parentesco: parentescoDesdeApi(c.parentesco),
        parentescoOtro: c.parentesco === 'Otro' ? c.parentescoOtro.trim() : null,
        principal: i === 0,
      })),
    })
  }
}

// Preferencias de comunicación: { notificaciones?, correos? }
export const guardarPreferencias = (cambios) => perfilApi.actualizarPreferencias(cambios)

// Sube la foto y devuelve su URL pública
export async function subirFotoPerfil(archivo) {
  const { fotoPerfil } = await perfilApi.subirFoto({ foto: archivo })
  return `${getImageUrl(fotoPerfil)}?t=${Date.now()}` // evita ver una versión cacheada
}
