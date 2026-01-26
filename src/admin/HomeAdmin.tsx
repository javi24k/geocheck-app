import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../services/firebaseConfig';
import { onAuthStateChanged, signOut } from 'firebase/auth';
// Eliminamos 'orderBy' de la línea de abajo para corregir el error de TypeScript
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { 
  FaUserCircle, 
  FaBuilding, 
  FaChartBar, 
  FaHistory, 
  FaExclamationTriangle, 
  FaEnvelopeOpenText 
} from 'react-icons/fa';
import logo from '../assets/logo.png'; 

const HomeAdmin: React.FC = () => {
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [user, setUser] = useState({ nombre: "Cargando..." });
  const [mensajesMixtos, setMensajesMixtos] = useState<any[]>([]);

  const firestore = useMemo(() => db, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const docRef = doc(firestore, 'usuarios', currentUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUser({ 
              nombre: `${data.nombre || ''} ${data.apellidoPaterno || ''}`.trim() 
            });

            // ESCUCHA UNIFICADA (Fallas + Consultas)
            const qReportes = query(
              collection(firestore, "reportes_tecnicos"), 
              where("estado", "==", "pendiente")
            );

            const qConsultas = query(
              collection(firestore, "notificaciones_buzon"), 
              where("receptor", "==", "Administrador"),
              where("estado", "==", "pendiente")
            );

            let listaReportes: any[] = [];
            let listaConsultas: any[] = [];

            const actualizarEstadoUnificado = () => {
              const combinado = [...listaReportes, ...listaConsultas];
              
              // ORDEN DE LLEGADA MANUAL (Por eso no usamos orderBy de Firestore aquí)
              combinado.sort((a, b) => (b.fecha?.seconds || 0) - (a.fecha?.seconds || 0));
              
              // LÍMITE ESTRICTO DE 3
              setMensajesMixtos(combinado.slice(0, 3));
            };

            const unsubReportes = onSnapshot(qReportes, (snapshot) => {
              listaReportes = snapshot.docs.map(d => ({ 
                id: d.id, ...d.data(), esReporteTecnico: true 
              }));
              actualizarEstadoUnificado();
            });

            const unsubConsultas = onSnapshot(qConsultas, (snapshot) => {
              listaConsultas = snapshot.docs.map(d => ({ 
                id: d.id, ...d.data(), esReporteTecnico: false 
              }));
              actualizarEstadoUnificado();
            });

            return () => {
              unsubReportes();
              unsubConsultas();
            };
          }
        } catch (error) {
          console.error("Error obteniendo datos:", error);
        }
      } else {
        navigate('/admin/login');
      }
    });

    return () => unsubscribeAuth();
  }, [navigate, firestore]);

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
    { id: 2, nombre: 'Sedes y Aulas', icon: <FaBuilding />, path: '/admin/beacons', desc: 'Infraestructura y Beacons', color: '#B026FF' },
    { id: 3, nombre: 'Centro de Reportes', icon: <FaChartBar />, path: '/admin/reportes', desc: 'Estadísticas de red', color: '#00D2FF' },
    { id: 6, nombre: 'Log de Auditoría', icon: <FaHistory />, path: '/admin/auditoria', desc: 'Historial de cambios', color: '#8892B0' },
  ];

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div onClick={() => navigate('/admin/home')} style={{...styles.logoGroup, cursor: 'pointer'}}>
          <h2 style={styles.navTitle}>Geo<span style={{color: '#B026FF'}}>Check</span></h2>
        </div>
        <div style={styles.topRightActions}>
          <button onClick={() => navigate('/admin/perfil')} style={styles.profileIconBtn}>
            <FaUserCircle size={35} color="#f6f6f6" />
          </button>
          <button onClick={() => setShowLogoutConfirm(true)} style={styles.logoutBtn}>Salir</button>
        </div>
      </nav>

      {showLogoutConfirm && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <FaExclamationTriangle size={40} color="#ffcc00" />
            <h3 style={{color: '#003366', marginTop: '15px'}}>¿Cerrar Sesión?</h3>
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
          <h2 style={styles.welcomeSubtitle}>
            {user.nombre}, bienvenido/a a la Gestión de Salas
          </h2>
        </div>

        {/* PANEL DE NOTIFICACIONES CON BORDE NEÓN ENVOLVENTE */}
        <div style={styles.messagePanel}>
          <div style={styles.panelHeader}>
            <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
              <FaEnvelopeOpenText color="#B026FF" size={22} />
              <h3 style={styles.panelTitle}>Notificaciones Pendientes </h3>
            </div>
            <button style={styles.viewMoreBtn} onClick={() => navigate('/admin/buzon')}>
              Gestionar todo <FaHistory size={12} style={{marginLeft: '5px'}}/>
            </button>
          </div>

          <div style={styles.messageScroll}>
            {mensajesMixtos.length > 0 ? (
              mensajesMixtos.map((msg) => {
                const esFalla = msg.esReporteTecnico || msg.tipo === "FALLA_TECNICA";
                const colorAlerta = esFalla ? '#FF4444' : '#00D2FF';
                const bgIcono = esFalla ? 'rgba(255, 68, 68, 0.2)' : 'rgba(0, 210, 255, 0.1)';

                return (
                  <div key={msg.id} style={{...styles.messageCard, borderLeft: `4px solid ${colorAlerta}`}} onClick={() => navigate('/admin/buzon')}>
                    <div style={{ ...styles.alertIconBox, backgroundColor: bgIcono }}>
                      {esFalla ? 
                        <FaExclamationTriangle color="#FF4444" size={18} /> : 
                        <FaEnvelopeOpenText color="#B026FF" size={18} />
                      }
                    </div>
                    
                    <div style={styles.messageTextContent}>
                      <div style={styles.msgTopRow}>
                        <span style={{ ...styles.msgSala, color: colorAlerta }}>
                          {esFalla ? `¡SALA ${msg.sala || 'N/A'}!` : `CONSULTA`}
                        </span>
                        <span style={styles.msgDocente}>{msg.docente || msg.emisor}</span>
                      </div>
                      <p style={styles.msgSnippet}>{msg.mensaje}</p>
                    </div>

                    <div style={{
                      ...styles.statusDot, 
                      backgroundColor: colorAlerta,
                      boxShadow: `0 0 10px ${colorAlerta}`
                    }}></div>
                  </div>
                );
              })
            ) : (
              <p style={styles.emptyText}>Sin reportes pendientes.</p>
            )}
          </div>
        </div>

        <div style={styles.grid}>
          {modulos.map((m) => (
            <div key={m.id} style={styles.card} onClick={() => navigate(m.path)}>
              <div style={styles.iconBox}>{m.icon}</div>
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

const styles: any = {
  logoImage: { width: '180px', marginBottom: '10px', display: 'block', margin: '0 auto' },
  container: { backgroundColor: '#FFFFFF', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  navbar: { backgroundColor: '#003366', padding: '15px 50px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 1000 },
  logoGroup: { display: 'flex', alignItems: 'center' },
  navTitle: { margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#fff' },
  topRightActions: { display: 'flex', alignItems: 'center', gap: '20px' },
  profileIconBtn: { background: 'transparent', border: 'none', cursor: 'pointer' },
  logoutBtn: { backgroundColor: 'transparent', color: '#fff', border: '1px solid #fff', padding: '8px 18px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  content: { padding: '30px 20px', maxWidth: '1200px', margin: '0 auto' },
  headerSection: { textAlign: 'center', marginBottom: '30px' },
  welcomeTitle: { color: '#003366', fontSize: '36px', fontWeight: '900', margin: 0 },
  welcomeSubtitle: { color: '#666', fontSize: '16px', marginTop: '5px' },

  // BORDE NEÓN ENVOLVENTE
  messagePanel: { 
    backgroundColor: '#080220d0', 
    borderRadius: '24px', 
    padding: '25px', 
    marginBottom: '40px', 
    border: '2px solid #B026FF', 
    boxShadow: '0 0 15px rgba(176, 38, 255, 0.3)',
    textAlign: 'left'
  },
  panelHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '15px' },
  panelTitle: { color: '#fff', fontSize: '18px', fontWeight: '700', margin: 0 },
  viewMoreBtn: { background: 'rgba(176, 38, 255, 0.1)', border: '1px solid #B026FF', color: '#B026FF', padding: '6px 15px', borderRadius: '10px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' },
  messageScroll: { display: 'flex', flexDirection: 'column', gap: '12px' },
  
  messageCard: { 
    display: 'flex', 
    alignItems: 'flex-start', 
    gap: '15px', 
    padding: '15px', 
    backgroundColor: 'rgba(255, 255, 255, 0.05)', 
    borderRadius: '16px', 
    cursor: 'pointer'
  },
  alertIconBox: { minWidth: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  messageTextContent: { flex: 1, overflow: 'hidden' },
  msgTopRow: { display: 'flex', gap: '15px', marginBottom: '4px' },
  msgSala: { fontSize: '12px', fontWeight: '900' },
  msgDocente: { color: '#aaa', fontSize: '12px' },
  
  // TEXTO FLUIDO
  msgSnippet: { 
    margin: 0, 
    color: '#eee', 
    fontSize: '14px', 
    whiteSpace: 'normal', 
    wordBreak: 'break-word',
    lineHeight: '1.4' 
  },
  statusDot: { width: '10px', height: '10px', borderRadius: '50%', marginTop: '5px' },
  emptyText: { color: '#8892B0', fontStyle: 'italic', textAlign: 'center' },
  
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '25px' },
  card: { backgroundColor: '#080220d0', borderRadius: '24px', padding: '30px', display: 'flex', alignItems: 'center', gap: '20px', cursor: 'pointer', position: 'relative', overflow: 'hidden' },
  iconBox: { minWidth: '50px', height: '50px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', color: '#fff', backgroundColor: 'rgba(255,255,255,0.05)' },
  cardInfo: { textAlign: 'left' },
  cardName: { margin: '0 0 5px 0', fontSize: '18px', fontWeight: '700', color: '#fff' },
  cardDesc: { margin: 0, color: '#aaa', fontSize: '13px' },
  neonLine: { position: 'absolute', bottom: 0, left: 0, width: '100%', height: '5px' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 },
  modalContent: { backgroundColor: 'white', padding: '40px', borderRadius: '25px', textAlign: 'center', maxWidth: '400px', width: '90%' },
  modalButtons: { display: 'flex', gap: '15px', marginTop: '25px' },
  cancelBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #ddd', cursor: 'pointer' },
  confirmBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#dc3545', color: 'white', cursor: 'pointer' }
};

export default HomeAdmin;