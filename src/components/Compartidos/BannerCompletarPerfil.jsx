import { useEffect, useState } from 'react';
import { CheckCircle2, UserRoundCheck } from 'lucide-react';
import { almacenSesion } from '../../api/client';
import useEstadoSesion from '../../hooks/useEstadoSesion';
import { campoPerfilVacio, camposFaltantesPerfil, irACampoPerfil, progresoPerfil } from '../../utils/perfilFaltantes';

// Banner «Completa tu perfil». vista: borrador del formulario, para que la barra avance al escribir.
export default function BannerCompletarPerfil({ vista = null }) {
  const { perfilCompleto } = useEstadoSesion();
  const usuario = almacenSesion.usuario();
  // solo se celebra si el perfil estaba incompleto al entrar
  const [vioIncompleto, setVioIncompleto] = useState(!perfilCompleto);
  if (!perfilCompleto && !vioIncompleto) setVioIncompleto(true);
  const [saliendo, setSaliendo] = useState(false);
  const [cerrado, setCerrado] = useState(false);

  useEffect(() => {
    if (!perfilCompleto || !vioIncompleto) return undefined;
    const t1 = setTimeout(() => setSaliendo(true), 4200);
    const t2 = setTimeout(() => setCerrado(true), 4800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [perfilCompleto, vioIncompleto]);

  if (perfilCompleto && (!vioIncompleto || cerrado)) return null;

  const faltantes = camposFaltantesPerfil(usuario);
  // lo ya escrito cuenta aunque no se haya guardado
  const pendientes = vista ? faltantes.filter((f) => campoPerfilVacio(f.campo, vista)) : faltantes;
  const porGuardar = faltantes.length - pendientes.length;
  const { porcentaje } = progresoPerfil(usuario, pendientes.length);
  const exito = perfilCompleto;

  return (
    <section
      className={`ui-perfil-banner${exito ? ' ui-perfil-banner--exito' : ''}${saliendo ? ' ui-perfil-banner--saliendo' : ''}`}
      aria-label={exito ? 'Perfil completo' : 'Perfil incompleto'}
    >
      <span className="ui-perfil-banner__icono" aria-hidden="true">
        {exito ? <CheckCircle2 size={22} /> : <UserRoundCheck size={22} />}
      </span>
      <div className="ui-perfil-banner__cuerpo">
        {/* role=status: el lector de pantalla anuncia el cambio */}
        <div role="status" aria-live="polite">
          <h2 className="ui-perfil-banner__titulo">
            {exito ? '¡Perfil completo! Ya puedes usar todos los módulos' : 'Completa tu perfil para desbloquear todo el sistema'}
          </h2>
          {!exito && (
            <p className="ui-perfil-banner__sub">
              {pendientes.length > 0 || faltantes.length === 0
                ? <>{pendientes.length === 1 ? 'Falta 1 dato' : `Faltan ${pendientes.length || 'algunos'} datos`} para terminar. Es obligatorio para usar el club.</>
                : 'Ya llenaste todos los datos.'}
              {porGuardar > 0 && (
                <> <span className="ui-perfil-banner__pendiente-guardar">Guarda los cambios para que cuenten.</span></>
              )}
            </p>
          )}
        </div>
        <div className="ui-perfil-progreso">
          <div className="ui-perfil-progreso__pista" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={exito ? 100 : porcentaje} aria-label="Progreso del perfil">
            <div className="ui-perfil-progreso__barra" style={{ transform: `scaleX(${(exito ? 100 : porcentaje) / 100})` }} />
          </div>
          <span className="ui-perfil-progreso__texto">{exito ? 100 : porcentaje}% completado</span>
        </div>
        {!exito && pendientes.length > 0 && (
          <ul className="ui-perfil-chips ui-perfil-chips--fila" aria-label="Datos que faltan">
            {pendientes.map((f) => (
              <li key={f.campo}>
                <button type="button" className="ui-perfil-chip ui-perfil-chip--btn" onClick={() => irACampoPerfil(f.campo)}>
                  {f.etiqueta}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
