import { useEffect, useState } from 'react'
import { X, User } from 'lucide-react'
import CampoClave from '../../../components/auth/CampoClave'
import RequisitosContrasena from '../../../components/auth/RequisitosContrasena'
import { validarContrasena } from '../../../utils/contrasena'
import { ROLES, ROLES_CREAR, NOMBRE_ROL } from './cuentasData.js'
import { EMAIL_REGEX } from './edicionCuenta.js'
import { listarNivelesOpciones, listarPlanesOpciones } from '../../../services/catalogos'

const VACIO = {
  rol: ROLES[0], nombre: '', apellido: '', email: '', password: '', nivel: '', plan: '', tambienEntrenador: false,
}

// Orden de los campos en pantalla: el foco va al primero que tenga error
const ORDEN = ['nombre', 'apellido', 'email', 'password', 'nivel', 'plan']
const ID_CAMPO = {
  nombre: 'crear-nombre', apellido: 'crear-apellido', email: 'crear-email',
  password: 'crear-password', nivel: 'crear-nivel', plan: 'crear-plan',
}
// Nombre de cada campo en las respuestas del backend -> campo del formulario
const CAMPO_DESDE_API = { contrasena: 'password', planAsociado: 'plan' }

function validar(datos) {
  const e = {}
  if (!datos.nombre.trim()) e.nombre = 'Ingresa el nombre.'
  if (!datos.apellido.trim()) e.apellido = 'Ingresa el apellido.'
  const email = datos.email.trim()
  if (!email) e.email = 'Ingresa el correo electrónico.'
  else if (!EMAIL_REGEX.test(email)) e.email = 'Escribe un correo válido, p. ej. nombre@correo.com.'
  if (validarContrasena(datos.password)) e.password = 'La contraseña aún no cumple los requisitos marcados en rojo.'
  // el backend exige nivel a atletas y entrenadores; el administrador no lleva nivel ni plan
  if (datos.rol !== 'administrador' && !datos.nivel) e.nivel = 'Selecciona el nivel.'
  // el backend exige plan solo para atletas (el entrenador solo lleva nivel)
  if (datos.rol === 'atleta' && !datos.plan) e.plan = 'Selecciona el plan asociado.'
  return e
}

const enfocar = (errores) => {
  const primero = ORDEN.find((c) => errores[c])
  if (primero) document.getElementById(ID_CAMPO[primero])?.focus()
}

export default function ModalCrearUsuario({ onCerrar, onCrear, creando }) {
  const [datos, setDatos] = useState(VACIO)
  const [errores, setErrores] = useState({}) // { campo: mensaje } junto a cada campo
  const [mensaje, setMensaje] = useState('') // errores que no son de un campo (p. ej. sin conexión)
  const [intentado, setIntentado] = useState(false) // tras el primer intento, los requisitos que faltan se ven en rojo
  // Niveles y planes reales del club (vienen del backend)
  const [niveles, setNiveles] = useState([])
  const [planes, setPlanes] = useState([])
  useEffect(() => {
    listarNivelesOpciones().then(setNiveles).catch((e) => setMensaje(e.message))
    listarPlanesOpciones().then(setPlanes).catch((e) => setMensaje(e.message))
  }, [])

  // Al corregir un campo su mensaje desaparece (no se queda un error viejo en pantalla)
  const cambiar = (campo) => (e) => {
    const valor = e.target.value
    setDatos((d) => ({ ...d, [campo]: valor }))
    setErrores((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev))
    if (campo === 'rol') setErrores((prev) => ({ ...prev, nivel: undefined, plan: undefined }))
    setMensaje('')
  }

  const enviar = async () => {
    setMensaje('')
    setIntentado(true)
    const e = validar(datos)
    setErrores(e)
    if (Object.keys(e).length > 0) return enfocar(e)

    try {
      await onCrear({
        ...datos,
        nivel: datos.rol === 'administrador' ? '' : datos.nivel,
        plan: datos.rol === 'atleta' ? datos.plan : '',
        nombre: datos.nombre.trim(), apellido: datos.apellido.trim(), email: datos.email.trim(),
      })
    } catch (err) {
      // Los errores por campo del backend (p. ej. correo ya registrado) se muestran junto a su campo
      const delBackend = err.detalle?.errors
      if (delBackend && !Array.isArray(delBackend)) {
        const porCampo = {}
        for (const [k, v] of Object.entries(delBackend)) {
          const campo = CAMPO_DESDE_API[k] ?? k
          if (ORDEN.includes(campo)) porCampo[campo] = v
        }
        if (Object.keys(porCampo).length > 0) {
          setErrores(porCampo)
          return enfocar(porCampo)
        }
      }
      setMensaje(err.message)
    }
  }

  const error = (campo) => errores[campo] && (
    <small className="campo-error" id={`${ID_CAMPO[campo]}-error`} role="alert">{errores[campo]}</small>
  )
  const aria = (campo) => (errores[campo]
    ? { 'aria-invalid': true, 'aria-describedby': `${ID_CAMPO[campo]}-error` }
    : {})
  const clase = (campo) => `campo${errores[campo] ? ' campo--error' : ''}`

  return (
    // Se cierra solo si el clic EMPIEZA en el fondo: seleccionar texto y soltar fuera del modal no lo cierra
    <div className="modal-overlay modal-overlay--scroll"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !creando) onCerrar() }}>
      <div className="modal-dialogo modal--detalles" role="dialog" aria-modal="true" aria-labelledby="crear-usuario-titulo">
        <div className="modal-cabeza">
          <h2 className="modal-cabeza__titulo" id="crear-usuario-titulo">Crear usuario</h2>
          <button className="modal-cerrar" onClick={onCerrar} aria-label="Cerrar"><X size={20} strokeWidth={2.5} /></button>
        </div>

        {/* autoComplete="off": el navegador no debe ofrecer el correo y la contraseña de quien está creando la cuenta */}
        <form className="modal-cuerpo" autoComplete="off" noValidate onSubmit={(e) => { e.preventDefault(); enviar() }}>
          <div className="detalle-titulo-seccion detalle-titulo-seccion--inicio">
            <User size={14} strokeWidth={2} />
            Datos del usuario
          </div>
          <div className="detalle-grid">
            <div className="detalle-grupo">
              <label htmlFor="crear-rol">Rol</label>
              <select
                id="crear-rol"
                className={`select-rol-modal select-rol-modal--${datos.rol}`}
                value={datos.rol}
                onChange={cambiar('rol')}
              >
                {ROLES_CREAR.map((r) => <option key={r} value={r}>{NOMBRE_ROL[r]}</option>)}
              </select>
            </div>

            <div className="detalle-grupo">
              <label htmlFor="crear-nombre">Nombre</label>
              <input className={clase('nombre')} id="crear-nombre" type="text" placeholder="Gabriela" autoComplete="off"
                value={datos.nombre} onChange={cambiar('nombre')} {...aria('nombre')} />
              {error('nombre')}
            </div>

            <div className="detalle-grupo">
              <label htmlFor="crear-apellido">Apellido</label>
              <input className={clase('apellido')} id="crear-apellido" type="text" placeholder="Deaquiz" autoComplete="off"
                value={datos.apellido} onChange={cambiar('apellido')} {...aria('apellido')} />
              {error('apellido')}
            </div>

            <div className="detalle-grupo detalle-grupo--full">
              <label htmlFor="crear-email">Correo electrónico</label>
              <input className={clase('email')} id="crear-email" type="email" placeholder="correo@ejemplo.com" autoComplete="off"
                value={datos.email} onChange={cambiar('email')} {...aria('email')} />
              {error('email')}
            </div>

            <div className="detalle-grupo detalle-grupo--full">
              <label htmlFor="crear-password">Contraseña temporal</label>
              <CampoClave id="crear-password" placeholder="Escribe una contraseña temporal" autoComplete="new-password"
                value={datos.password} onChange={cambiar('password')}
                invalido={!!errores.password} describedBy="crear-password-requisitos crear-password-nota" />
              <RequisitosContrasena id="crear-password-requisitos" contrasena={datos.password} marcarFaltantes={intentado} />
              {error('password')}
              <small id="crear-password-nota">La persona deberá cambiarla en su primer inicio de sesión.</small>
            </div>

            <div className="detalle-grupo">
              <label htmlFor="crear-nivel">Nivel</label>
              <select className={clase('nivel')} id="crear-nivel" value={datos.rol === 'administrador' ? '' : datos.nivel} onChange={cambiar('nivel')} disabled={datos.rol === 'administrador'} {...aria('nivel')}>
                <option value="" disabled hidden>Seleccionar...</option>
                {niveles.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
              {error('nivel')}
            </div>

            <div className="detalle-grupo">
              <label htmlFor="crear-plan">Plan asociado</label>
              <select className={clase('plan')} id="crear-plan" value={datos.rol === 'atleta' ? datos.plan : ''} onChange={cambiar('plan')} disabled={datos.rol !== 'atleta'} {...aria('plan')}>
                <option value="" disabled hidden>Seleccionar...</option>
                {planes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
              {error('plan')}
            </div>
          </div>

          {datos.rol === 'administrador' && (
            <label className="interruptor-fila">
              <span className="interruptor-fila__texto">
                <strong>También actúa como entrenador</strong>
                <small>Podrá dirigir niveles y usar la vista de entrenador.</small>
              </span>
              <span className="toggle">
                <input type="checkbox" checked={datos.tambienEntrenador}
                  onChange={(e) => setDatos((d) => ({ ...d, tambienEntrenador: e.target.checked }))} />
                <span className="toggle__pista" />
              </span>
            </label>
          )}

          {mensaje && <div className="mensaje-error" role="alert">{mensaje}</div>}
          {/* Enter dentro de cualquier campo crea el usuario */}
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>

        <div className="modal-pie">
          <button className="btn btn-blanco" onClick={onCerrar} disabled={creando}>Cancelar</button>
          <button className="btn btn-verde" onClick={enviar} disabled={creando}>
            {creando ? 'Creando...' : 'Crear usuario'}
          </button>
        </div>
      </div>
    </div>
  )
}
