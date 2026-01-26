import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../../services/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { 
  FaUserCircle, FaClock, FaInbox, FaExclamationTriangle, 
  FaBullhorn, FaEnvelopeOpenText, FaHistory, FaUser 
} from 'react-icons/fa';
import logo from '../../assets/logo.png'; 

const HomeDocente: React.FC = () => {
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [user, setUser] = useState({ nombre: "Cargando...", sala: "...", uid: "" });
  
  // Estado para notificaciones unificadas
  const [notificacionesMixtas, setNotificacionesMixtas] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const docSnap = await getDoc(doc(db, 'usuarios', currentUser.uid));
        if (docSnap.exists()) {
          const data = docSnap.data();
          const nombreCompleto = `${data.nombre || ''} ${data.apellidoPaterno || ''}`.trim();
          
          setUser({
            uid: currentUser.uid,
            nombre: nombreCompleto,
            sala: data.horario?.[0]?.sala || "PV-608"
          });
        }
      } else {
        navigate('/admin/login');
      }
    });
    return () => unsubscribeAuth();
  }, [navigate]);

  useEffect(() => {
    if (!user.uid || user.nombre === "Cargando...") return;

    const q = query(
      collection(db, "notificaciones_buzon"),
      orderBy("fecha", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      
      const filtrados = docs.filter((m: any) => 
        m.receptor === "Todos" || 
        m.receptor === user.nombre || 
        (m.emisor === user.nombre && m.estado === "resuelto")
      );

      setNotificacionesMixtas(filtrados.slice(0, 3));
      
      const unread = filtrados.filter((m: any) => m.receptor === user.nombre && m.leido === false).length;
      setUnreadCount(unread);
    });

    return () => unsubscribe();
  }, [user.uid, user.nombre]);

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/admin/login');
  };

  const modulos = [
    { id: 1, nombre: 'Horario Laboral', icon: <FaClock />, path: '/docente/horario-laboral', desc: 'Mi agenda diaria', color: '#28a745' },
    { 
      id: 2, 
      nombre: 'Buzón de Avisos', 
      icon: (
        <div style={{ position: 'relative' }}>
          <FaInbox />
          {unreadCount > 0 && <span style={styles.unreadBadge}>{unreadCount}</span>}
        </div>
      ), 
      path: '/docente/buzon', 
      desc: 'Soporte y Mensajería', 
      color: '#ffc107' 
    },
  ];

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div onClick={() => navigate('/docente/home')} style={{cursor: 'pointer'}}>
          <h2 style={styles.navTitle}>Geo<span style={{color: '#28a745'}}>Check</span></h2>
        </div>
        <div style={styles.topRightActions}>
          <button onClick={() => navigate('/docente/perfil')} style={styles.profileIconBtn}>
            <FaUserCircle size={35} color="#f6f6f6" />
          </button>
          <button onClick={() => setShowLogoutConfirm(true)} style={styles.logoutBtn}>Salir</button>
        </div>
      </nav>

      <main style={styles.content}>
        <div style={styles.headerSection}>
          <img src={logo} alt="GeoCheck" style={styles.logoImage} />
          <h1 style={styles.welcomeTitle}>Panel Docente</h1>
          <h2 style={styles.welcomeSubtitle}>
            {user.nombre}, bienvenido/a. <br/>
            Sala Actual: <span style={{color: '#28a745', fontWeight: 'bold'}}>{user.sala}</span>
          </h2>
        </div>

        {/* --- PANEL DE NOTIFICACIONES CON BORDE NEÓN TOTAL --- */}
        <div style={styles.messagePanel}>
          <div style={styles.panelHeader}>
            <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
              <FaEnvelopeOpenText color="#00D2FF" size={22} />
              <h3 style={styles.panelTitle}>Notificaciones Recientes</h3>
            </div>
            <button style={styles.viewMoreBtn} onClick={() => navigate('/docente/buzon')}>
              Ver historial <FaHistory size={12} style={{marginLeft: '5px'}}/>
            </button>
          </div>

          <div style={styles.messageScroll}>
            {notificacionesMixtas.length > 0 ? (
              notificacionesMixtas.map((msg) => {
                const esAnuncio = msg.receptor === "Todos";
                const esResuelto = msg.estado === "resuelto";
                const esFallaTecnica = msg.tipo === "FALLA_TECNICA" || msg.esFallaTecnica;
                
                const colorTema = esAnuncio ? '#FFC107' : 
                                 (esFallaTecnica ? '#FF8C00' : 
                                 (esResuelto ? '#28a745' : '#00D2FF'));

                return (
                  <div key={msg.id} style={{
                    ...styles.messageCard,
                    borderLeft: `4px solid ${colorTema}`
                  }} onClick={() => navigate('/docente/buzon')}>
                    <div style={{...styles.alertIconBox, backgroundColor: `${colorTema}22`}}>
                      {esAnuncio ? <FaBullhorn color={colorTema} /> : 
                       esFallaTecnica ? <FaExclamationTriangle color={colorTema} /> : 
                       <FaUser color={colorTema} />}
                    </div>
                    
                    <div style={styles.messageTextContent}>
                      <div style={styles.msgTopRow}>
                        <span style={{...styles.msgTipo, color: colorTema}}>
                          {esAnuncio ? "ANUNCIO GLOBAL" : 
                           (esFallaTecnica ? "SOPORTE TÉCNICO" : "MENSAJE RECIBIDO")}
                        </span>
                        <span style={styles.msgHora}>
                          {msg.fecha?.toDate().toLocaleTimeString('es-CL', {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                      <p style={styles.msgSnippet}>
                        {esAnuncio ? msg.mensaje : 
                         (esResuelto ? msg.respuestaAdmin : msg.mensaje)}
                      </p>
                    </div>

                    <div style={{
                      ...styles.statusDot, 
                      backgroundColor: colorTema,
                      boxShadow: `0 0 10px ${colorTema}`
                    }}></div>
                  </div>
                );
              })
            ) : (
              <p style={styles.emptyText}>Sin actividad reciente.</p>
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

      {showLogoutConfirm && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <FaExclamationTriangle size={40} color="#ffcc00" />
            <h3 style={{color: '#003366'}}>¿Cerrar Sesión?</h3>
            <div style={styles.modalButtons}>
              <button onClick={() => setShowLogoutConfirm(false)} style={styles.cancelBtn}>Volver</button>
              <button onClick={handleLogout} style={styles.confirmBtn}>Salir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles: any = {
  container: { backgroundColor: '#FFFFFF', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  navbar: { backgroundColor: '#003366', padding: '15px 50px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  navTitle: { margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#fff' },
  topRightActions: { display: 'flex', alignItems: 'center', gap: '20px' },
  profileIconBtn: { background: 'none', border: 'none', cursor: 'pointer' },
  logoutBtn: { background: 'none', border: '1px solid #fff', color: '#fff', padding: '8px 18px', borderRadius: '8px', cursor: 'pointer' },
  content: { padding: '40px 20px', maxWidth: '900px', margin: '0 auto', textAlign: 'center' },
  logoImage: { width: '180px', marginBottom: '10px' },
  welcomeTitle: { color: '#003366', fontSize: '36px', fontWeight: '900', marginBottom: '10px' },
  welcomeSubtitle: { color: '#666', fontSize: '18px', marginBottom: '30px' },

  // --- PANEL NEÓN MEJORADO ---
  messagePanel: { 
    width: '100%', 
    backgroundColor: '#080220d0', 
    borderRadius: '24px', 
    padding: '25px', 
    marginBottom: '40px', 
    border: '2px solid #00D2FF', 
    boxShadow: '0 0 15px rgba(0, 210, 255, 0.3)',
    position: 'relative', 
    overflow: 'hidden', 
    textAlign: 'left' 
  },
  panelHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '10px' },
  panelTitle: { color: '#fff', fontSize: '16px', fontWeight: '700', margin: 0 },
  viewMoreBtn: { background: 'rgba(0, 210, 255, 0.1)', border: '1px solid #00D2FF', color: '#00D2FF', padding: '5px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' },
  messageScroll: { display: 'flex', flexDirection: 'column', gap: '12px' },
  messageCard: { 
    display: 'flex', 
    alignItems: 'flex-start', 
    gap: '15px', 
    padding: '15px', 
    backgroundColor: 'rgba(255, 255, 255, 0.05)', 
    borderRadius: '16px', 
    cursor: 'pointer',
    transition: '0.2s ease'
  },
  alertIconBox: { minWidth: '35px', height: '35px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  messageTextContent: { flex: 1, overflow: 'hidden' },
  msgTopRow: { display: 'flex', gap: '15px', marginBottom: '4px' },
  msgTipo: { fontSize: '10px', fontWeight: '900', letterSpacing: '0.5px' },
  msgHora: { color: '#666', fontSize: '10px' },
  msgSnippet: { 
    margin: 0, 
    color: '#eee', 
    fontSize: '13px', 
    whiteSpace: 'normal', 
    wordBreak: 'break-word',
    lineHeight: '1.4' 
  },
  statusDot: { width: '8px', height: '8px', borderRadius: '50%', marginTop: '5px' },
  emptyText: { color: '#aaa', fontSize: '14px', textAlign: 'center', padding: '20px' },

  unreadBadge: { position: 'absolute', top: '-5px', right: '-5px', backgroundColor: '#ef4444', color: 'white', borderRadius: '50%', padding: '2px 6px', fontSize: '10px', fontWeight: 'bold', border: '2px solid #080220' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '25px' },
  card: { backgroundColor: '#080220d0', borderRadius: '24px', padding: '30px', display: 'flex', alignItems: 'center', gap: '20px', cursor: 'pointer', position: 'relative', overflow: 'hidden' },
  iconBox: { minWidth: '50px', height: '50px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', color: '#fff', backgroundColor: 'rgba(255,255,255,0.05)' },
  cardInfo: { textAlign: 'left' },
  cardName: { margin: '0 0 5px 0', fontSize: '18px', fontWeight: '700', color: '#fff' },
  cardDesc: { margin: 0, color: '#aaa', fontSize: '13px' },
  neonLine: { position: 'absolute', bottom: 0, left: 0, width: '100%', height: '5px' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modalContent: { backgroundColor: 'white', padding: '30px', borderRadius: '20px', textAlign: 'center' },
  modalButtons: { display: 'flex', gap: '10px', marginTop: '20px' },
  cancelBtn: { padding: '8px 15px', borderRadius: '8px', border: '1px solid #ddd', cursor: 'pointer' },
  confirmBtn: { padding: '8px 15px', borderRadius: '8px', border: 'none', backgroundColor: '#dc3545', color: 'white', cursor: 'pointer' }
};

export default HomeDocente;