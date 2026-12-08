
import { MESES_ES } from "./calendarioData";

export default function ResumenMes({ anio, mes, totales, cargando, error, onReintentar }) {
  const { sesiones, tomadas, asistencias, faltas, tardes, justificadas, porcentaje } = totales;
  const sinDatos = cargando || error;
  const valor = (n) => (sinDatos ? "—" : n);
  // sin listas tomadas no hay porcentaje
  const textoPorcentaje = sinDatos || porcentaje === null ? "—" : `${porcentaje}%`;

  return (
    <section className="tarjeta tarjeta-resumen-mes">
      <div className="fila-encabezado-resumen">
        <h3 className="titulo-resumen">Resumen del Mes</h3>
        <span className="etiqueta-mes-resumen">
          {MESES_ES[mes]} {anio}
        </span>
      </div>

      <div className="cuadricula-resumen" role="list">
        <div className="elemento-resumen" role="listitem">
          <span className="valor-resumen">{sesiones}</span>
          <span className="etiqueta-resumen">Sesiones</span>
        </div>
        <div className="elemento-resumen" role="listitem">
          <span className="valor-resumen color-verde">{valor(asistencias)}</span>
          <span className="etiqueta-resumen">Asistencias</span>
        </div>
        <div className="elemento-resumen" role="listitem">
          <span className="valor-resumen color-rojo">{valor(faltas)}</span>
          <span className="etiqueta-resumen">Faltas</span>
        </div>
        <div className="elemento-resumen" role="listitem">
          <span className="valor-resumen color-naranja">{valor(tardes)}</span>
          <span className="etiqueta-resumen">Llegadas tarde</span>
        </div>
        <div className="elemento-resumen" role="listitem">
          <span className="valor-resumen color-azul">{textoPorcentaje}</span>
          <span className="etiqueta-resumen">Asistencia</span>
        </div>
      </div>

      <div className="contenedor-barra-asistencia">
        <div className="barra-asistencia" role="progressbar" aria-valuenow={porcentaje ?? 0}>
          <div className="relleno-barra-asistencia" style={{ width: `${porcentaje ?? 0}%` }} />
        </div>
        <span className="porcentaje-barra-asistencia">{textoPorcentaje}</span>
      </div>

      {error ? (
        <p className="nota-asistencia">
          No se pudo cargar la asistencia.{" "}
          <button type="button" className="btn-reintentar-resumen" onClick={onReintentar}>Reintentar</button>
        </p>
      ) : (
        <p className="nota-asistencia">
          {cargando
            ? "Cargando asistencia…"
            : `Asistencia tomada en ${tomadas} de ${sesiones} sesiones.${justificadas > 0 ? ` Justificadas: ${justificadas}.` : ""}`}
        </p>
      )}
    </section>
  );
}
