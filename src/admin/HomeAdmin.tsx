import React, { useState, useEffect } from 'react'; // Agregado useEffect
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../services/firebaseConfig'; // Agregado db
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore'; // Agregado para Firestore
import { 
  FaUserCircle,
  FaBuilding, 
  FaChartBar,   
  FaHistory,
  FaExclamationTriangle 
} from 'react-icons/fa';
import logo from '../assets/logo.png'; 

const HomeAdmin: React.FC = () => {
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  
  // Estado para el usuario que se loguea
  const [user, setUser] = useState({ nombre: "Cargando..." });

  // Lógica para extraer Nombre y Apellido Paterno de quien se loguea
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const docRef = doc(db, 'usuarios', currentUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            // Solo actualizamos si el rol es administrativo (2 o 3 según tu login)
            if (data.rol === 2 || data.rol === 3) {
              setUser({
                nombre: `${data.nombre || ''} ${data.apellidoPaterno || ''}`.trim()
              });
            } else {
              // Si entra un estudiante, lo redirigimos fuera del panel admin
              navigate('/login'); 
            }
          }
        } catch (error) {
          console.error("Error obteniendo datos del admin:", error);
        }
      } else {
        navigate('/admin/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.clear();
      sessionStorage.clear();
      navigate('/admin/login', { replace: true }); 
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  const modulos = [
    { id: 2, nombre: 'Sedes y Aulas', icon: <FaBuilding />, path: '/admin/AdminBeacons', desc: 'Infraestructura y Beacons', color: '#B026FF' },
    { id: 3, nombre: 'Centro de Reportes', icon: <FaChartBar />, path: '/admin/reportes', desc: 'Estadísticas de red', color: '#00D2FF' },
    { id: 6, nombre: 'Log de Auditoría', icon: <FaHistory />, path: '/admin/LogAuditoria', desc: 'Historial de cambios', color: '#8892B0' },
  ];

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div onClick={() => navigate('/admin/home')} style={{...styles.logoGroup, cursor: 'pointer'}}>
          <h2 style={styles.navTitle}>Geo<span style={{color: '#B026FF'}}>Check</span></h2>
        </div>

        <div style={styles.topRightActions}>
          <button onClick={() => navigate('/admin/perfil')} style={styles.profileIconBtn} title="Mi Perfil">
            <FaUserCircle size={35} color="#f6f6f6" />
          </button>
          <button onClick={() => setShowLogoutConfirm(true)} style={styles.logoutBtn}>Salir</button>
        </div>
      </nav>

      {/* MODAL DE CONFIRMACIÓN */}
      {showLogoutConfirm && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <FaExclamationTriangle size={40} color="#ffcc00" />
            <h3 style={{color: '#003366', marginTop: '15px'}}>¿Cerrar Sesión?</h3>
            <p style={{color: '#666'}}>Se limpiarán los tokens de acceso temporales.</p>
            <div style={styles.modalButtons}>
              <button onClick={() => setShowLogoutConfirm(false)} style={styles.cancelBtn}>Volver</button>
              <button onClick={handleLogout} style={styles.confirmBtn}>Confirmar Salida</button>
            </div>
          </div>
        </div>
      )}

      <main style={styles.content}>
        <div style={styles.headerSection}>
          <img src={logo} alt="GeoCheck" style={styles.logoImage} />
          <h1 style={styles.welcomeTitle}>Panel Administrativo</h1>
          
          {/* Subtítulo dinámico solicitado */}
          <h2 style={styles.welcomeSubtitle}>
            {user.nombre}, bienvenido/a al Panel de Administración Central de Infraestructura Digital GeoCheck
          </h2>
        </div>

        <div style={styles.grid}>
          {modulos.map((m) => (
            <div key={m.id} style={styles.card} onClick={() => navigate(m.path)}>
              <div className="icon-box" style={styles.iconBox}>{m.icon}</div>
              <div style={styles.cardInfo}>
                <h3 style={styles.cardName}>{m.nombre}</h3>
                <p style={styles.cardDesc}>{m.desc}</p>
              </div>
              <div style={{...styles.neonLine, backgroundColor: m.color, boxShadow: `0 0 15px ${m.color}`}}></div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

// --- ESTILOS ---
const styles: any = {
  logoImage: { width: '200px', marginBottom: '10px', display: 'block', margin: '0 auto' },
  container: { backgroundColor: '#FFFFFF', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  navbar: { backgroundColor: '#003366', padding: '15px 50px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', position: 'sticky', top: 0, zIndex: 1000 },
  logoGroup: { display: 'flex', alignItems: 'center' },
  navTitle: { margin: 0, fontSize: '20px', fontWeight: 'bold', marginLeft: '10px', color: '#fff' },
  topRightActions: { display: 'flex', alignItems: 'center', gap: '20px' },
  profileIconBtn: { background: 'transparent', border: 'none', cursor: 'pointer', outline: 'none', display: 'flex', alignItems: 'center' },
  logoutBtn: { backgroundColor: 'transparent', color: '#fff', border: '1px solid #fff', padding: '8px 18px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', transition: '0.3s' },
  content: { padding: '60px 20px', maxWidth: '1200px', margin: '0 auto' },
  headerSection: { textAlign: 'center', marginBottom: '60px' },
  welcomeTitle: { color: '#003366', fontSize: '48px', fontWeight: '900', letterSpacing: '2px', margin: 0 },
  welcomeSubtitle: { color: '#666', fontSize: '18px', marginTop: '10px', maxWidth: '800px', margin: '10px auto 0' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px' },
  card: { backgroundColor: '#080220d0', borderRadius: '24px', padding: '35px', display: 'flex', alignItems: 'center', gap: '20px', cursor: 'pointer', position: 'relative', overflow: 'hidden', boxShadow: '0 10px 20px rgba(0,0,0,0.4)' },
  iconBox: { minWidth: '60px', height: '60px', borderRadius: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', color: '#fff', backgroundColor: 'rgba(255,255,255,0.05)' },
  cardInfo: { textAlign: 'left' },
  cardName: { margin: '0 0 5px 0', fontSize: '20px', fontWeight: '700', color: '#fff' },
  cardDesc: { margin: 0, color: '#aaa', fontSize: '14px' },
  neonLine: { position: 'absolute', bottom: 0, left: 0, width: '100%', height: '5px' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 },
  modalContent: { backgroundColor: 'white', padding: '40px', borderRadius: '25px', textAlign: 'center', maxWidth: '400px', width: '90%' },
  modalButtons: { display: 'flex', gap: '15px', marginTop: '25px' },
  cancelBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #ddd', cursor: 'pointer', fontWeight: 'bold' },
  confirmBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#dc3545', color: 'white', cursor: 'pointer', fontWeight: 'bold' }
};

export default HomeAdmin;