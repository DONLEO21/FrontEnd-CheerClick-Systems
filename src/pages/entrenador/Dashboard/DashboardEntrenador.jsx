import { useNavigate } from 'react-router-dom'
import { SquarePen } from 'lucide-react'
import AvisoToast from '../../../components/Compartidos/AvisoToast'
import useUsuario from '../../../hooks/useUsuario'
import useAviso from '../../../hooks/useAviso'
import useEstadoSesion from '../../../hooks/useEstadoSesion'

import { RUTA_PERFIL, RUTA_ENTRENAMIENTOS } from './dashboardEntrenadorData.js'
import useDashboardEntrenador from './useDashboardEntrenador.js'

import TarjetaResumen from './TarjetaResumen.jsx'
import TarjetaProgreso from './TarjetaProgreso.jsx'
import TarjetaAtletas from './TarjetaAtletas.jsx'
import TarjetaCalendario from './TarjetaCalendario.jsx'
import TarjetaRendimientoEquipo from './TarjetaRendimientoEquipo.jsx'

import './DashboardEntrenador.css'
import SaludoDashboard from '../../../components/Compartidos/SaludoDashboard'
import EstadoError from '../../../components/Compartidos/EstadoError'

export default function DashboardEntrenador({
  nombreEntrenador = 'Entrenador',
  onNavigate: onNavigateProp,
}) {
  const navegar = useNavigate()
  const onNavigate = onNavigateProp ?? ((href) => navegar(href))
  const usuario = useUsuario()
  const nombreCompleto = usuario.nombre || (usuario.cargando ? '' : nombreEntrenador)
  const primerNombre = nombreCompleto.split(' ')[0]
  const { aviso, mostrarAviso } = useAviso()
  const { perfilCompleto } = useEstadoSesion()

  const {
    base, cargando, error, recargar, hoy, nombreNivel, tieneNivel,
    metricas, atletasActivos, entrenosHoy, calendario,
  } = useDashboardEntrenador(mostrarAviso)

  return (
    <div className="de-pagina">
        <div className="de-grid">
          <SaludoDashboard nombre={primerNombre} className="de-col-20">
            <button type="button" className="de-btn-rojo" onClick={() => onNavigate(RUTA_PERFIL)}>
              <SquarePen size={22} strokeWidth={2} /> Perfil
            </button>
          </SaludoDashboard>

          {/* con el perfil incompleto el modal ya lo explica */}
          {error && perfilCompleto && (
            <div className="de-col-20">
              <EstadoError mensaje={error} onReintentar={recargar} />
            </div>
          )}

          <TarjetaResumen
            cargando={cargando}
            atletasActivos={atletasActivos}
            entrenosHoy={entrenosHoy}
            metricas={metricas}
          />

          <TarjetaProgreso metricas={metricas} cargando={cargando} />

          <TarjetaAtletas
            atletas={base.atletas}
            niveles={base.niveles}
            nombreNivel={nombreNivel}
            tieneNivel={tieneNivel}
            cargando={cargando}
          />

          <TarjetaCalendario
            mes={calendario.mes}
            onCambiarMes={calendario.cambiarMes}
            porDia={calendario.porDia}
            cargando={calendario.cargando}
            diaSel={calendario.diaSel}
            onSeleccionarDia={calendario.setDiaSel}
            hoy={hoy}
            nombreNivel={nombreNivel}
            onVer={() => onNavigate(RUTA_ENTRENAMIENTOS)}
          />

          <TarjetaRendimientoEquipo
            equipo={metricas.equipo}
            cargando={cargando}
          />
        </div>
      <AvisoToast aviso={aviso} />
    </div>
  )
}