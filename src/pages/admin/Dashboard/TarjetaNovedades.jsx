import { useEffect, useState } from "react";
import { Banknote, Bell, Megaphone, MessageSquareDot, Shirt } from "lucide-react";
import { MAX_ITEMS, RUTA_NOVEDADES } from "./dashboardAdminData.js";
import useFuente from "../../../hooks/useFuente";
import EstadoTarjeta from "../../../components/Compartidos/EstadoTarjeta";
import { cargarNovedades } from "../../../services/dashboardAdminService";
import { marcarNotificacionLeida, EVENTO_NOTIFICACIONES_LEIDAS } from "../../../services/notificacionesService";

const ICONO = { pqrs: MessageSquareDot, pedido: Shirt, pago: Banknote, notificacion: Bell };
const RUTA = { pqrs: "/admin/pqrs", pedido: "/admin/implementos", pago: "/admin/pagos" };

const rutaDe = (item) => (item.tipo === "notificacion" ? item.ruta : (RUTA[item.tipo] ?? RUTA_NOVEDADES));

/**
 * Máximo MAX_ITEMS novedades. Las notificaciones no leídas llevan un punto y el título en negrita; al abrirlas se marcan
 * como leídas pero SIGUEN en la lista (solo pierden la marca), y la campanita se actualiza al instante.
 */
export default function TarjetaNovedades({ onNavigate }) {
  const { datos, cargando, error, recargar } = useFuente(cargarNovedades);
  const lista = datos ?? [];

  // Leídas en esta sesión de la pantalla (desde la tarjeta o desde la campanita), sin volver a pedir la lista
  const [leidas, setLeidas] = useState(() => new Set());
  const [todasLeidas, setTodasLeidas] = useState(false);
  useEffect(() => {
    const alLeer = (e) => {
      const { id, todas } = e.detail ?? {};
      if (todas) setTodasLeidas(true);
      else if (id) setLeidas((prev) => new Set(prev).add(id));
    };
    window.addEventListener(EVENTO_NOTIFICACIONES_LEIDAS, alLeer);
    return () => window.removeEventListener(EVENTO_NOTIFICACIONES_LEIDAS, alLeer);
  }, []);
  const esNueva = (item) => item.nueva && !todasLeidas && !leidas.has(item.notificacionId);

  const abrir = (item) => {
    if (esNueva(item)) {
      setLeidas((prev) => new Set(prev).add(item.notificacionId)); // la marca se quita ya, sin esperar al servidor
      marcarNotificacionLeida(item.notificacionId).catch(() => {
        setLeidas((prev) => { const s = new Set(prev); s.delete(item.notificacionId); return s; });
      });
    }
    const ruta = rutaDe(item);
    if (ruta) onNavigate(ruta);
  };

  return (
    <article className="tarjeta-dashboard">
      <header className="tarjeta-dashboard__header tarjeta-dashboard__header--icono">
        <span className="icono-cabecera">
          <Megaphone size={22} strokeWidth={2} />
        </span>
        <h2>Novedades</h2>
      </header>

      <div className="tarjeta-dashboard__contenido">
        <EstadoTarjeta cargando={cargando} error={error} onReintentar={recargar} vacio={lista.length === 0} textoVacio="Aún no hay novedades.">
          <ul className="lista-novedades">
            {lista.slice(0, MAX_ITEMS).map((item) => {
              const { id, tipo, titulo, detalle } = item;
              const Icono = ICONO[tipo] ?? Megaphone;
              const nueva = esNueva(item);
              return (
                <li className={`lista-novedades__item${nueva ? " lista-novedades__item--nueva" : ""}`} key={id}>
                  <a
                    href={rutaDe(item) ?? "#"}
                    onClick={(e) => {
                      e.preventDefault();
                      abrir(item);
                    }}
                  >
                    <div className="lista-novedades__icono">
                      <Icono size={24} strokeWidth={2} />
                    </div>
                    <div className="lista-novedades__texto">
                      <h3>
                        {nueva && <span className="lista-novedades__punto" aria-hidden="true" />}
                        {titulo}
                        {nueva && <span className="ui-sr-only"> (sin leer)</span>}
                      </h3>
                      <p>{detalle}</p>
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        </EstadoTarjeta>
      </div>
    </article>
  );
}
