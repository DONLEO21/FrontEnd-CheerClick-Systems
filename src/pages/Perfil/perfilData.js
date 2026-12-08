import { inicialesDe } from '../../utils/iniciales.js';
import menuAtleta from '../../data/menuAtleta.js';
import menuAdmin from '../../data/menuAdmin.js';
import menuEntrenador from '../../data/menuEntrenador.js';

export const ETIQUETA_ROL = {
  atleta: 'Cuenta atleta',
  entrenador: 'Cuenta entrenador',
  admin: 'Cuenta administrador',
};

export const ETIQUETA_HEADER = {
  atleta: 'Atleta',
  entrenador: 'Entrenador',
  admin: 'Administrador',
};

export const MENUS = {
  atleta: menuAtleta,
  admin: menuAdmin,
  entrenador: menuEntrenador,
};

export const CAMPOS_UNA_VEZ = ['genero', 'fechaNacimiento', 'numeroDocumento'];

export const ETIQUETA_CAMPO = {
  genero: 'Género',
  fechaNacimiento: 'Fecha de nacimiento',
  numeroDocumento: 'Número de documento',
};

export const TIPOS_DOCUMENTO = [
  { value: 'cedula', label: 'Cédula de ciudadanía' },
  { value: 'tarjeta', label: 'Tarjeta de identidad' },
  { value: 'pasaporte', label: 'Pasaporte' },
  { value: 'extranjeria', label: 'Cédula de extranjería' },
  { value: 'registro-civil', label: 'Registro civil' },
];

// mismas opciones del backend
export const GENEROS = [
  { value: 'femenino', label: 'Femenino' },
  { value: 'masculino', label: 'Masculino' },
  { value: 'otro', label: 'Otro' },
];

export const EPS = [
  { value: 'compensar', label: 'Compensar' },
  { value: 'coomeva', label: 'Coomeva' },
  { value: 'famisanar', label: 'Famisanar' },
  { value: 'nuevaeps', label: 'Nueva EPS' },
  { value: 'salud-total', label: 'Salud Total' },
  { value: 'sanitas', label: 'Sanitas' },
  { value: 'sura', label: 'SURA' },
  { value: 'otra', label: 'Otra' },
];

// valores del backend tal cual
export const PARENTESCOS = [
  { value: 'Madre', label: 'Madre' },
  { value: 'Padre', label: 'Padre' },
  { value: 'Tutor', label: 'Tutor' },
  { value: 'Cónyuge', label: 'Cónyuge' },
  { value: 'Otro', label: 'Otro' },
];
export const PARENTESCO_DEFECTO = 'Madre';

// mismos límites del backend
export const MAX_GENERO_OTRO = 30;
export const MAX_EPS_OTRA = 40;
export const MAX_PARENTESCO_OTRO = 30;

export const MAX_FOTO = 5 * 1024 * 1024; // 5MB
export const TIPOS_FOTO = ['image/jpeg', 'image/png'];

// Valores por defecto mientras carga el perfil real desde el backend
export const DATOS_INICIALES = {
  fotoUrl: null,
  nombre: '',
  apellido: '',
  tipoDocumento: 'cedula',
  numeroDocumento: '',
  genero: '',
  generoOtro: '',
  fechaNacimiento: '',
  correo: '',
  telefono: '',
  eps: '',
  epsOtra: '',
  certificadoEpsNombre: '',
  certificadoEpsPath: '',
  certificadoEpsUrl: '',
  certificadoEpsArchivo: null,
  nivel: '',
  planMensualidad: '',
  preferencias: { notificaciones: true, correos: true },
  contactos: [
    { nombre: '', apellido: '', telefono: '', parentesco: 'Madre', parentescoOtro: '' },
    { nombre: '', apellido: '', telefono: '', parentesco: 'Madre', parentescoOtro: '' },
  ],
};

export const BLOQUEOS_INICIALES = {
  genero: false,
  fechaNacimiento: false,
  numeroDocumento: false,
};

export function iniciales(nombreCompleto, apellido = '') {
  return inicialesDe(nombreCompleto, apellido);
}