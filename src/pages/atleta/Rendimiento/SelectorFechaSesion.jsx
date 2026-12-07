import { useState } from "react";
import { aISO, formatearFechaLarga, nombreMes } from "../../../services/data";

const DIAS_SEMANA = ["L", "M", "X", "J", "V", "S", "D"];

// calendario para elegir la sesion: solo se pueden tocar las faltas y los proximos entrenamientos
function SelectorFechaSesion({ id, valor, faltas, proximas, hoyISO, disabled, onCambiar }) {
  const [abierto, setAbierto] = useState(false);
  const [mes, setMes] = useState(valor.slice(0, 7));

  const meses = [...faltas, ...proximas, valor].map((f) => f.slice(0, 7)).sort();
  const [anio, numMes] = mes.split("-").map(Number);
  const desfase = (new Date(anio, numMes - 1, 1).getDay() + 6) % 7;
  const totalDias = new Date(anio, numMes, 0).getDate();

  const mover = (delta) => setMes(aISO(new Date(anio, numMes - 1 + delta, 1)).slice(0, 7));

  const alternar = () => {
    setMes(valor.slice(0, 7));
    setAbierto(!abierto);
  };

  const elegir = (fecha) => {
    onCambiar(fecha);
    setAbierto(false);
  };

  return (
    <div className="rend-fecha">
      <button type="button" id={id} className="rend-fecha__boton" aria-expanded={abierto} disabled={disabled} onClick={alternar}>
        {formatearFechaLarga(valor)}
        <i className="bi bi-calendar-event" aria-hidden="true"></i>
      </button>

      {abierto && (
        <div className="rend-fecha__panel">
          <div className="rend-fecha__nav">
            <button type="button" className="rend-btn-nav" aria-label="Mes anterior" disabled={mes <= meses[0]} onClick={() => mover(-1)}>
              <i className="bi bi-chevron-left" aria-hidden="true"></i>
            </button>
            <span aria-live="polite">{nombreMes(numMes - 1)} {anio}</span>
            <button type="button" className="rend-btn-nav" aria-label="Mes siguiente" disabled={mes >= meses[meses.length - 1]} onClick={() => mover(1)}>
              <i className="bi bi-chevron-right" aria-hidden="true"></i>
            </button>
          </div>

          <div className="rend-fecha__grid">
            {DIAS_SEMANA.map((d) => <span key={d} className="rend-fecha__nombre" aria-hidden="true">{d}</span>)}
            {Array.from({ length: totalDias }, (_, i) => {
              const fecha = `${mes}-${String(i + 1).padStart(2, "0")}`;
              const esFalta = faltas.includes(fecha);
              const esProxima = proximas.includes(fecha);
              const clases = ["rend-fecha__dia"];
              if (esFalta) clases.push("rend-fecha__dia--falta");
              if (esProxima) clases.push("rend-fecha__dia--entreno");
              if (fecha === hoyISO) clases.push("rend-fecha__dia--hoy");
              if (fecha === valor) clases.push("rend-fecha__dia--elegido");
              return (
                <button
                  key={fecha}
                  type="button"
                  className={clases.join(" ")}
                  style={i === 0 ? { gridColumnStart: desfase + 1 } : undefined}
                  disabled={!esFalta && !esProxima}
                  aria-pressed={fecha === valor}
                  aria-label={`${formatearFechaLarga(fecha)}${esFalta ? ", falta" : esProxima ? ", entrenamiento" : ""}`}
                  onClick={() => elegir(fecha)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <div className="rend-fecha__leyenda">
            <span><i className="rend-fecha__punto rend-fecha__dia--entreno"></i>Entrenamiento</span>
            {faltas.length > 0 && <span><i className="rend-fecha__punto rend-fecha__dia--falta"></i>Falta</span>}
            <span><i className="rend-fecha__punto rend-fecha__dia--elegido"></i>Seleccionado</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default SelectorFechaSesion;
