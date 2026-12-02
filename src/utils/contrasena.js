// Política de contraseña (RF-005 / RNF-006): mínimo 8 caracteres, al menos una letra mayúscula y un número.
// Es la MISMA regla del backend (src/helpers/validacionesUsuario.helpers.js): si se cambia allá, se cambia aquí.

// \p{Lu}: cualquier letra mayúscula, también con tilde o Ñ (Á, É, Ñ…), no solo A-Z.
export const CONTRASENA_REGEX = /^(?=.*\p{Lu})(?=.*\d).{8,}$/u;
export const MENSAJE_CONTRASENA = 'La contraseña debe tener mínimo 8 caracteres, una letra mayúscula y un número.';

/** Texto corto para el placeholder de los campos de contraseña nueva. */
export const PISTA_CONTRASENA = 'Mín. 8 caracteres, una mayúscula y un número';

/** Cada regla por separado, para mostrar en vivo cuáles cumple la contraseña mientras se escribe. */
export const REQUISITOS_CONTRASENA = [
  { id: 'largo', texto: 'Mínimo 8 caracteres', cumple: (c) => c.length >= 8 },
  { id: 'mayuscula', texto: 'Una letra mayúscula', cumple: (c) => /\p{Lu}/u.test(c) },
  { id: 'numero', texto: 'Un número', cumple: (c) => /\d/.test(c) },
];

/** Devuelve el mensaje de error si la contraseña no cumple la política, o '' si es válida. */
export function validarContrasena(contrasena) {
  return typeof contrasena === 'string' && CONTRASENA_REGEX.test(contrasena) ? '' : MENSAJE_CONTRASENA;
}
