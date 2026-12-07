// Perfil obligatorio. Lo que falta lo calcula el backend (camposFaltantes) y llega en el login.

export const ETIQUETA_CAMPO_PERFIL = {
  nombre: 'Nombre',
  apellido: 'Apellido',
  numDocumento: 'Número de documento',
  fechaNacimiento: 'Fecha de nacimiento',
  genero: 'Género',
  telefono: 'Teléfono',
  eps: 'EPS',
  certificadoEps: 'Certificado de EPS',
  contactoEmergencia: 'Contactos de emergencia',
};

// datos que exige el backend: los 9 al atleta y a toda cuenta nueva; a las demás, los 6 básicos
const TOTAL_BASE = 6 // nombre, apellido, documento, fecha de nacimiento, género y teléfono
const TOTAL_COMPLETO = TOTAL_BASE + 3 // + EPS, certificado de EPS y contacto de emergencia
const pideTodo = (usuario) => usuario?.rol === 'atleta' || usuario?.debeCompletarPerfil === true
export const totalCamposPerfil = (usuario) => (pideTodo(usuario) ? TOTAL_COMPLETO : TOTAL_BASE)

/** Pasos de la bienvenida según lo que se le pide al usuario. */
export const pasosDePerfil = (usuario) => (pideTodo(usuario)
  ? ['Tus datos personales', 'Tu certificado de EPS', usuario.rol === 'atleta' ? 'Tus contactos de emergencia' : 'Un contacto de emergencia']
  : ['Tus datos personales', 'Tu documento y fecha de nacimiento', 'Un contacto de emergencia'])

/** [{ campo, etiqueta }] de lo que falta, desde el usuario guardado en la sesión. */
export function camposFaltantesPerfil(usuario) {
  const lista = Array.isArray(usuario?.camposFaltantes) ? usuario.camposFaltantes : []
  return lista
    .map((f) => ({ campo: f.campo, etiqueta: ETIQUETA_CAMPO_PERFIL[f.campo] || f.etiqueta || f.campo }))
    .filter((f) => f.campo)
}

/** { total, completos, porcentaje }. faltan: datos vacíos (por defecto, los del backend). */
export function progresoPerfil(usuario, faltan = camposFaltantesPerfil(usuario).length) {
  const total = totalCamposPerfil(usuario)
  faltan = Math.min(faltan, total)
  const completos = usuario?.perfilCompleto === false ? total - faltan : total
  return { total, completos, porcentaje: Math.round((completos / total) * 100) }
}

/** Texto compacto de una lista: las primeras `max` etiquetas y «+N más». */
export function resumirFaltantes(faltantes, max = 5) {
  return { visibles: faltantes.slice(0, max), extra: Math.max(0, faltantes.length - max) }
}

/** Elemento del formulario de cada campo (para el scroll desde los chips). */
export function elementoDeCampoPerfil(campo) {
  const porId = {
    nombre: 'perfil-nombre', apellido: 'perfil-apellido', numDocumento: 'numero-doc', fechaNacimiento: 'fecha-nacimiento',
    genero: 'genero', telefono: 'telefono-personal', eps: 'eps-nombre',
  }[campo]
  if (porId) return document.getElementById(porId)
  return document.querySelector(`[data-campo-perfil="${campo}"]`)
}

/** Lleva el scroll suave hasta el campo y le da el foco (si se puede enfocar). */
export function irACampoPerfil(campo) {
  const el = elementoDeCampoPerfil(campo)
  if (!el) return false
  el.scrollIntoView({ block: 'center', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  const enfocable = el.matches?.('input,select,textarea,button,a') ? el : el.querySelector?.('input:not([hidden]),select,textarea,button,label,a')
  if (enfocable) { if (!enfocable.hasAttribute('tabindex') && enfocable.tagName === 'LABEL') enfocable.setAttribute('tabindex', '-1'); enfocable.focus({ preventScroll: true }) }
  return true
}

/** ¿El dato sigue vacío en el formulario? */
export function campoPerfilVacio(campo, vista) {
  switch (campo) {
    case 'nombre': return !vista.nombre?.trim()
    case 'apellido': return !vista.apellido?.trim()
    case 'numDocumento': return !String(vista.numeroDocumento ?? '').trim()
    case 'fechaNacimiento': return !vista.fechaNacimiento
    case 'genero': return !vista.genero
    case 'telefono': return !vista.telefono?.trim()
    case 'eps': return !vista.eps
    case 'certificadoEps': return !vista.certificadoEpsNombre && !vista.certificadoEpsPath && !vista.certificadoEpsArchivo
    // el backend guarda los contactos solo si están todos completos (2 el atleta, 1 el resto)
    case 'contactoEmergencia': return !vista.contactos?.length || vista.contactos.some((c) => !c.nombre?.trim() || !c.apellido?.trim() || !c.telefono?.trim())
    default: return false
  }
}
