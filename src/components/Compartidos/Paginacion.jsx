import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import './Paginacion.css'

// pagina la lista; cuando cambia "reinicio" (busqueda o filtros) vuelve a la pagina 1
export function usePaginacion(lista, porPagina, reinicio) {
  const [pagina, setPagina] = useState(1)

  useEffect(() => { setPagina(1) }, [reinicio])

  return useMemo(() => {
    const total = lista.length
    const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
    const actual = Math.min(pagina, totalPaginas)
    const inicio = (actual - 1) * porPagina
    return {
      visibles: lista.slice(inicio, inicio + porPagina),
      actual, totalPaginas, total, inicio, porPagina,
      cambiar: setPagina,
    }
  }, [lista, porPagina, pagina])
}

// solo se muestra si hay mas elementos de los que caben en una pagina
export default function Paginacion({ p, etiqueta = 'paginación de la tabla' }) {
  if (p.total <= p.porPagina) return null
  return (
    <footer className="paginacion">
      <span>Mostrando {p.inicio + 1}–{p.inicio + p.visibles.length} de {p.total}</span>
      <div className="paginacion__controles" role="group" aria-label={etiqueta}>
        <button type="button" aria-label="Página anterior"
          disabled={p.actual === 1} onClick={() => p.cambiar(p.actual - 1)}>
          <ChevronLeft size={18} strokeWidth={2.2} />
        </button>
        <span className="paginacion__indicador">{p.actual} / {p.totalPaginas}</span>
        <button type="button" aria-label="Página siguiente"
          disabled={p.actual >= p.totalPaginas} onClick={() => p.cambiar(p.actual + 1)}>
          <ChevronRight size={18} strokeWidth={2.2} />
        </button>
      </div>
    </footer>
  )
}
