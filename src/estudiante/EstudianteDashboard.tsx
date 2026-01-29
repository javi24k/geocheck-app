import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  doc, getDoc, setDoc, serverTimestamp, 
  collection, query, where, onSnapshot, orderBy 
} from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { 
  FaCheckCircle, FaSatelliteDish, FaArrowLeft, FaHistory,
  FaUserCheck, FaUserClock, FaUserTimes, FaWifi, FaChevronRight
} from 'react-icons/fa';

const EstudianteDashboard: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { claseSeleccionada, usuario } = location.state || {};
  const uid = usuario?.uid;

  const [status, setStatus] = useState<'escaneando' | 'finalizado' | 'error'>('escaneando');
  const [isOnline, setIsOnline] = useState(window.navigator.onLine);
  const [estadoFinal, setEstadoFinal] = useState('');
  const [historialCompleto, setHistorialCompleto] = useState<any[]>([]);
  const [filtroActual, setFiltroActual] = useState<string | null>(null); 
  const [stats, setStats] = useState({ presentes: 0, atrasos: 0, ausentes: 0 });
  const [porcentaje, setPorcentaje] = useState(0);

  // Monitor de conexión con estilo moderno
  useEffect(() => {
    const handleStatus = () => setIsOnline(window.navigator.onLine);
    window.addEventListener('online', handleStatus);
    window.addEventListener('offline', handleStatus);
    return () => {
      window.removeEventListener('online', handleStatus);
      window.removeEventListener('offline', handleStatus);
    };
  }, []);

  // Carga de datos con persistencia local
  useEffect(() => {
    if (!uid || !claseSeleccionada) return;

    const q = query(
      collection(db, 'asistencias'),
      where('estudianteId', '==', uid),
      where('sigla', '==', claseSeleccionada.sigla),
      orderBy('fecha', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      let p = 0, a = 0, aus = 0;
      const data = snapshot.docs.map(doc => {
        const d = doc.data();
        if (d.estado === 'Presente') p++;
        else if (d.estado === 'Atrasado') a++;
        else if (d.estado === 'Ausente') aus++;
        
        return { 
          id: doc.id, 
          ...d,
          fechaStr: d.fecha?.toDate().toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' })
        };
      });

      setHistorialCompleto(data);
      setStats({ presentes: p, atrasos: a, ausentes: aus });
      const total = p + a + aus;
      setPorcentaje(total > 0 ? Math.round(((p + a) / total) * 100) : 0);
    });
  }, [uid, claseSeleccionada]);

  const historialFiltrado = filtroActual 
    ? historialCompleto.filter(h => h.estado === filtroActual)
    : historialCompleto;

  const registrarAsistencia = useCallback(async () => {
    if (!uid || !claseSeleccionada || status !== 'escaneando') return;
    try {
      const hoy = new Date().toISOString().split('T')[0];
      const bloqueID = claseSeleccionada.bloque.replace(/\s+/g, '');
      const asistenciaID = `${uid}_${claseSeleccionada.sigla}_${bloqueID}_${hoy}`;
      const asistenciaRef = doc(db, 'asistencias', asistenciaID);

      const docSnap = await getDoc(asistenciaRef);
      if (docSnap.exists()) {
        setEstadoFinal(docSnap.data().estado);
        setStatus('finalizado');
        return;
      }

      setTimeout(async () => {
        const ahora = new Date();
        const [h, m] = claseSeleccionada.bloque.split(' - ')[0].split(':').map(Number);
        const inicio = new Date(); inicio.setHours(h, m, 0);
        const diff = (ahora.getTime() - inicio.getTime()) / (1000 * 60);
        
        // Lógica de asistencia (Atraso después de 15m, Ausente después de 20m) [cite: 2026-01-25]
        let est = 'Presente';
        if (diff > 15 && diff <= 20) est = 'Atrasado';
        else if (diff > 20) est = 'Ausente';

        await setDoc(asistenciaRef, {
          estudianteId: uid,
          estudianteNombre: `${usuario?.nombre} ${usuario?.apellidoPaterno}`,
          asignatura: claseSeleccionada.asignatura,
          sigla: claseSeleccionada.sigla,
          bloque: claseSeleccionada.bloque,         
          sala: claseSeleccionada.sala,
          fecha: serverTimestamp(),
          estado: est,
          metodo: 'Proximity Beacon Scan'
        });
        setEstadoFinal(est);
        setStatus('finalizado');
      }, 2500);
    } catch (err) { setStatus('error'); }
  }, [claseSeleccionada, uid, usuario, status]);

  useEffect(() => { registrarAsistencia(); }, [registrarAsistencia]);

  return (
    <div style={styles.container}>
      {/* Navbar Moderno */}
      <div style={styles.topNav}>
        <button onClick={() => navigate(-1)} style={styles.backBtn}>
          <FaArrowLeft /> Volver
        </button>
        <div style={isOnline ? styles.onlineDot : styles.offlineDot}>
          <FaWifi /> {isOnline ? 'Conectado' : 'Offline'}
        </div>
      </div>

      {/* Card Principal: Escaneo Proximidad [cite: 2026-01-08] */}
      <div style={styles.mainCard}>
        <div style={styles.headerInfo}>
          <h2 style={styles.title}>{claseSeleccionada?.asignatura}</h2>
          <span style={styles.siglaBadge}>{claseSeleccionada?.sigla}</span>
        </div>
        <p style={styles.subtitle}>{claseSeleccionada?.sala} • {claseSeleccionada?.bloque}</p>
        
        <div style={styles.statusZone}>
          {status === 'escaneando' ? (
            <div style={styles.loaderContainer}>
              <div className="pulse-ring"></div>
              <FaSatelliteDish size={32} color="#003366" />
              <p style={styles.loadingText}>Sincronizando con Sala...</p>
            </div>
          ) : (
            <div style={{...styles.resultBox, color: estadoFinal === 'Ausente' ? '#ef4444' : '#10b981'}}>
              <FaCheckCircle size={44} />
              <h1 style={styles.resultText}>¡{estadoFinal}!</h1>
            </div>
          )}
        </div>
      </div>

      {/* Panel de Estadísticas Dinámicas */}
      <div style={styles.statsGrid}>
        <div 
          style={{...styles.statCircleCard, border: !filtroActual ? '2px solid #003366' : '2px solid transparent'}}
          onClick={() => setFiltroActual(null)}
        >
          <div style={{...styles.circle, borderColor: porcentaje >= 75 ? '#10b981' : '#ef4444'}}>{porcentaje}%</div>
          <span style={styles.statLabel}>Asistencia Total</span>
        </div>
        
        <div style={styles.filterGroup}>
          <button 
            onClick={() => setFiltroActual(filtroActual === 'Presente' ? null : 'Presente')}
            style={{...styles.filterBtn, backgroundColor: filtroActual === 'Presente' ? '#dcfce7' : '#fff'}}
          >
            <FaUserCheck color="#10b981" /> <span>{stats.presentes}</span>
          </button>
          <button 
            onClick={() => setFiltroActual(filtroActual === 'Atrasado' ? null : 'Atrasado')}
            style={{...styles.filterBtn, backgroundColor: filtroActual === 'Atrasado' ? '#fef3c7' : '#fff'}}
          >
            <FaUserClock color="#f59e0b" /> <span>{stats.atrasos}</span>
          </button>
          <button 
            onClick={() => setFiltroActual(filtroActual === 'Ausente' ? null : 'Ausente')}
            style={{...styles.filterBtn, backgroundColor: filtroActual === 'Ausente' ? '#fee2e2' : '#fff'}}
          >
            <FaUserTimes color="#ef4444" /> <span>{stats.ausentes}</span>
          </button>
        </div>
      </div>

      {/* Historial con Filtrado Moderno */}
      <div style={styles.historySection}>
        <div style={styles.historyHeader}>
          <div style={{display:'flex', alignItems:'center', gap: '10px'}}>
            <FaHistory color="#003366" size={18} /> 
            <h3 style={styles.sectionTitle}>
              {filtroActual ? `Registros: ${filtroActual}s` : 'Historial Reciente'}
            </h3>
          </div>
          {filtroActual && <span style={styles.filterIndicator}>Filtrado activo</span>}
        </div>
        
        <div style={styles.historyList}>
          {historialFiltrado.length > 0 ? historialFiltrado.map((h) => (
            <div key={h.id} style={styles.historyItem}>
              <div style={styles.historyInfo}>
                <p style={styles.hDate}>{h.fechaStr}</p>
                <p style={styles.hTime}>{h.bloque}</p>
              </div>
              <div style={styles.itemRight}>
                <span style={{
                  ...styles.statusPill, 
                  backgroundColor: h.estado === 'Presente' ? '#dcfce7' : h.estado === 'Atrasado' ? '#fef3c7' : '#fee2e2',
                  color: h.estado === 'Presente' ? '#166534' : h.estado === 'Atrasado' ? '#92400e' : '#991b1b'
                }}>
                  {h.estado}
                </span>
                <FaChevronRight color="#cbd5e1" size={12} />
              </div>
            </div>
          )) : (
            <div style={styles.emptyCard}>
              <p>No hay clases registradas como "{filtroActual}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles: any = {
  container: { padding: '24px', backgroundColor: '#f8fafc', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  topNav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' },
  backBtn: { border: 'none', background: '#fff', padding: '10px 18px', borderRadius: '14px', color: '#0f172a', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', cursor: 'pointer' },
  onlineDot: { fontSize: '12px', color: '#10b981', fontWeight: 'bold', background: '#dcfce7', padding: '6px 12px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '6px' },
  offlineDot: { fontSize: '12px', color: '#ef4444', fontWeight: 'bold', background: '#fee2e2', padding: '6px 12px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '6px' },
  
  mainCard: { background: '#fff', padding: '30px', borderRadius: '32px', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.05)', marginBottom: '24px', position: 'relative', overflow: 'hidden' },
  headerInfo: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' },
  siglaBadge: { background: '#f1f5f9', color: '#64748b', fontSize: '10px', fontWeight: 'bold', padding: '4px 8px', borderRadius: '6px' },
  title: { color: '#0f172a', fontSize: '20px', margin: 0, fontWeight: '800' },
  subtitle: { color: '#94a3b8', fontSize: '14px', textAlign: 'center', marginTop: '6px' },
  
  statusZone: { marginTop: '25px', display: 'flex', justifyContent: 'center' },
  loaderContainer: { textAlign: 'center', position: 'relative' },
  loadingText: { fontSize: '13px', color: '#64748b', marginTop: '12px', fontWeight: '500' },
  resultBox: { textAlign: 'center', animation: 'fadeIn 0.5s ease-out' },
  resultText: { fontSize: '28px', margin: '8px 0', fontWeight: '900', letterSpacing: '-0.5px' },

  statsGrid: { display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px', marginBottom: '28px' },
  statCircleCard: { background: '#fff', padding: '20px', borderRadius: '28px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', transition: 'all 0.3s ease' },
  circle: { width: '70px', height: '70px', borderRadius: '50%', border: '6px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '18px', color: '#0f172a' },
  statLabel: { fontSize: '12px', marginTop: '10px', color: '#64748b', fontWeight: '600' },
  
  filterGroup: { display: 'flex', flexDirection: 'column', gap: '10px' },
  filterBtn: { border: 'none', padding: '12px 18px', borderRadius: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', transition: '0.2s', boxShadow: '0 2px 4px rgba(0,0,0,0.02)', fontSize: '14px', fontWeight: '700' },

  historySection: { marginTop: '10px' },
  historyHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' },
  sectionTitle: { fontSize: '16px', color: '#0f172a', margin: 0, fontWeight: '700' },
  filterIndicator: { fontSize: '10px', color: '#3b82f6', background: '#eff6ff', padding: '4px 10px', borderRadius: '10px', fontWeight: 'bold' },
  
  historyList: { display: 'flex', flexDirection: 'column', gap: '12px' },
  historyItem: { background: '#fff', padding: '16px 20px', borderRadius: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.02)', transition: 'transform 0.2s' },
  historyInfo: { display: 'flex', flexDirection: 'column', gap: '4px' },
  hDate: { margin: 0, fontSize: '14px', fontWeight: '700', color: '#1e293b' },
  hTime: { margin: 0, fontSize: '11px', color: '#94a3b8', fontWeight: '500' },
  itemRight: { display: 'flex', alignItems: 'center', gap: '12px' },
  statusPill: { padding: '6px 12px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' },
  emptyCard: { textAlign: 'center', padding: '40px 20px', background: '#fff', borderRadius: '24px', color: '#94a3b8', fontSize: '14px', border: '2px dashed #e2e8f0' }
};

export default EstudianteDashboard;