import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { auth, db } from '../src/services/firebaseConfig'; 
import { onAuthStateChanged, signOut } from 'firebase/auth'; 
import { doc, getDoc } from 'firebase/firestore';

// COMPONENTE DE PROTECCIÓN CORREGIDO
import ProtectedRoute from './components/ProtectedRoute';

// IMPORTACIONES EXISTENTES
import LoginAdmin from '../src/auth/LoginAdmin'; 
import LoginEstudiante from '../src/auth/LoginEstudiante';
import AdminBeacons from '../src/admin/AdminBeacons';
import Inicio from '../src/estudiante/Inicio';
import HomeAdmin from '../src/admin/HomeAdmin';
import PerfilAdmin from '../src/admin/PerfilAdmin';
import LogAuditoria from '../src/admin/LogAuditoria';
import RecuperarContraseña from '../src/estudiante/RecuperarContraseña';
import MonitorSalud from '../src/admin/Monitor.salud';
import RegistroEstudiante from '../src/estudiante/RegistroEstudiante';
import RegistroAdmin from '../src/admin/RegistroAdmin';
import HorarioSemanal from './estudiante/HorarioSemanal';
import PerfilEstudiante from './estudiante/PerfilEstudiante';
import EstudianteDashboard from './estudiante/EstudianteDashboard';
import AdminReports from './admin/AdminReports';
import HomeDocente from './admin/docente/HomeDocente';
import AsistenciaVivo from './admin/docente/AsistenciaVivo';
import Buzon from './admin/docente/Buzon';
import BuzonAdmin from './admin/BuzonAdmin';
import PerfilDocente from './admin/docente/PerfilDocente';
import HorarioLaboral from './admin/docente/HorarioLaboral';


function App() {
  const [usuario, setUsuario] = useState<any>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const desuscribir = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const docSnap = await getDoc(doc(db, "usuarios", user.uid));
        if (docSnap.exists()) {
          setUsuario({ uid: user.uid, ...docSnap.data() });
        }
      } else {
        setUsuario(null);
      }
      setCargando(false);
    });
    return () => desuscribir();
  }, []);

  if (cargando) return <div style={{padding: '20px', textAlign: 'center'}}>Cargando GeoCheck...</div>;

  return (
    <Router>
      <Routes>
        {/* --- RUTAS PÚBLICAS Y AUTENTICACIÓN --- */}
        <Route path="/login" element={<LoginEstudiante />} />
        <Route path="/admin/login" element={<LoginAdmin />} />
        <Route path="/registro-estudiante" element={<RegistroEstudiante />} />
        <Route path="/recuperar" element={<RecuperarContraseña />} />
        <Route path="/admin/registro-personal" element={<RegistroAdmin />} />

        {/* --- FLUJO INDEPENDIENTE ESTUDIANTE (ROL 1) --- */}
        <Route path="/estudiante/*" element={
          <ProtectedRoute rolPermitido={1} userRol={usuario?.rol}>
            <Routes>
              <Route path="inicio" element={<Inicio usuario={usuario} onLogout={() => signOut(auth)} />} />
              <Route path="perfil" element={<PerfilEstudiante uid={usuario?.uid} onLogout={() => signOut(auth)} />} />
              <Route path="horario" element={<HorarioSemanal />} />
              <Route path="dashboard" element={<EstudianteDashboard />} />
              <Route path="*" element={<Navigate to="inicio" />} />
            </Routes>
          </ProtectedRoute>
        } />

        {/* --- FLUJO INDEPENDIENTE ADMINISTRATIVO (ROL 2) --- */}
        <Route path="/admin/*" element={
          <ProtectedRoute rolPermitido={2} userRol={usuario?.rol}>
            <Routes>
              <Route path="home" element={<HomeAdmin />} />
              <Route path="beacons" element={<AdminBeacons />} />
              <Route path="reportes" element={<AdminReports />} />
              <Route path="perfil" element={<PerfilAdmin />} />
              <Route path="auditoria" element={<LogAuditoria />} />
              <Route path="salud" element={<MonitorSalud />} />
              <Route path="buzon" element={<BuzonAdmin/>} />
              <Route path="*" element={<Navigate to="home" />} />
            </Routes>
          </ProtectedRoute>
        } />

        {/* --- FLUJO INDEPENDIENTE DOCENTE (ROL 3) --- */}
        <Route path="/docente/*" element={
          <ProtectedRoute rolPermitido={3} userRol={usuario?.rol}>
            <Routes>
              <Route path="home" element={<HomeDocente />} />
              <Route path="asistencia" element={<AsistenciaVivo  />} />
              <Route path="buzon" element={<Buzon />} />
              <Route path="perfil" element={<PerfilDocente />} />
              <Route path="horario-laboral" element={<HorarioLaboral />} />
              <Route path="*" element={<Navigate to="home" />} />
            </Routes>
          </ProtectedRoute>
        } />

        {/* --- REDIRECCIÓN INICIAL POR ROL --- */}
        <Route path="/" element={
          usuario ? (
            usuario.rol === 1 ? <Navigate to="/estudiante/inicio" /> :
            usuario.rol === 2 ? <Navigate to="/admin/home" /> :
            usuario.rol === 3 ? <Navigate to="/docente/home" /> :
            <Navigate to="/login" />
          ) : <Navigate to="/login" />
        } />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;