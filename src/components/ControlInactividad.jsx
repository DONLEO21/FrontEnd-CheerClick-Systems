import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ModalConfirmar from './Compartidos/ModalConfirmar'
import { almacenSesion, RUTA_LOGIN, TOKEN_STORAGE_KEY } from '../api/client'
import { cerrarSesion } from '../services/sesion'
import { AVISO_MS, RUTA_LOGIN_INACTIVIDAD, esRutaDeSesion, tiempoRestante } from '../utils/inactividad'

const EVENTOS = ['pointerdown', 'mousemove', 'keydown', 'wheel', 'touchmove']

const formato = (segundos) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`

/**
 * Cierra la sesión tras 15 minutos sin actividad y avisa 2 minutos antes (RNF-010). Se monta una sola vez, en App.
 * Con el aviso abierto, mover el mouse ya no cuenta: hay que elegir «Seguir conectado» (o cerrar el aviso).
 */
export default function ControlInactividad() {
  const navigate = useNavigate()
  const [segundos, setSegundos] = useState(null) // cuenta regresiva del aviso; null = sin aviso

  useEffect(() => {
    let ultimaMarca = 0

    const revisar = () => {
      const restante = tiempoRestante()
      if (restante !== null && restante <= 0) {
        almacenSesion.limpiar()
        // Recarga completa: cancela las peticiones en curso y borra los datos que queden en memoria
        window.location.replace(RUTA_LOGIN_INACTIVIDAD)
        return
      }
      setSegundos(restante !== null && restante <= AVISO_MS ? Math.ceil(restante / 1000) : null)
    }

    const alActuar = (e) => {
      // El navegador emite mousemove sin movimiento real cuando cambia la página bajo el cursor
      if (e.type === 'mousemove' && !e.movementX && !e.movementY) return
      if (Date.now() - ultimaMarca < 1000) return
      // Se mira el tiempo ANTES de marcar: al despertar el equipo, el primer movimiento no revive una sesión vencida
      const restante = tiempoRestante()
      if (restante === null || restante <= AVISO_MS) return
      ultimaMarca = Date.now()
      almacenSesion.marcarActividad()
    }

    // La sesión se cerró en otra pestaña: esta tampoco debe seguir mostrando datos
    const alCambiarOtraPestana = (e) => {
      if (e.key === TOKEN_STORAGE_KEY && !e.newValue && esRutaDeSesion(window.location.pathname)) {
        window.location.replace(RUTA_LOGIN)
      }
    }

    const id = setInterval(revisar, 1000)
    EVENTOS.forEach((ev) => window.addEventListener(ev, alActuar, { capture: true, passive: true }))
    document.addEventListener('visibilitychange', revisar)
    window.addEventListener('storage', alCambiarOtraPestana)
    return () => {
      clearInterval(id)
      EVENTOS.forEach((ev) => window.removeEventListener(ev, alActuar, { capture: true }))
      document.removeEventListener('visibilitychange', revisar)
      window.removeEventListener('storage', alCambiarOtraPestana)
    }
  }, [])

  const seguir = () => {
    // Si venció justo antes del clic, no se revive: la siguiente revisión la cierra
    if ((tiempoRestante() ?? 0) <= 0) return
    almacenSesion.marcarActividad()
    setSegundos(null)
  }

  const salir = () => {
    setSegundos(null)
    cerrarSesion(navigate)
  }

  // La X, Escape y el clic en el fondo también conservan la sesión (onCerrar)
  return (
    <ModalConfirmar
      abierto={segundos !== null}
      titulo="¿Sigues ahí?"
      mensaje={`Tu sesión se cerrará por inactividad en ${formato(segundos ?? 0)}. Si tienes cambios sin guardar, se perderán.`}
      textoCancelar="Cerrar sesión"
      textoConfirmar="Seguir conectado"
      onCancelar={salir}
      onConfirmar={seguir}
      onCerrar={seguir}
    />
  )
}
