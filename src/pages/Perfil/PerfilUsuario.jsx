import { useNavigate } from 'react-router-dom';
import AvisoToast from '../../components/Compartidos/AvisoToast';
import useAviso from '../../hooks/useAviso';
import useUsuario from '../../hooks/useUsuario';
import useEstadoSesion from '../../hooks/useEstadoSesion';
import BannerCompletarPerfil from '../../components/Compartidos/BannerCompletarPerfil';
import { campoPerfilVacio, irACampoPerfil } from '../../utils/perfilFaltantes';

import usePerfil from './usePerfil.js';
import { iniciales } from './perfilData.js';
import TarjetaEncabezado from './TarjetaEncabezado.jsx';
import TarjetaSeguridad from './TarjetaSeguridad.jsx';
import TarjetaPreferencias from './TarjetaPreferencias.jsx';
import TarjetaInfoPersonal from './TarjetaInfoPersonal.jsx';
import TarjetaContactos from './TarjetaContactos.jsx';
import ModalFoto from './ModalFoto.jsx';
import ModalConfirmar from './ModalConfirmar.jsx';

import './PerfilUsuario.css';

export default function PerfilUsuario({ rol = 'atleta' }) {
  const esAtleta = rol === 'atleta';

  const navigate = useNavigate();

  const { aviso, mostrarAviso } = useAviso();

  const { camposFaltantes } = useEstadoSesion();
  const usuario = useUsuario();
  const nombreCompleto = usuario.nombre || (usuario.cargando ? '' : 'Usuario');
  const apellido = usuario.apellido || '';
  const inicialesUsuario = iniciales(nombreCompleto);

  const {
    datos, vista, bloqueos, editando, guardando, guardandoFoto,
    errorGuardar, cargandoPerfil, modal, setModal,
    cantidadContactos, cambiosUnaVez, errorFecha, errorNombre,
    errores, hayErrores, setIntentado,
    cambiar, cambiarContacto, cambiarArchivoEps,
    activarEdicion, cancelarEdicion, confirmarGuardar, guardarFoto, cambiarPreferencia,
  } = usePerfil({ rol, mostrarAviso });

  return (
    <div className="perfil-pagina">
      <div className="perfil-main ui-contenido">
          <BannerCompletarPerfil vista={cargandoPerfil ? null : vista} />
          <div className="perfil-contenedor">

            <section className="pagina-encabezado">
              <h1>Mi perfil</h1>
              <p className="pagina-encabezado__sub">
                Gestiona tu información personal y preferencias de cuenta.
              </p>
            </section>

            {cargandoPerfil ? (
              <p className="perfil-cargando">Cargando tu información…</p>
            ) : (
              <div className="perfil-layout">

                {/* Foto y nombre */}
                <TarjetaEncabezado
                  rol={rol}
                  esAtleta={esAtleta}
                  fotoUrl={datos.fotoUrl}
                  inicialesUsuario={inicialesUsuario}
                  nombre={vista.nombre || nombreCompleto}
                  apellido={vista.nombre ? vista.apellido : apellido}
                  editando={editando}
                  onCambiarFoto={() => setModal('foto')}
                  onEditar={activarEdicion}
                  onGuardar={() => {
                    setIntentado(true);
                    if (errorNombre || errorFecha) return mostrarAviso(errorNombre || errorFecha, 'error');
                    // con datos obligatorios vacíos no se guarda
                    const sinLlenar = camposFaltantes.filter((f) => campoPerfilVacio(f.campo, vista));
                    if (sinLlenar.length > 0) {
                      mostrarAviso(`Completa los datos obligatorios: ${sinLlenar.map((f) => f.etiqueta).join(', ')}.`, 'error');
                      irACampoPerfil(sinLlenar[0].campo);
                      return;
                    }
                    // el backend rechaza «Otro» sin texto o contactos incompletos
                    if (hayErrores) {
                      mostrarAviso('Revisa los campos marcados antes de guardar.', 'error');
                      requestAnimationFrame(() => document.querySelector('.perfil-pagina [aria-invalid="true"]')?.focus());
                      return;
                    }
                    setModal('confirmar');
                  }}
                  onCancelar={cancelarEdicion}
                />

                {/* Seguridad + Preferencias, lado a lado */}
                <div className="perfil-fila-doble">
                  <TarjetaSeguridad
                    onCambiarContrasena={() => navigate('/acceso?view=recuperar')}
                  />
                  <TarjetaPreferencias preferencias={datos.preferencias} onCambiar={cambiarPreferencia} />
                </div>

                {/* Información personal */}
                <TarjetaInfoPersonal
                  vista={vista}
                  editando={editando}
                  bloqueos={bloqueos}
                  onCambiar={cambiar}
                  onCambiarArchivoEps={cambiarArchivoEps}
                  rol={rol}
                  errorFecha={errorFecha}
                  errorNombre={errorNombre}
                  faltantes={camposFaltantes.map((f) => f.campo)}
                  errores={errores}
                />

                {/* Contactos de emergencia: 2 para atleta, 1 para entrenador/admin */}
                <TarjetaContactos
                  contactos={vista.contactos}
                  editando={editando}
                  onCambio={cambiarContacto}
                  cantidad={cantidadContactos}
                  falta={camposFaltantes.some((f) => f.campo === 'contactoEmergencia')}
                  errores={errores.contactos}
                />
              </div>
            )}
          </div>

          {/* ===== Modales ===== */}

          <ModalFoto
            abierto={modal === 'foto'}
            fotoActual={datos.fotoUrl}
            iniciales={inicialesUsuario}
            guardando={guardandoFoto}
            onCerrar={() => setModal(null)}
            onGuardar={guardarFoto}
          />

          <ModalConfirmar
            abierto={modal === 'confirmar'}
            onCerrar={() => setModal(null)}
            cambiosUnaVez={cambiosUnaVez}
            errorGuardar={errorGuardar}
            guardando={guardando}
            onConfirmar={confirmarGuardar}
          />
      </div>

      <AvisoToast aviso={aviso} />
    </div>
  );
}