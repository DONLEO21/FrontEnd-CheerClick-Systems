import { Check, Circle } from 'lucide-react'
import { REQUISITOS_CONTRASENA } from '../../utils/contrasena'

/**
 * Lista en vivo de las reglas de la contraseña (mínimo 8, una mayúscula, un número): cada una se marca en verde al cumplirse.
 * `marcarFaltantes`: tras intentar guardar, las reglas que aún no se cumplen se pintan en rojo.
 * Estilos: .ui-requisitos-clave en global.css
 */
export default function RequisitosContrasena({ id, contrasena = '', marcarFaltantes = false }) {
  return (
    <ul className="ui-requisitos-clave" id={id} aria-label="Requisitos de la contraseña">
      {REQUISITOS_CONTRASENA.map((r) => {
        const ok = r.cumple(contrasena)
        const estado = ok ? 'ok' : marcarFaltantes ? 'falta' : 'pendiente'
        return (
          <li key={r.id} className={`ui-requisitos-clave__item ui-requisitos-clave__item--${estado}`}>
            {ok ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <Circle size={12} strokeWidth={2.5} aria-hidden="true" />}
            <span>{r.texto}</span>
            <span className="ui-sr-only">{ok ? ' (cumplido)' : ' (pendiente)'}</span>
          </li>
        )
      })}
    </ul>
  )
}
