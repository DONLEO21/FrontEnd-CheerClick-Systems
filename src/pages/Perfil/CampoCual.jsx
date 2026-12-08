import { PencilLine } from 'lucide-react';

// texto obligatorio cuando se elige «Otro» / «Otra»
export default function CampoCual({ id, label, valor, onCambiar, disabled = false, maxLength, placeholder, error }) {
  return (
    <div className="perfil-campo-cual">
      <label htmlFor={id}>{label}</label>
      <div className="campo-con-icono">
        <PencilLine size={16} />
        <input
          type="text" id={id} value={valor ?? ''} disabled={disabled} maxLength={maxLength} placeholder={placeholder}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onCambiar(e.target.value)}
        />
      </div>
      {error && <small className="perfil-campo-error" id={`${id}-error`} role="alert">{error}</small>}
    </div>
  );
}
