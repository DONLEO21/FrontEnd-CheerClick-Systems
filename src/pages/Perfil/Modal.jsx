export default function Modal({ abierto, onCerrar, children, className = '', labelledBy }) {
  if (!abierto) return null;
  return (
    // mousedown: no se cierra al soltar una selección de texto fuera
    <div
      className="perfil-modal-overlay ui-anim-overlay"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar(); }}
    >
      <div className={`perfil-modal ui-anim-modal ${className}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>
  );
}
