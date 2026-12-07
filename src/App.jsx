import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Rutaprotegida from './components/Rutaprotegida.jsx';
import Landing from './components/landing/Landing.jsx';
import AuthPage from './components/auth/AuthPage.jsx';
import DashboardAdmin from './pages/admin/Dashboard/DashboardAdmin.jsx';
import SolicitudesCuentas from './pages/admin/Cuentas/SolicitudesCuentas.jsx';
import DashboardEntrenador from './pages/entrenador/Dashboard/DashboardEntrenador.jsx';
import DashboardAtleta from './pages/atleta/Dashboard/DashboardAtleta.jsx';
import PerfilUsuario from './pages/Perfil/PerfilUsuario.jsx';
import PanelLayout from './layouts/PanelLayout.jsx';
import menuAdmin from './data/menuAdmin.js';
import menuAtleta from './data/menuAtleta.js';
import menuEntrenador from './data/menuEntrenador.js';
import AdminHorarios from './pages/admin/Horarios/Horarios.jsx';
import AdminAsistencia from './pages/admin/Asistencia/Asistencia';
import EntreAsistencia from './pages/entrenador/Asistencia/Asistencia';
import RendimientoAdmin from './pages/admin/Rendimiento/Rendimiento.jsx';
import RendimientoAtleta from './pages/atleta/Rendimiento/Rendimiento.jsx';
import { SesionProvider } from './context/SesionContext';
import CambiarClave from './components/auth/CambiarClave.jsx';

// rutas con sidebar y header segun el rol
const area = (rol, items, etiqueta, inicioHref) => (
  <Rutaprotegida rolPermitido={rol}>
    <PanelLayout items={items} rol={etiqueta} inicioHref={inicioHref} />
  </Rutaprotegida>
);

export default function App() {
  return (
    <SesionProvider>
    <BrowserRouter>
      <Routes>
        {/* Públicas */}
        <Route path="/" element={<Landing />} />
        <Route path="/acceso" element={<AuthPage />} />
        {/* cambio de contraseña temporal */}
        <Route path="/cambiar-clave" element={<CambiarClave />} />

        {/* Área Administrador */}
        <Route element={area('administrador', menuAdmin, 'Administrador', '/admin')}>
          <Route path="/admin" element={<DashboardAdmin />} />
          <Route path="/admin/usuarios" element={<SolicitudesCuentas />} />
          <Route path="/admin/horarios" element={<AdminHorarios />} />
          <Route path="/admin/asistencia" element={<AdminAsistencia />} />
          <Route path="/admin/rendimiento" element={<RendimientoAdmin />} />
          <Route path="/admin/perfil" element={<PerfilUsuario rol="admin" />} />
          {/* modulos que todavia no estan en esta rama */}
          <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
        </Route>

        {/* Área Entrenador */}
        <Route element={area('entrenador', menuEntrenador, 'Entrenador', '/entrenador')}>
          <Route path="/entrenador" element={<DashboardEntrenador />} />
          <Route path="/entrenador/asistencia" element={<EntreAsistencia />} />
          <Route path="/entrenador/rendimiento" element={<RendimientoAdmin esEntrenador />} />
          <Route path="/entrenador/perfil" element={<PerfilUsuario rol="entrenador" />} />
          <Route path="/entrenador/*" element={<Navigate to="/entrenador" replace />} />
        </Route>

        {/* Área Atleta */}
        <Route element={area('atleta', menuAtleta, 'Atleta', '/atleta')}>
          <Route path="/atleta" element={<DashboardAtleta />} />
          <Route path="/atleta/rendimiento" element={<RendimientoAtleta />} />
          <Route path="/atleta/perfil" element={<PerfilUsuario rol="atleta" />} />
          <Route path="/atleta/*" element={<Navigate to="/atleta" replace />} />
        </Route>

        {/* Cualquier URL que no exista: evita la pantalla en blanco */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </SesionProvider>
  );
}
