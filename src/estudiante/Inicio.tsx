import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaUserCircle, FaSignOutAlt, FaBook, 
  FaMapMarkerAlt, FaClock, FaExclamationTriangle, 
  FaEnvelopeOpenText, FaHistory, FaWifi 
} from 'react-icons/fa';
// Importamos directamente desde nuestra config para asegurar que la persistencia esté activa
import { db } from '../services/firebaseConfig';
import { 
  doc, getDoc, onSnapshot, 
  collection, query, where, limit, 
  type Unsubscribe 
} from 'firebase/firestore';

const NotificacionCard: React.FC<{ data: any; navigate: any }> = ({ data, navigate }) => {
  return (
    <div style={styles.messagePanel}>
      <div style={styles.panelHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <FaEnvelopeOpenText color="#B026FF" size={22} />
          <h3 style={styles.panelTitle}>Buzón de Soporte</h3>
        </div>
        <button style={styles.viewMoreBtn} onClick={() => navigate('/estudiante/notificaciones')}>
          Historial <FaHistory size={12} style={{ marginLeft: '5px' }} />
        </button>
      </div>

      <div style={styles.messageScroll}>
        <div style={styles.messageCard}>
          <div style={styles.alertIconBox}>
            <FaExclamationTriangle color="#FFCC00" />
          </div>
          <div style={styles.messageTextContent}>
            <div style={styles.msgTopRow}>
              <span style={styles.msgSala}>TIPO: {data.tipo?.replace('_', ' ')}</span>
              <span style={styles.msgDocente}>{data.emisor}</span>
            </div>
            <p style={styles.msgSnippet}>{data.mensaje}</p>
          </div>
          <div style={styles.statusDot}></div>
        </div>
      </div>
      <div style={{ ...styles.neonLine, backgroundColor: '#B026FF', boxShadow: `0 0 15px #B026FF` }}></div>
    </div>
  );
};

interface InicioProps {
  usuario: any;
  onLogout: () => Promise<void>;
}

const Inicio: React.FC<InicioProps> = ({ usuario, onLogout }) => {
  const navigate = useNavigate();
  const [datosEstudiante, setDatosEstudiante] = useState<any>(null);
  const [ahora] = useState(new Date());
  const [isOnline, setIsOnline] = useState(window.navigator.onLine);
  const [estadosSalas, setEstadosSalas] = useState<{ [key: string]: string }>({});
  const [notificacion, setNotificacion] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const diaHoy = dias[ahora.getDay()];

  // Monitor de red para avisar al usuario [cite: 2026-01-08]
  useEffect(() => {
    const handleStatus = () => setIsOnline(window.navigator.onLine);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    return () => {
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
    };
  }, []);

  // Cargar datos con protección contra error "offline"
  useEffect(() => {
    const cargarDatos = async () => {
      if (usuario?.uid) {
        try {
          const docRef = doc(db, "usuarios", usuario.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setDatosEstudiante({ ...docSnap.data(), uid: usuario.uid });
          }
        } catch (error) {
          console.error("Error al cargar perfil (modo offline):", error);
        }
      }
    };
    cargarDatos();
  }, [usuario]);

  // Listener de Notificaciones filtrado por Sede (Plaza Vespucio o Boulevard) [cite: 2026-01-19]
  useEffect(() => {
    if (!datosEstudiante?.sedeId) return;

    const q = query(
      collection(db, "notificaciones"),
      where("sedeId", "==", datosEstudiante.sedeId),
      limit(1)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setNotificacion(docs[0]);
      } else {
        setNotificacion(null);
      }
    }, (error) => console.warn("Esperando conexión para notificaciones...", error));

    return () => unsubscribe();
  }, [datosEstudiante?.sedeId]);

  // Listener de estados de salas (vigilancia en vivo)
  useEffect(() => {
    const clasesHoy = datosEstudiante?.horario?.filter((h: any) => h.dia === diaHoy) || [];
    if (clasesHoy.length > 0) {
      const unsubscribers: Unsubscribe[] = clasesHoy.map((clase: any) => {
        return onSnapshot(doc(db, "salas", clase.sala), (docSnap) => {
          if (docSnap.exists()) {
            setEstadosSalas(prev => ({ ...prev, [clase.sala]: docSnap.data().estado }));
          }
        });
      });
      return () => unsubscribers.forEach((unsub) => unsub());
    }
  }, [datosEstudiante, diaHoy]);

  const esBloqueActual = (bloque: string) => {
    try {
      const [inicio, fin] = bloque.split(' - ');
      const [hI, mI] = inicio.split(':').map(Number);
      const [hF, mF] = fin.split(':').map(Number);
      const ahoraTotal = ahora.getHours() * 60 + ahora.getMinutes();
      return ahoraTotal >= (hI * 60 + mI) && ahoraTotal <= (hF * 60 + mF);
    } catch { return false; }
  };

  const clasesHoyFiltradas = (datosEstudiante?.horario || [])
    .filter((h: any) => h.dia === diaHoy)
    .sort((a: any, b: any) => {
      const aV = esBloqueActual(a.bloque) ? 1 : 0;
      const bV = esBloqueActual(b.bloque) ? 1 : 0;
      return bV - aV;
    });

  return (
    <div style={styles.container}>
      {/* Banner de Red Inestable [cite: 2026-01-08] */}
      {!isOnline && (
        <div style={styles.offlineWarning}>
          <FaWifi /> Modo sin conexión: Los datos se actualizarán al recuperar señal.
        </div>
      )}

      <nav style={styles.navbar}>
        <div style={styles.logo}>GeoCheck</div>
        <button onClick={() => navigate('/estudiante/perfil')} style={styles.iconBtn}>
          <FaUserCircle size={35} color="#003366" />
        </button>
      </nav>

      <main style={styles.main}>
        <div style={styles.welcomeSection}>
          <h1 style={styles.greeting}>¡Hola {datosEstudiante?.nombre || "..."}!</h1>
          <p style={styles.subtext}>{diaHoy}, {ahora.toLocaleDateString()}</p>
        </div>

        {notificacion && <NotificacionCard data={notificacion} navigate={navigate} />}

        <section style={styles.section}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>Clases de hoy</h2>
            <button onClick={() => navigate('/estudiante/horario')} style={styles.linkVerTodo}>Ver horario</button>
          </div>

          <div ref={scrollRef} style={styles.horizontalScroll}>
            {clasesHoyFiltradas.length > 0 ? (
              clasesHoyFiltradas.map((clase: any, index: number) => {
                const vigente = esBloqueActual(clase.bloque);
                const enMantencion = estadosSalas[clase.sala] === 'mantenimiento';
                const colorCard = enMantencion ? '#6b7280' : (vigente ? '#10b981' : '#003366');

                return (
                  <div 
                    key={index} 
                    onClick={() => {
                        if (enMantencion) return alert("Esta sala se encuentra en mantenimiento.");
                        navigate('/estudiante/dashboard', { 
                            state: { claseSeleccionada: clase, usuario: datosEstudiante } 
                        });
                    }}
                    style={{ 
                        ...styles.classCard, 
                        borderLeft: `6px solid ${colorCard}`,
                        opacity: enMantencion ? 0.6 : 1
                    }}
                  >
                    <div style={styles.cardHeader}>
                      <FaClock size={14} color={colorCard} />
                      <span style={{ ...styles.bloqueTexto, color: colorCard }}>
                        {clase.bloque} {vigente && "(Ahora)"}
                      </span>
                    </div>
                    <h3 style={styles.className}>{clase.asignatura}</h3>
                    <div style={styles.classFooter}>
                      <FaMapMarkerAlt size={14} color="#003366" />
                      <span style={styles.salaTexto}>{clase.sala}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={styles.noClassesCard}>No tienes clases registradas para hoy.</div>
            )}
          </div>
        </section>

        <div style={styles.infoCard}>
          <FaBook color="#003366" size={20} />
          <span style={styles.infoText}>{datosEstudiante?.carrera || 'Cargando carrera...'}</span>
        </div>

        <button style={styles.quickLogout} onClick={async () => { await onLogout(); navigate('/login'); }}>
          <FaSignOutAlt /> Cerrar Sesión
        </button>
      </main>
    </div>
  );
};

const styles: any = {
  container: { minHeight: '100vh', backgroundColor: '#f4f7f9', fontFamily: "'Segoe UI', sans-serif" },
  offlineWarning: { backgroundColor: '#ef4444', color: '#fff', padding: '10px', textAlign: 'center', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' },
  navbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 25px', backgroundColor: '#fff', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' },
  logo: { fontSize: '22px', fontWeight: 'bold', color: '#003366' },
  iconBtn: { background: 'none', border: 'none', cursor: 'pointer' },
  main: { padding: '20px', maxWidth: '600px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  welcomeSection: { width: '100%', marginBottom: '20px', textAlign: 'center' },
  greeting: { fontSize: '28px', color: '#003366', margin: 0, fontWeight: 'bold' },
  subtext: { color: '#666', fontSize: '14px', marginTop: '5px' },
  messagePanel: { width: '100%', backgroundColor: '#080220d0', borderRadius: '24px', padding: '25px', marginBottom: '30px', border: '1px solid rgba(176, 38, 255, 0.3)', position: 'relative', overflow: 'hidden' },
  panelHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '15px' },
  panelTitle: { color: '#fff', fontSize: '18px', fontWeight: '700', margin: 0 },
  viewMoreBtn: { background: 'rgba(176, 38, 255, 0.1)', border: '1px solid #B026FF', color: '#B026FF', padding: '6px 15px', borderRadius: '10px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' },
  messageScroll: { display: 'flex', flexDirection: 'column', gap: '12px' },
  messageCard: { display: 'flex', alignItems: 'center', gap: '15px', padding: '15px', backgroundColor: 'rgba(255, 255, 255, 0.03)', borderRadius: '16px' },
  alertIconBox: { width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(255, 204, 0, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  messageTextContent: { flex: 1, textAlign: 'left' },
  msgTopRow: { display: 'flex', gap: '15px', marginBottom: '4px' },
  msgSala: { color: '#00D2FF', fontSize: '12px', fontWeight: '800' },
  msgDocente: { color: '#aaa', fontSize: '12px' },
  msgSnippet: { margin: 0, color: '#eee', fontSize: '14px' },
  statusDot: { width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#B026FF', boxShadow: '0 0 10px #B026FF' },
  neonLine: { position: 'absolute', bottom: 0, left: 0, width: '100%', height: '5px' },
  section: { width: '100%', marginBottom: '35px' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' },
  sectionTitle: { fontSize: '18px', color: '#1e293b', margin: 0, fontWeight: '700' },
  linkVerTodo: { background: 'none', border: 'none', color: '#888', fontSize: '13px', cursor: 'pointer' },
  horizontalScroll: { display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '20px', width: '100%', scrollbarWidth: 'none' },
  classCard: { minWidth: '240px', backgroundColor: '#fff', padding: '20px', borderRadius: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', cursor: 'pointer', transition: 'transform 0.2s' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' },
  bloqueTexto: { fontSize: '13px', fontWeight: 'bold' },
  className: { fontSize: '16px', color: '#003366', margin: '0 0 5px 0', fontWeight: 'bold', textAlign: 'left' },
  classFooter: { display: 'flex', alignItems: 'center', gap: '8px' },
  salaTexto: { fontSize: '13px', color: '#64748b' },
  infoCard: { width: '100%', display: 'flex', alignItems: 'center', gap: '15px', padding: '18px 30px', backgroundColor: '#fff', borderRadius: '50px', marginBottom: '30px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)', boxSizing: 'border-box' },
  infoText: { fontSize: '14px', color: '#1e293b', fontWeight: '600' },
  quickLogout: { display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 28px', border: '1.5px solid #ef4444', color: '#ef4444', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', background: 'none' },
  noClassesCard: { width: '100%', padding: '30px', backgroundColor: '#fff', borderRadius: '20px', textAlign: 'center', border: '1px dashed #cbd5e1', color: '#94a3b8' }
};

export default Inicio;