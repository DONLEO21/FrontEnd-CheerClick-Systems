import { User, Phone, Users } from 'lucide-react';
import Campo from './Campo.jsx';
import CampoCual from './CampoCual.jsx';
import { PARENTESCOS, MAX_PARENTESCO_OTRO } from './perfilData.js';

export default function BloqueContacto({ numero, contacto, editando, onCambio, errores = {} }) {
  const p = `emergencia${numero}`;
  const aria = (campo) => (errores[campo] ? { 'aria-invalid': true, 'aria-describedby': `${p}-${campo}-error` } : {});

  return (
    <div className="contacto-bloque">
      <div className="contacto-bloque__cabecera">
        <h4>Contacto {numero}</h4>
        <span className="contacto-bloque__etiqueta">
          {numero === 1 ? 'Principal' : 'Secundario'}
        </span>
      </div>

      <div className="campos-grid">
        <Campo id={`${p}-nombre`} label="Nombre" icono={User} error={errores.nombre}>
          <input
            type="text" placeholder="—" id={`${p}-nombre`} value={contacto.nombre} disabled={!editando} {...aria('nombre')}
            onChange={(e) => onCambio('nombre', e.target.value)}
          />
        </Campo>
        <Campo id={`${p}-apellido`} label="Apellido" icono={User} error={errores.apellido}>
          <input
            type="text" placeholder="—" id={`${p}-apellido`} value={contacto.apellido} disabled={!editando} {...aria('apellido')}
            onChange={(e) => onCambio('apellido', e.target.value)}
          />
        </Campo>
        <Campo id={`${p}-telefono`} label="Teléfono" icono={Phone} error={errores.telefono}>
          <input
            type="tel" placeholder="—" id={`${p}-telefono`} value={contacto.telefono} disabled={!editando} {...aria('telefono')}
            onChange={(e) => onCambio('telefono', e.target.value)}
          />
        </Campo>
        <Campo
          id={`${p}-parentesco`} label="Parentesco" icono={Users}
          extra={contacto.parentesco === 'Otro' && (
            <CampoCual
              id={`${p}-parentesco-otro`} label="¿Cuál parentesco?" placeholder="Ej.: Abuela, Tío" maxLength={MAX_PARENTESCO_OTRO}
              valor={contacto.parentescoOtro} disabled={!editando} error={errores.parentescoOtro}
              onCambiar={(v) => onCambio('parentescoOtro', v)}
            />
          )}
        >
          <select
            id={`${p}-parentesco`} value={contacto.parentesco} disabled={!editando}
            onChange={(e) => onCambio('parentesco', e.target.value)}
          >
            {PARENTESCOS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Campo>
      </div>
    </div>
  );
}
