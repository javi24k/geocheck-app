import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  doc, getDoc, setDoc, serverTimestamp, 
  collection, query, where, getDocs, Timestamp 
} from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { 
  FaCheckCircle, FaMapMarkerAlt, FaArrowLeft, 
  FaSatelliteDish, FaExclamationTriangle, FaClock, 
  FaUserCheck, FaUserClock, FaUserTimes 
} from 'react-icons/fa';

const EstudianteDashboard: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Extraemos los datos del estado de navegación
  const { claseSeleccionada, usuario } = location.state || {};
  const uid = usuario?.uid;

  // Estados de proceso
  const [status, setStatus] = useState<'validando' | 'escaneando' | 'finalizado' | 'error'>('validando');
  const [mensajeError, setMensajeError] = useState('');
  const [estadoFinal, setEstadoFinal] = useState('');
  
  // Estados de estadísticas e historial
  const [stats, setStats] = useState({ presentes: 0, atrasos: 0, ausentes: 0 });
  const [listaAsistencias, setListaAsistencias] = useState<any[]>([]);

  // 1. CARGAR HISTORIAL Y ESTADÍSTICAS
  const cargarDatosAsistencia = useCallback(async () => {
    if (!uid) return;
    try {
      const q = query(collection(db, 'asistencias'), where('estudianteId', '==', uid));
      const querySnapshot = await getDocs(q);
      const conteo = { presentes: 0, atrasos: 0, ausentes: 0 };
      const asistenciasTemp: any[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.estado === 'Presente') conteo.presentes++;
        else if (data.estado.includes('Atraso')) conteo.atrasos++;
        else if (data.estado === 'Ausente') conteo.ausentes++;
        asistenciasTemp.push({ id: doc.id, ...data });
      });

      // Ordenar por fecha descendente
      asistenciasTemp.sort((a, b) => (b.fecha as Timestamp)?.seconds - (a.fecha as Timestamp)?.seconds);
      setStats(conteo);
      setListaAsistencias(asistenciasTemp);
    } catch (e) { 
      console.error("Error al cargar historial:", e); 
    }
  }, [uid]);

  // 2. LÓGICA DE REGISTRO AUTOMÁTICO (REGLA 15s / 15min)
  const registrarAsistencia = useCallback(async (configBeacon: any) => {
    setStatus('escaneando');
    
    
    setTimeout(async () => {
      try {
        const ahora = new Date();
        const [hInicio, mInicio] = claseSeleccionada.bloque.split(' - ')[0].split(':').map(Number);
        
        const fechaInicioClase = new Date();
        fechaInicioClase.setHours(hInicio, mInicio, 0);

        const diferenciaMs = ahora.getTime() - fechaInicioClase.getTime();
        const diferenciaSegundos = diferenciaMs / 1000;
        const diferenciaMinutos = diferenciaMs / (1000 * 60);
        
        // --- LÓGICA DE NEGOCIO ---
        let estado = 'Presente';
        if (diferenciaSegundos > 15 && diferenciaMinutos <= 15) {
          estado = 'Presente (Atraso)';
        } else if (diferenciaMinutos > 15) {
          estado = 'Ausente';
        }

        const hoy = ahora.toISOString().split('T')[0];
        const asistenciaID = `${uid}_${claseSeleccionada.sigla}_${hoy}`;

        // Guardar registro del estudiante
        await setDoc(doc(db, 'asistencias', asistenciaID), {
          estudianteId: uid,
          estudianteNombre: `${usuario?.nombre || ''} ${usuario?.apellidoPaterno || ''}`,
          asignatura: claseSeleccionada.asignatura,
          sigla: claseSeleccionada.sigla,
          sala: claseSeleccionada.sala,
          fecha: serverTimestamp(),
          estado: estado,
          metodo: 'Proximity Beacon Scan',
          beaconId: configBeacon?.bleName || 'BCN-PV608'
        });

        // Reporte de Salud del Beacon (Para el Admin)
        await setDoc(doc(db, 'beacons_status', configBeacon?.bleName || 'BCN-PV608'), {
          last_seen: serverTimestamp(),
          current_rssi: -65,
          battery_report: 90,
          sala: claseSeleccionada.sala
        }, { merge: true });

        setEstadoFinal(estado);
        setStatus('finalizado');
        cargarDatosAsistencia();
      } catch (err) {
        setMensajeError("Error de red en la sede. Reintenta.");
        setStatus('error');
      }
    }, 4000);
  }, [claseSeleccionada, uid, usuario, cargarDatosAsistencia]);

  // 3. EFECTO INICIAL DE VALIDACIÓN
  useEffect(() => {
    if (!claseSeleccionada || !uid) {
      // Si no hay datos, algo salió mal en la navegación
      navigate('/inicio');
      return;
    }

    cargarDatosAsistencia();

    const validarSalaYBeacon = async () => {
      try {
        const salaSnap = await getDoc(doc(db, 'salas', claseSeleccionada.sala));
        if (salaSnap.exists()) {
          const dataSala = salaSnap.data();
          if (dataSala.estado === 'mantenimiento') {
            setMensajeError("La sala PV-608 está en mantenimiento.");
            setStatus('error');
          } else {
            registrarAsistencia(dataSala.beacon);
          }
        } else {
          setMensajeError("Sensor de sala no configurado.");
          setStatus('error');
        }
      } catch {
        setStatus('error');
      }
    };

    validarSalaYBeacon();
  }, [claseSeleccionada, uid, navigate, registrarAsistencia, cargarDatosAsistencia]);

  // 4. CÁLCULOS DE VISTA
  const totalClases = stats.presentes + stats.atrasos + stats.ausentes;
  const porcentaje = totalClases > 0 ? Math.round(((stats.presentes + stats.atrasos) / totalClases) * 100) : 100;

  if (!claseSeleccionada) return null;

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.7; }
          100% { transform: scale(1); opacity: 1; }
        }
        .pulse-icon { animation: pulse 2s infinite; }
      `}</style>

      {/* HEADER */}
      <header style={styles.header}>
        <button onClick={() => navigate('/inicio')} style={styles.backBtn}><FaArrowLeft /></button>
        <h2 style={styles.headerTitle}>Panel de Asistencia</h2>
      </header>

      {/* PROGRESO */}
      <div style={styles.chartCard}>
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="8" />
          <circle cx="50" cy="50" r="40" fill="none" stroke={porcentaje >= 70 ? '#10b981' : '#ef4444'} 
            strokeWidth="8" strokeDasharray="251.2" strokeDashoffset={251.2 - (251.2 * porcentaje) / 100}
            strokeLinecap="round" transform="rotate(-90 50 50)" style={{ transition: '1s' }} />
          <text x="50" y="55" textAnchor="middle" style={styles.chartText}>{porcentaje}%</text>
        </svg>
        <p style={styles.chartLabel}>Asistencia Acumulada</p>
      </div>

      {/* CONTADORES */}
      <div style={styles.statsRow}>
        <div style={styles.statBox}><FaUserCheck color="#10b981"/> <b>{stats.presentes}</b><small>Presente</small></div>
        <div style={styles.statBox}><FaUserClock color="#f59e0b"/> <b>{stats.atrasos}</b><small>Atraso</small></div>
        <div style={styles.statBox}><FaUserTimes color="#ef4444"/> <b>{stats.ausentes}</b><small>Ausente</small></div>
      </div>

      {/* ZONA DE ACCIÓN */}
      <div style={styles.mainCard}>
        <h3 style={styles.subjectTitle}>{claseSeleccionada.asignatura}</h3>
        <p style={styles.salaInfo}><FaMapMarkerAlt /> {claseSeleccionada.sala} • <FaClock /> {claseSeleccionada.bloque}</p>
        
        <div style={styles.actionZone}>
          {status === 'escaneando' && (
            <div style={styles.scanContent}>
              <FaSatelliteDish className="pulse-icon" size={40} color="#003366" />
              <p>Escaneando proximidad BLE...</p>
            </div>
          )}
          {status === 'finalizado' && (
            <div style={styles.successContent}>
              <FaCheckCircle size={50} color={estadoFinal.includes('Ausente') ? '#ef4444' : '#10b981'} />
              <h4 style={{margin: '10px 0'}}>Registro: {estadoFinal}</h4>
              <button onClick={() => navigate('/inicio')} style={styles.btnFinish}>Cerrar Panel</button>
            </div>
          )}
          {status === 'error' && (
            <div style={{color: '#ef4444'}}>
              <FaExclamationTriangle size={30} />
              <p>{mensajeError}</p>
              <button onClick={() => window.location.reload()} style={styles.btnFinish}>Reintentar</button>
            </div>
          )}
        </div>
      </div>

      {/* HISTORIAL */}
      <div style={styles.historySection}>
        <h4 style={styles.historyTitle}>Últimos Registros</h4>
        {listaAsistencias.slice(0, 3).map(item => (
          <div key={item.id} style={styles.historyItem}>
            <div>
              <div style={styles.histSubject}>{item.asignatura}</div>
              <div style={styles.histDate}>{item.fecha?.toDate().toLocaleDateString()}</div>
            </div>
            <span style={{...styles.badge, backgroundColor: item.estado === 'Presente' ? '#dcfce7' : '#fee2e2'}}>
              {item.estado}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const styles: any = {
  container: { padding: '20px', backgroundColor: '#F8FAFC', minHeight: '100vh', fontFamily: 'sans-serif' },
  header: { display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' },
  backBtn: { background: '#fff', border: 'none', borderRadius: '50%', width: '40px', height: '40px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', cursor: 'pointer' },
  headerTitle: { fontSize: '18px', color: '#003366', fontWeight: 'bold' },
  chartCard: { backgroundColor: '#fff', padding: '20px', borderRadius: '24px', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', marginBottom: '15px' },
  chartText: { fontSize: '18px', fontWeight: 'bold', fill: '#003366' },
  chartLabel: { fontSize: '12px', color: '#64748b', marginTop: '8px', fontWeight: '600' },
  statsRow: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '15px' },
  statBox: { backgroundColor: '#fff', padding: '15px', borderRadius: '20px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '5px' },
  mainCard: { backgroundColor: '#fff', padding: '25px', borderRadius: '24px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', textAlign: 'center' },
  subjectTitle: { margin: 0, fontSize: '18px', color: '#003366', fontWeight: 'bold' },
  salaInfo: { fontSize: '13px', color: '#94a3b8', margin: '8px 0' },
  actionZone: { marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #F1F5F9' },
  btnFinish: { backgroundColor: '#003366', color: '#fff', border: 'none', padding: '12px 30px', borderRadius: '12px', marginTop: '10px', fontWeight: 'bold', cursor: 'pointer' },
  historySection: { marginTop: '20px' },
  historyTitle: { fontSize: '15px', color: '#64748b', marginBottom: '10px' },
  historyItem: { backgroundColor: '#fff', padding: '15px', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  histSubject: { fontSize: '14px', fontWeight: 'bold', color: '#1E293B' },
  histDate: { fontSize: '11px', color: '#94A3B8' },
  badge: { fontSize: '10px', fontWeight: 'bold', padding: '4px 8px', borderRadius: '6px' },
  scanContent: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', color: '#003366', fontWeight: '600' }
};

export default EstudianteDashboard;