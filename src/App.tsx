import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { auth, db } from '../src/services/firebaseConfig'; 
import { onAuthStateChanged, signOut } from 'firebase/auth'; 
import { doc, getDoc } from 'firebase/firestore';

// IMPORTACIONES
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

// NUEVAS IMPORTACIONES ESTUDIANTE
import HorarioSemanal from './estudiante/HorarioSemanal';
import PerfilEstudiante from './estudiante/PerfilEstudiante';
import EstudianteDashboard from './estudiante/EstudianteDashboard';
import AdminReports from './admin/AdminReports'; // Tu nuevo centro de reportes

function App() {
  const [usuario, setUsuario] = useState<any>(null);
  // const [rol, setRol] = useState<number | null>(null); // Comenta esto para quitar el error 6133
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const desuscribir = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const docSnap = await getDoc(doc(db, "usuarios", user.uid));
        if (docSnap.exists()) {
          // setRol(Number(docSnap.data().rol)); // Comenta esto también
          setUsuario(user);
        }
      }
      setCargando(false);
    });
    return () => desuscribir();
  }, []);

  if (cargando) return <div style={{padding: '20px', textAlign: 'center'}}>Cargando GeoCheck...</div>;

  return (
    <Router>
      <Routes>
        {/* --- RUTAS ACCESIBLES DIRECTAMENTE PARA PRUEBAS --- */}
        
        {/* FLUJO ESTUDIANTE */}
        <Route path="/login" element={<LoginEstudiante />} />
        <Route path="/registro-estudiante" element={<RegistroEstudiante />} />
        <Route path="/inicio" element={<Inicio usuario={usuario} onLogout={() => signOut(auth)} />} />
        <Route path="/perfil" element={<PerfilEstudiante uid={usuario?.uid} onLogout={() => signOut(auth)} />} />
        <Route path="/horario" element={<HorarioSemanal />} />
        <Route path="/dashboard-estudiante" element={<EstudianteDashboard />} />
        <Route path="/recuperar" element={<RecuperarContraseña />} />

        {/* FLUJO ADMINISTRATIVO */}
        <Route path="/admin/login" element={<LoginAdmin />} />
        <Route path="/admin/registro-personal" element={<RegistroAdmin />} />
        <Route path="/admin/home" element={<HomeAdmin />} />
        <Route path="/admin/reportes" element={<AdminReports />} />
        <Route path="/admin/perfil" element={<PerfilAdmin />} />
        <Route path="/admin/LogAuditoria" element={<LogAuditoria />} />
        <Route path="/admin/MonitorSalud" element={<MonitorSalud />} />
        <Route path="/admin/AdminBeacons" element={<AdminBeacons />} />

        {/* FLUJO DOCENTE*/ }
        

        {/* REDIRECCIONES LÓGICAS */}
        <Route path="/" element={<Navigate to="/login" />} />
        {/* Si escribes cualquier cosa mal, te lleva al login para no romper la app */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;