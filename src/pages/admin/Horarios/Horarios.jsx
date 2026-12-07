
import "./Horarios.css";
import { useState, useEffect } from "react";

import NivelCard from "./NivelCard";
import ModalNivel from "./ModalNivel";
import AvisoToast from "../../../components/Compartidos/AvisoToast";
import useAviso from "../../../hooks/useAviso";

import {
  listarNiveles,
  guardarNivel as guardarNivelApi,
  alternarNivel,
} from "../../../services/horariosService";

const ESTADO_INICIAL_NIVEL = {
  id: null,
  categoria: "",
  entrenador: "",     // nombre (solo para mostrar)
  entrenadorId: null, // ID del usuario elegido en el selector: lo que se guarda
  entrenadorIdOriginal: null, // el que tenía el nivel al abrir el formulario (si no cambia, no se vuelve a validar)
  foto: "",
  horarios: [{ dias: [], inicio: "18:00", fin: "20:00" }],
};

function HorariosContenido() {
  const [niveles, setNiveles] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;
    setCargando(true);

    listarNiveles()
      .then((n) => activo && setNiveles(n))
      .catch((err) => activo && setError(err))
      .finally(() => activo && setCargando(false));

    return () => {
      activo = false;
    };
  }, []);

  const { aviso, mostrarAviso } = useAviso({ tipoPorDefecto: "ok" });
  const avisoErrorApi = (err) =>
    mostrarAviso(err?.message || "No se pudo completar la acción. Inténtalo de nuevo.", "error");

  const [modalNivelAbierto, setModalNivelAbierto] = useState(false);
  const [formNivel, setFormNivel] = useState(ESTADO_INICIAL_NIVEL);

  /* ═══════════════════ CRUD NIVELES ═══════════════════ */

  const abrirNuevoNivel = () => {
    setFormNivel(ESTADO_INICIAL_NIVEL);
    setModalNivelAbierto(true);
  };

  const abrirEditarNivel = (nivel) => {
    setFormNivel({
      ...nivel,
      entrenadorIdOriginal: nivel.entrenadorId,
      horarios: nivel.horarios.map((b) => ({ ...b, dias: [...b.dias] })),
    });
    setModalNivelAbierto(true);
  };

  const guardarNivel = () => {
    const categoria = formNivel.categoria.trim();
    if (!categoria) return mostrarAviso("El nombre del nivel es obligatorio.", "error");
    if (!formNivel.entrenadorId) return mostrarAviso("Selecciona el entrenador del nivel.", "error");

    for (const bloque of formNivel.horarios) {
      if (!bloque.dias.length) {
        return mostrarAviso("Cada horario debe tener al menos un día seleccionado.", "error");
      }
      if (!bloque.inicio || !bloque.fin || bloque.inicio >= bloque.fin) {
        return mostrarAviso("Revisa las horas: la de fin debe ser mayor a la de inicio.", "error");
      }
    }

    const esNuevo = formNivel.id === null;
    guardarNivelApi({ id: formNivel.id, categoria, entrenadorId: formNivel.entrenadorId, entrenadorIdOriginal: formNivel.entrenadorIdOriginal, foto: formNivel.foto, horarios: formNivel.horarios })
      .then((guardado) => {
        setNiveles((prev) => (esNuevo ? [...prev, guardado] : prev.map((n) => (n.id === guardado.id ? guardado : n))));
        mostrarAviso(esNuevo ? "Nivel creado." : "Cambios guardados.", "ok");
        setModalNivelAbierto(false);
      })
      .catch(avisoErrorApi);
  };

  // UPDATE parcial inhabilitar / habilitar
  const alternarNivelHandler = (nivel) => {
    alternarNivel(nivel)
      .then((actualizado) => {
        setNiveles((prev) => prev.map((n) => (n.id === nivel.id ? actualizado : n)));
      })
      .catch(avisoErrorApi);
  };

  // TODO(backend): no existe DELETE de niveles; solo se inhabilitan.

  if (cargando) {
    return (
      <main className="ui-contenido container-fluid py-5 text-center text-secondary">
        <div className="spinner-border text-danger mb-3" role="status" />
        <p>Cargando información…</p>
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

  return (
    <main className="ui-contenido">
      <div className="encabezado-pagina">
        <h1 className="h3 fw-bold">Panel de Gestión</h1>
        <p className="text-secondary">Niveles y horarios del club</p>
      </div>

      <section>
        <div className="encabezado-panel d-flex flex-wrap justify-content-between align-items-center mb-4 pb-3 gap-2">
          <div>
            <h2 className="titulo-panel">Niveles de Entrenamiento</h2>
            <p className="descripcion-panel">Gestiona los niveles y sus entrenadores</p>
          </div>
          <button type="button" className="btn-nueva-categoria" onClick={abrirNuevoNivel}>
            <i className="bi bi-plus-lg" />
            Nuevo Nivel
          </button>
        </div>

        <div className="row g-4">
          {niveles.map((nivel, i) => (
            <div className="col-12 col-md-6 col-xl-4" key={nivel.id}>
              <NivelCard
                nivel={nivel}
                onModificar={abrirEditarNivel}
                onInhabilitar={alternarNivelHandler}
                delay={i * 0.08}
              />
            </div>
          ))}
        </div>
      </section>

      <ModalNivel
        abierto={modalNivelAbierto}
        formNivel={formNivel}
        setFormNivel={setFormNivel}
        onCerrar={() => setModalNivelAbierto(false)}
        onGuardar={guardarNivel}
        onAviso={mostrarAviso}
      />

      <AvisoToast aviso={aviso} />
    </main>
  );
}

// Clase raíz del módulo: todos sus estilos viven bajo .adm-horarios
export default function Horarios(props) {
  return (
    <div className="adm-horarios">
      <HorariosContenido {...props} />
    </div>
  );
}
