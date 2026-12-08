import { useEffect, useMemo, useState } from "react";
import FilaAtleta from "./FilaAtleta";
import ResumenCards from "./ResumenCards";
import ModalAviso from "../../../components/Compartidos/ModalAviso";
import ModalConfirmar from "../../../components/Compartidos/ModalConfirmar";
import ModalConsultar from "./ModalConsultar";
import EstadoError from "../../../components/Compartidos/EstadoError";
import {
  obtenerPlanilla,
  obtenerRegistrosDia,
  guardarAsistenciaDia,
} from "../../../services/asistenciaService";
import { fechaHoyISO, formatearFechaLarga } from "../../../services/data";
import "./Asistencia.css";

// responsable del cambio mas reciente del dia
const ultimoCambioDe = (registros) =>
  registros.filter((r) => r.responsable).sort((a, b) => b.actualizado.localeCompare(a.actualizado))[0] ?? null;

const textoFechaHora = (valor) =>
  new Date(valor).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" });

export default function AsistenciaPanel({ niveles = [], subtitulo, nivelInicial, fechaInicial }) {
  const [nivelActivoId, setNivelActivoId] = useState(nivelInicial ?? niveles?.[0]?.id ?? null);
  const [atletas, setAtletas] = useState([]);
  const [estados, setEstados] = useState({});
  const [bloqueo, setBloqueo] = useState(""); // ese dia el nivel no entrena
  const [guardada, setGuardada] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [menuAbierto, setMenuAbierto] = useState(null);
  const [pendienteJustificar, setPendienteJustificar] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [recarga, setRecarga] = useState(0); // al aumentar, vuelve a cargar los atletas (botón Reintentar)

  const [resultado, setResultado] = useState(null); // aviso compacto: { tipo, titulo, mensaje }
  const [consultarAbierto, setConsultarAbierto] = useState(false);

  const [confirmando, setConfirmando] = useState(false);
  const [ultimoCambio, setUltimoCambio] = useState(null);

  const fechaHoy = fechaHoyISO();
  const [fecha, setFecha] = useState(fechaInicial && fechaInicial <= fechaHoy ? fechaInicial : fechaHoy);
  const esHoy = fecha === fechaHoy;

  const nivelActivoIdEfectivo = niveles.some((n) => n.id === nivelActivoId)
    ? nivelActivoId
    : niveles?.[0]?.id ?? null;
  const nivel = niveles.find((n) => n.id === nivelActivoIdEfectivo) ?? niveles[0];

  useEffect(() => {
    if (!nivelActivoIdEfectivo) return;
    let cancelado = false;
    setCargando(true);
    setError("");

    Promise.all([
      obtenerPlanilla(nivelActivoIdEfectivo, fecha),
      obtenerRegistrosDia(nivelActivoIdEfectivo, fecha),
    ])
      .then(([{ atletas: listaAtletas, bloqueo: motivo }, registrosDia]) => {
        if (cancelado) return;
        setBloqueo(motivo);
        setAtletas(listaAtletas);
        const mapaEstados = {};
        // los que avisaron y ya tienen la justificacion aprobada salen marcados
        listaAtletas.forEach((a) => {
          if (esHoy && a.aviso?.estado === "aprobada") mapaEstados[a.id] = { estado: "justificado", motivo: a.aviso.motivo };
        });
        registrosDia.forEach((r) => {
          mapaEstados[r.atletaId] = { estado: r.estado, motivo: r.motivo ?? "" };
        });
        setEstados(mapaEstados);
        setUltimoCambio(ultimoCambioDe(registrosDia));
        // en dias anteriores puede haber atletas que todavia no estaban en el nivel
        setGuardada(registrosDia.length > 0 && (!esHoy || registrosDia.length >= listaAtletas.length));
      })
      .catch((e) => {
        // Se muestra el mensaje REAL del backend (permiso, nivel inactivo…), no uno genérico de conexión
        if (!cancelado) {
          setAtletas([]);
          setBloqueo("");
          setError(e?.message || "No se pudieron cargar los atletas del nivel.");
        }
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => { cancelado = true; };
  }, [nivelActivoIdEfectivo, fecha, esHoy, recarga]);

  const resumen = useMemo(() => {
    const valores = atletas.map((a) => estados[a.id]).filter(Boolean);
    const presentes = valores.filter((e) => e.estado === "presente").length;
    const inpuntuales = valores.filter((e) => e.estado === "inpuntual").length;
    const faltas = valores.filter((e) => e.estado === "falta").length;
    const justificados = valores.filter((e) => e.estado === "justificado").length;
    const total = atletas.length;
    const porcentaje = total ? Math.round(((presentes + inpuntuales) / total) * 100) : 0;
    return { presentes, inpuntuales, faltas, justificados, sinMarcar: total - valores.length, total, porcentaje };
  }, [estados, atletas]);

  const atletasFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return atletas;
    return atletas.filter((a) => `${a.nombre} ${a.apellido}`.toLowerCase().includes(texto));
  }, [atletas, busqueda]);

  const cambiarNivel = (id) => {
    setNivelActivoId(id);
    setMenuAbierto(null);
  };

  const marcarEstado = (atletaId, estado) => {
    setEstados((prev) => ({ ...prev, [atletaId]: { estado, motivo: "" } }));
    setMenuAbierto(null);
  };

  // TODO: sin modal de justificación conectado todavía
  // eslint-disable-next-line no-unused-vars
  const confirmarJustificacion = (motivo) => {
    if (pendienteJustificar == null) return;
    setEstados((prev) => ({ ...prev, [pendienteJustificar]: { estado: "justificado", motivo } }));
    setPendienteJustificar(null);
  };

  const toggleMenu = (atletaId) => {
    setMenuAbierto((actual) => (actual === atletaId ? null : atletaId));
  };

  // CAUSA RAÍZ del bug del toast: antes el modal "registrada correctamente" se abría ANTES de llamar al backend
  // y el guardado real ocurría al pulsar "Aceptar". Si fallaba, el usuario ya había visto el éxito y luego el error.
  // Ahora se guarda primero y el modal de éxito solo se abre cuando el backend respondió bien.
  const handleGuardar = async () => {
    if (guardando) return;
    setGuardando(true);
    try {
      await confirmarGuardado();
    } finally {
      setGuardando(false);
      setConfirmando(false);
    }
  };

  const confirmarGuardado = async () => {
    const { sinMarcar } = resumen;
    // los que no se marcaron los completa el backend
    const registros = atletas.filter((a) => estados[a.id]).map((a) => ({
      atletaId: a.id,
      estado: estados[a.id].estado,
      motivo: estados[a.id].motivo ?? "",
    }));
    // 1) Guardar: solo esta llamada decide si el toast es de éxito o de error
    let respuesta;
    try {
      respuesta = await guardarAsistenciaDia(nivelActivoIdEfectivo, fecha, registros);
    } catch (error) {
      // Se muestra el mensaje real del backend (p. ej. "No se puede registrar asistencia de una fecha futura")
      setResultado({
        tipo: "error",
        titulo: "No se pudo guardar la asistencia",
        mensaje: error?.message || "Intenta de nuevo en unos segundos.",
      });
      return;
    }

    // 2) Ya quedó guardada: lo que siga (avisos, estado visual) no puede convertirse en un error de guardado
    setGuardada(true);
    if (respuesta.registros.length > 0) setEstados(Object.fromEntries(respuesta.registros.map((r) => [r.atletaId, { estado: r.estado, motivo: r.motivo }])));
    setUltimoCambio(ultimoCambioDe(respuesta.registros));
    const { advertencias } = respuesta;
    const lista = `La lista de ${nivel.categoria} del ${formatearFechaLarga(fecha)} quedó guardada.`;
    if (advertencias.length > 0) {
      setResultado({ tipo: "advertencia", titulo: "Asistencia guardada con observaciones", mensaje: `${lista} ${advertencias[0]}` });
    } else if (sinMarcar > 0) {
      setResultado({
        tipo: "advertencia",
        titulo: "Asistencia registrada",
        mensaje: `${lista} ${sinMarcar} sin marcar ${sinMarcar === 1 ? "quedó" : "quedaron"} ${esHoy ? "como falta" : "sin registro"}.`,
      });
    } else {
      setResultado({ tipo: "ok", titulo: "Asistencia registrada correctamente", mensaje: lista });
    }
  };

  const handleEditar = () => setGuardada(false);

  // eslint-disable-next-line no-unused-vars
  const atletaPendiente = atletas.find((a) => a.id === pendienteJustificar);

  if (!nivel) {
    return (
      <div className="p-4">
        <h1>Asistencia</h1>
        <p>No tienes ningún nivel asignado todavía.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="asist-header">
        <div className="asist-header__titulo-bloque">
          <h1>Registrar asistencia</h1>
          <p>{subtitulo ?? "Gestione la asistencia y el historial de sus registros aquí."}</p>
        </div>

        <div className="asist-header__tabs-bloque">
          <div className="ui-tabs" role="tablist">
            {niveles.map((n) => (
              <button
                key={n.id}
                type="button"
                role="tab"
                aria-selected={n.id === nivelActivoIdEfectivo}
                className={`ui-tab${n.id === nivelActivoIdEfectivo ? " ui-tab--activa" : ""}`}
                onClick={() => cambiarNivel(n.id)}
              >
                {n.categoria}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-categoria">
        <ResumenCards
          total={resumen.total}
          porcentaje={resumen.porcentaje}
          presentesMasInpuntuales={resumen.presentes + resumen.inpuntuales}
          faltas={resumen.faltas}
        />

        <div className="asist-controles d-flex align-items-center gap-3 flex-wrap">
          <div className="asist-fecha">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" />
            </svg>
            <input
              type="date"
              aria-label="Fecha de la asistencia"
              value={fecha}
              max={fechaHoy}
              disabled={guardando}
              onChange={(e) => {
                const nueva = e.target.value;
                if (nueva && nueva <= fechaHoy) setFecha(nueva);
              }}
            />
          </div>

          <button type="button" className="btn-consultar" onClick={() => setConsultarAbierto(true)}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />
            </svg>
            Consultar asistencia
          </button>

          <div className="buscar-atleta">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              placeholder="Buscar atleta…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

        </div>

        <div className="asist-tabla-wrapper">
          {cargando ? (
            <p className="asist-cargando">Cargando atletas…</p>
          ) : error ? (
            <EstadoError mensaje={error} onReintentar={() => setRecarga((n) => n + 1)} />
          ) : bloqueo ? (
            <div className="asist-bloqueo" role="status">
              <i className="bi bi-calendar-x" aria-hidden="true" />
              <strong>No se puede tomar asistencia</strong>
              <span>{bloqueo} ({formatearFechaLarga(fecha)}).</span>
            </div>
          ) : atletas.length === 0 ? (
            <p className="asist-cargando">No hay atletas registrados en este nivel.</p>
          ) : atletasFiltrados.length === 0 ? (
            <p className="asist-cargando">No se encontraron atletas con ese nombre.</p>
          ) : (
            <table className="asist-tabla">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Apellido</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {atletasFiltrados.map((atleta) => (
                  <FilaAtleta
                    key={atleta.id}
                    atleta={atleta}
                    estado={estados[atleta.id]?.estado}
                    motivo={estados[atleta.id]?.motivo}
                    bloqueada={guardada}
                    menuAbierto={menuAbierto === atleta.id}
                    onMarcar={(estado) => marcarEstado(atleta.id, estado)}
                    onToggleMenu={() => toggleMenu(atleta.id)}
                    onSeleccionEstado={(estado) => marcarEstado(atleta.id, estado)}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!bloqueo && (<>
        <div className="asist-footer-bar">
          {!guardada ? (
            <button type="button" className="btn-guardar btn-guardar-normal" onClick={() => setConfirmando(true)} disabled={cargando || guardando || resumen.sinMarcar === atletas.length} aria-busy={guardando}>
              {guardando ? (
                <span className="spinner-border spinner-border-sm" aria-hidden="true" />
              ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" />
              </svg>
              )}
              {guardando ? "Guardando…" : "Guardar asistencia"}
            </button>
          ) : (
            <button type="button" className="btn-guardar btn-editar-guardado" onClick={handleEditar}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              Editar asistencia
            </button>
          )}

          <div className="asist-paginacion asist-paginacion-footer">
            <span className="paginacion-info">Mostrando {atletasFiltrados.length} de {atletas.length} atletas</span>
            <div className="paginacion-btns">
              <button type="button" className="btn-pag" disabled>← Anterior</button>
              <button type="button" className="btn-pag btn-pag-num-activo">1</button>
              <button type="button" className="btn-pag" disabled>Siguiente →</button>
            </div>
          </div>
        </div>

        <div className={`asist-tip${guardada ? " asist-tip-ok" : ""}`}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>
          {guardada
            ? "Asistencia guardada. Presiona \"Editar asistencia\" para hacer cambios."
            : "Recuerda guardar la asistencia antes de cerrar la sesión. Los cambios no guardados se perderán."}
          {ultimoCambio && ` Último cambio: ${ultimoCambio.responsable}, ${textoFechaHora(ultimoCambio.actualizado)}.`}
        </div>
        </>)}
      </div>

      <ModalConfirmar
        abierto={confirmando}
        tipo="ok"
        titulo="¿Guardar asistencia?"
        mensaje={
          `${nivel.categoria}, ${formatearFechaLarga(fecha)}. Presentes: ${resumen.presentes}, impuntuales: ${resumen.inpuntuales}, ` +
          `faltas: ${resumen.faltas}, justificados: ${resumen.justificados}.` +
          (resumen.sinMarcar > 0 ? ` Sin marcar: ${resumen.sinMarcar} (${esHoy ? "quedarán como falta" : "quedarán sin registro"}).` : "")
        }
        textoConfirmar="Guardar"
        cargando={guardando}
        onConfirmar={handleGuardar}
        onCancelar={() => setConfirmando(false)}
      />
      <ModalAviso
        abierto={!!resultado}
        tipo={resultado?.tipo}
        titulo={resultado?.titulo}
        mensaje={resultado?.mensaje}
        onCerrar={() => setResultado(null)}
      />
      {/* Se monta al abrir: cada vez arranca en el mes actual, sin arrastrar el mes de la consulta anterior */}
      {consultarAbierto && (
        <ModalConsultar
          abierto
          onCerrar={() => setConsultarAbierto(false)}
          nivel={nivel}
          atletas={atletas}
        />
      )}
    </div>
  );
}