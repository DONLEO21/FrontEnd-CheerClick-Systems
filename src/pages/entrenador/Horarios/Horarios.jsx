
import "./Horarios.css";
import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import CalendarioMes from "./CalendarioMes";
import TarjetaDia from "./TarjetaDia";
import TarjetaTipos from "./TarjetaTipos";
import ResumenMes from "./ResumenMes";
import ModalSesion from "./ModalSesion";
import SelectorNivel from "./SelectorNivel";
import AvisoToast from "../../../components/Compartidos/AvisoToast";
import useAviso from "../../../hooks/useAviso";
import { listarNiveles, listarSesiones, guardarSesion as guardarSesionApi } from "../../../services/horariosService";
import { obtenerRegistrosMes, construirMapaAsistencia, resumirMes } from "../../../services/asistenciaService";
import { fechaHoyISO } from "../../../services/data";

import {
  TIPOS_BASE,
  todosLosDiasDelNivel,
  esDiaEntrenamiento,
  claveFecha,
  etiquetaFechaLarga,
  fechasDeEntrenamiento,
  sesionPorDefecto,
} from "./calendarioData";

// Siempre muestra los niveles del usuario como ENTRENADOR (el backend los limita: entrenador, o administrador con el rol
// adicional en la vista de entrenador). Con varios niveles hay un selector; con uno solo, el nivel va fijo.
function HorariosEntrenadorContenido() {
  const navigate = useNavigate();
  // al volver de asistencia se abre el mismo nivel y dia
  const { state: origen } = useLocation();

  const [niveles, setNiveles] = useState([]);
  const [sesiones, setSesiones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [nivelActivoId, setNivelActivoId] = useState(null);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setNivelActivoId(null);

    Promise.all([
      listarNiveles(),
      listarSesiones(),
    ])
      .then(([n, s]) => {
        if (!activo) return;
        // El backend ya devuelve solo los niveles del entrenador (el administrador ve todos)
        setNiveles(n);
        setSesiones(s);
      })
      .catch((err) => activo && setError(err))
      .finally(() => activo && setCargando(false));

    return () => {
      activo = false;
    };
  }, []);

  const { aviso, mostrarAviso } = useAviso({ tipoPorDefecto: "ok" });
  const avisoErrorApi = (err) =>
    mostrarAviso(err?.message || "No se pudo completar la acción. Inténtalo de nuevo.", "error");

  useEffect(() => {
    if (!niveles.length || nivelActivoId !== null) return;
    setNivelActivoId(niveles.find((n) => n.id === origen?.nivelId)?.id ?? niveles[0].id);
  }, [niveles, nivelActivoId, origen]);

  const nivelActivo = useMemo(
    () => niveles.find((n) => String(n.id) === String(nivelActivoId)) || null,
    [niveles, nivelActivoId]
  );

  const diasEntrenamiento = useMemo(
    () => todosLosDiasDelNivel(nivelActivo),
    [nivelActivo]
  );

  const hoy = origen?.fecha ? new Date(`${origen.fecha}T00:00:00`) : new Date();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth());
  const [dia, setDia] = useState(hoy.getDate());

  const fechaActiva = claveFecha(anio, mes, dia);

  const sesionesDelNivel = useMemo(
    () => sesiones.filter((s) => String(s.nivelId) === String(nivelActivoId)),
    [sesiones, nivelActivoId]
  );
  const sesionGuardada = sesionesDelNivel.find((s) => s.fecha === fechaActiva);
  const numeroDiaSemana = new Date(anio, mes, dia).getDay();
  const sesionActiva =
    sesionGuardada || sesionPorDefecto(nivelActivo, fechaActiva, numeroDiaSemana);

  const hayEntrenamiento =
    !!nivelActivo && esDiaEntrenamiento(anio, mes, dia, diasEntrenamiento);


  // asistencia real del mes que se esta viendo
  const claveMes = `${nivelActivoId}-${anio}-${mes}`;
  const [asistenciaMes, setAsistenciaMes] = useState({ clave: "", registros: [], error: false });
  const [recargaAsistencia, setRecargaAsistencia] = useState(0);

  useEffect(() => {
    if (!nivelActivoId) return;
    let activo = true;
    const clave = `${nivelActivoId}-${anio}-${mes}`;
    setAsistenciaMes({ clave: "", registros: [], error: false });
    obtenerRegistrosMes(nivelActivoId, anio, mes)
      .then((registros) => activo && setAsistenciaMes({ clave, registros, error: false }))
      .catch(() => activo && setAsistenciaMes({ clave, registros: [], error: true }));
    return () => {
      activo = false;
    };
  }, [nivelActivoId, anio, mes, recargaAsistencia]);

  const asistenciaLista = asistenciaMes.clave === claveMes && !asistenciaMes.error;
  const errorAsistencia = asistenciaMes.clave === claveMes && asistenciaMes.error;

  const fechasRegistradas = useMemo(
    () => new Set(asistenciaLista ? asistenciaMes.registros.map((r) => r.fecha) : []),
    [asistenciaLista, asistenciaMes]
  );

  const fechaHoy = fechaHoyISO();
  const asistenciaDelDia = (() => {
    if (fechasRegistradas.has(fechaActiva)) return { clase: "registrada", icono: "bi-check-circle", texto: "Registrada" };
    if (!hayEntrenamiento) return { clase: "neutra", icono: "bi-dash-circle", texto: "Sin sesión" };
    if (sesionActiva.estado !== "activa") {
      return { clase: "neutra", icono: "bi-x-circle", texto: sesionActiva.estado === "cancelada" ? "Cancelada" : "Suspendida" };
    }
    if (fechaActiva > fechaHoy) return { clase: "neutra", icono: "bi-calendar-event", texto: "Próxima" };
    if (errorAsistencia) return { clase: "neutra", icono: "bi-exclamation-circle", texto: "No disponible" };
    if (!asistenciaLista) return { clase: "neutra", icono: "bi-clock", texto: "Cargando…" };
    return { clase: "pendiente", icono: "bi-clock", texto: "Pendiente" };
  })();

  const asistenciaRegistrada = asistenciaDelDia.clase === "registrada";
  // por que no se puede tomar la lista de ese dia
  const motivoBloqueo = nivelActivo?.inhabilitado
    ? "El nivel está inhabilitado."
    : asistenciaRegistrada
      ? ""
      : sesionActiva.estado !== "activa"
        ? "Esta sesión no se va a realizar."
        : fechaActiva > fechaHoy
          ? "Podrás tomar la asistencia el día de la sesión."
          : "";

  const irAAsistencia = () =>
    navigate("/entrenador/asistencia", { state: { nivelId: nivelActivoId, fecha: fechaActiva } });

  const [tiposPersonalizados, setTiposPersonalizados] = useState([]);
  const [tiposSeleccionados, setTiposSeleccionados] = useState([]);
  const [guardadoOk, setGuardadoOk] = useState(false);

  useEffect(() => {
    setTiposSeleccionados(sesionGuardada?.tipos || []);
    setGuardadoOk(false);
  }, [fechaActiva, nivelActivoId, sesionGuardada?.id]);

  const tiposDisponibles = useMemo(() => {
    const extras = tiposPersonalizados.filter((t) => !TIPOS_BASE.includes(t));
    return [...TIPOS_BASE, ...extras];
  }, [tiposPersonalizados]);

  const alternarTipo = (tipo) => {
    setTiposSeleccionados((prev) =>
      prev.includes(tipo) ? prev.filter((t) => t !== tipo) : [...prev, tipo]
    );
  };

  const agregarTipoPersonalizado = (tipo) => {
    if (tiposDisponibles.includes(tipo)) {
      return mostrarAviso("Ese tipo ya existe.", "advertencia");
    }
    setTiposPersonalizados((prev) => [...prev, tipo]);
    setTiposSeleccionados((prev) => [...prev, tipo]);
  };


  const persistirSesion = (cambios) =>
    guardarSesionApi(
      sesionGuardada,
      cambios,
      sesionPorDefecto(nivelActivo, fechaActiva, numeroDiaSemana)
    ).then((guardada) => {
      setSesiones((prev) =>
        sesionGuardada
          ? prev.map((s) => (s.id === sesionGuardada.id ? guardada : s))
          : [...prev, guardada]
      );
      return guardada;
    });

  const guardarTipos = () => {
    if (!hayEntrenamiento) return;
    persistirSesion({ tipos: tiposSeleccionados })
      .then(() => {
        setGuardadoOk(true);
        mostrarAviso("Tipos de entrenamiento guardados.", "ok");
        setTimeout(() => setGuardadoOk(false), 2000);
      })
      .catch(avisoErrorApi);
  };

  const [modalAbierto, setModalAbierto] = useState(false);
  const [formSesion, setFormSesion] = useState(sesionPorDefecto(null, ""));

  const abrirModal = () => {
    setFormSesion({ ...sesionActiva });
    setModalAbierto(true);
  };

  const guardarSesion = () => {
    const { horaInicio, horaFin } = formSesion;
    if (!horaInicio || !horaFin) {
      return mostrarAviso("Ingresa las horas de inicio y fin.", "error");
    }
    if (horaInicio >= horaFin) {
      return mostrarAviso("La hora de fin debe ser mayor a la de inicio.", "error");
    }

    persistirSesion({
      horaInicio,
      horaFin,
      enfoque: formSesion.enfoque.trim(),
      lugar: formSesion.lugar.trim(),
      notas: formSesion.notas.trim(),
      estado: formSesion.estado,
    })
      .then(() => {
        mostrarAviso("Sesión actualizada correctamente.", "ok");
        setModalAbierto(false);
      })
      .catch(avisoErrorApi);
  };

  const mesAnterior = () => {
    if (mes === 0) {
      setMes(11);
      setAnio((a) => a - 1);
    } else {
      setMes((m) => m - 1);
    }
    setDia(1);
  };

  const mesSiguiente = () => {
    if (mes === 11) {
      setMes(0);
      setAnio((a) => a + 1);
    } else {
      setMes((m) => m + 1);
    }
    setDia(1);
  };

  const totales = useMemo(() => {
    const noRealizadas = new Set(sesionesDelNivel.filter((s) => s.estado !== "activa").map((s) => s.fecha));
    // tambien cuentan los dias extra en los que se tomo lista
    const fechas = new Set([
      ...fechasDeEntrenamiento(anio, mes, diasEntrenamiento).filter((f) => !noRealizadas.has(f)),
      ...fechasRegistradas,
    ]);

    const mapa = construirMapaAsistencia(asistenciaLista ? asistenciaMes.registros : []);
    const r = resumirMes(mapa, Object.keys(mapa), fechaHoy);

    return {
      sesiones: fechas.size,
      tomadas: fechasRegistradas.size,
      asistencias: r.presentes + r.inpuntuales,
      faltas: r.faltas,
      tardes: r.inpuntuales,
      justificadas: r.justificadas,
      porcentaje: r.porcentaje,
    };
  }, [anio, mes, diasEntrenamiento, sesionesDelNivel, fechasRegistradas, asistenciaLista, asistenciaMes, fechaHoy]);


  if (cargando) {
    return (
      <main className="ui-contenido container-fluid py-5 text-center text-secondary">
        <div className="spinner-border text-danger mb-3" role="status" />
        <p>Cargando calendario…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="ui-contenido container-fluid py-5 text-center text-danger">
        <p className="fw-semibold mb-2">No se pudo conectar con la API.</p>
        <p className="text-secondary small mb-0">
          Inténtalo de nuevo en unos minutos.
        </p>
      </main>
    );
  }

  if (niveles.length === 0) {
    return (
      <main className="ui-contenido container-fluid py-5 text-center text-secondary">
        <i className="bi bi-exclamation-circle" style={{ fontSize: "2rem" }} />
        <p className="fw-semibold mt-2 mb-1">No tienes un nivel asignado.</p>
        <p className="small mb-0">Pídele al administrador que te asigne un nivel.</p>
      </main>
    );
  }

  return (
    <main className="ui-contenido">
      {/* Encabezado */}
      <div className="encabezado-calendario">
        <div className="contenedor-titulos">
          <h2 className="titulo-pagina">Calendario de Entrenamientos</h2>
          <p className="subtitulo-horario">
            {niveles.length > 1
              ? "Gestione los horarios de entrenamiento de sus niveles"
              : "Gestione los horarios de entrenamiento de su nivel"}
          </p>
        </div>

        <div className="d-flex align-items-center gap-3 flex-wrap">
          {/* Con varios niveles a cargo se elige cuál ver; con uno solo va fijo */}
          {niveles.length > 1 && (
            <SelectorNivel
              niveles={niveles}
              nivelActivoId={nivelActivoId}
              onCambiar={setNivelActivoId}
            />
          )}
          {niveles.length === 1 && nivelActivo && (
            <div className="selector-nivel">
              <span className="etiqueta-selector-nivel">Tu nivel:</span>
              <span className="nivel-asignado">{nivelActivo.categoria}</span>
            </div>
          )}

          <div className={`asistencia-badge ${asistenciaDelDia.clase}`}>
            <i className={`bi ${asistenciaDelDia.icono}`} />
            <div className="texto-insignia">
              <small>Asistencia del día:</small>
              <strong>{asistenciaDelDia.texto}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="disposicion-calendario">
        <div className="panel-izquierdo">
          <TarjetaDia
            anio={anio}
            mes={mes}
            dia={dia}
            sesion={sesionActiva}
            hayEntrenamiento={hayEntrenamiento}
            diasEntrenamiento={diasEntrenamiento}
            asistenciaRegistrada={asistenciaRegistrada}
            motivoBloqueo={motivoBloqueo}
            onIrAAsistencia={irAAsistencia}
            onEditarSesion={abrirModal}
          />

          <TarjetaTipos
            nivel={nivelActivo}
            tiposSeleccionados={tiposSeleccionados}
            tiposDisponibles={tiposDisponibles}
            deshabilitado={!hayEntrenamiento}
            onAlternarTipo={alternarTipo}
            onAgregarTipo={agregarTipoPersonalizado}
            onGuardar={guardarTipos}
            guardadoOk={guardadoOk}
          />
        </div>

        <div className="panel-derecho">
          <CalendarioMes
            anio={anio}
            mes={mes}
            diaSeleccionado={dia}
            diasEntrenamiento={diasEntrenamiento}
            sesiones={sesionesDelNivel}
            fechasRegistradas={fechasRegistradas}
            onSeleccionarDia={setDia}
            onMesAnterior={mesAnterior}
            onMesSiguiente={mesSiguiente}
          />

          <ResumenMes
            anio={anio}
            mes={mes}
            totales={totales}
            cargando={!asistenciaLista && !errorAsistencia}
            error={errorAsistencia}
            onReintentar={() => setRecargaAsistencia((n) => n + 1)}
          />
        </div>
      </div>

      <ModalSesion
        abierto={modalAbierto}
        subtitulo={etiquetaFechaLarga(anio, mes, dia)}
        form={formSesion}
        setForm={setFormSesion}
        onCerrar={() => setModalAbierto(false)}
        onGuardar={guardarSesion}
      />

      <AvisoToast aviso={aviso} />
    </main>
  );
}

// Clase raíz del módulo: todos sus estilos viven bajo .ent-horarios
export default function HorariosEntrenador(props) {
  return (
    <div className="ent-horarios">
      <HorariosEntrenadorContenido {...props} />
    </div>
  );
}
