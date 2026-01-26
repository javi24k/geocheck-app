import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { db } from '../services/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { 
  FaHeartbeat, FaBatteryFull, FaBatteryThreeQuarters, 
  FaBatteryHalf, FaBatteryQuarter, FaBatteryEmpty,
  FaSignal, FaArrowLeft, FaExclamationTriangle,
} from 'react-icons/fa';

const MonitorSalud: React.FC = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [datosSalud, setDatosSalud] = useState<any>(null);

  const macAddress = state?.mac;
  const nombreSala = state?.sala;

  useEffect(() => {
    if (!nombreSala) return;

    const unsub = onSnapshot(doc(db, "salas", nombreSala), (doc) => {
      if (doc.exists()) {
        setDatosSalud(doc.data());
      }
    });

    return () => unsub();
  }, [nombreSala]);

  const obtenerIconoBateria = (nivel: number) => {
    if (nivel > 80) return <FaBatteryFull color="#10b981" />;
    if (nivel > 60) return <FaBatteryThreeQuarters color="#10b981" />;
    if (nivel > 40) return <FaBatteryHalf color="#f59e0b" />;
    if (nivel > 20) return <FaBatteryQuarter color="#f59e0b" />;
    return <FaBatteryEmpty color="#ef4444" />;
  };

  // Función para interpretar la fuerza de la señal real
  const interpretarSenal = (rssi: number) => {
    if (!rssi) return { texto: "Sin señal", color: "#94a3b8" };
    if (rssi >= -70) return { texto: "Excelente", color: "#10b981" };
    if (rssi >= -85) return { texto: "Buena", color: "#00AEEF" };
    if (rssi >= -95) return { texto: "Inestable", color: "#f59e0b" };
    return { texto: "Crítica", color: "#ef4444" };
  };

  const infoSenal = interpretarSenal(datosSalud?.telemetria?.rssiReal);

  if (!macAddress) return <div style={styles.error}>Error: No se ha seleccionado un dispositivo.</div>;

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <button onClick={() => navigate('/admin/beacons')} style={styles.backBtn}>
          <FaArrowLeft /> Volver a Infraestructura
        </button>
        <h1 style={styles.title}>Diagnóstico de Hardware GeoCheck</h1>
      </header>

      <main style={styles.card}>
        <div style={styles.statusHeader}>
          <FaHeartbeat size={40} color={datosSalud?.estado === 'Activo' ? "#10b981" : "#f59e0b"} />
          <div>
            <h2 style={styles.salaTitle}>Sala: {nombreSala}</h2>
            <p style={styles.macLabel}>Dirección MAC: {macAddress}</p>
          </div>
          <div style={datosSalud?.estado === 'Activo' ? styles.badgeActivo : styles.badgeMantenimiento}>
            {datosSalud?.estado?.toUpperCase()}
          </div>
        </div>

        <div style={styles.statsGrid}>
          <div style={styles.statBox}>
            <div style={styles.statIcon}>{obtenerIconoBateria(datosSalud?.telemetria?.bateria || 0)}</div>
            <span style={styles.statLabel}>Nivel de Batería</span>
            <span style={styles.statValue}>{datosSalud?.telemetria?.bateria || 0}%</span>
          </div>

          {/* Estado de Señal en Tiempo Real */}
          <div style={styles.statBox}>
            <div style={styles.statIcon}><FaSignal color={infoSenal.color} /></div>
            <span style={styles.statLabel}>Fuerza de Señal Real</span>
            <span style={{...styles.statValue, color: infoSenal.color}}>
              {datosSalud?.telemetria?.rssiReal || "-85"} dBm
            </span>
            <span style={{fontSize: '12px', fontWeight: '700', color: infoSenal.color}}>
              {infoSenal.texto.toUpperCase()}
            </span>
          </div>
        </div>

        <div style={styles.infoSection}>
          <h3 style={styles.infoTitle}>Última Sincronización de Red</h3>
          <p style={styles.infoText}>
            El Beacon fue detectado por última vez el: <br />
            <strong>{datosSalud?.telemetria?.actualizado?.toDate().toLocaleString() || 'Sin datos'}</strong>
          </p>
        </div>

        {datosSalud?.estado === 'mantenimiento' && (
          <div style={styles.warningBox}>
            <FaExclamationTriangle size={20} />
            <p>Dispositivo en modo mantención. Asistencia manual activada para esta sala.</p>
          </div>
        )}
      </main>
    </div>
  );
};

// ... (se mantienen los estilos anteriores)
const styles: any = {
  container: { padding: '40px 20px', backgroundColor: '#F8FAFC', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  header: { maxWidth: '800px', margin: '0 auto 30px', display: 'flex', alignItems: 'center', gap: '20px' },
  backBtn: { backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '10px 20px', borderRadius: '12px', cursor: 'pointer', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '10px' },
  title: { fontSize: '24px', color: '#003366', fontWeight: '800' },
  card: { maxWidth: '800px', margin: '0 auto', backgroundColor: '#fff', borderRadius: '24px', padding: '40px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' },
  statusHeader: { display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '40px', borderBottom: '1px solid #f1f5f9', paddingBottom: '30px' },
  salaTitle: { margin: 0, fontSize: '28px', color: '#0f172a', fontWeight: '800' },
  macLabel: { margin: '5px 0 0 0', color: '#64748b', fontSize: '14px' },
  badgeActivo: { marginLeft: 'auto', backgroundColor: '#dcfce7', color: '#166534', padding: '8px 16px', borderRadius: '12px', fontWeight: '800', fontSize: '12px' },
  badgeMantenimiento: { marginLeft: 'auto', backgroundColor: '#fee2e2', color: '#991b1b', padding: '8px 16px', borderRadius: '12px', fontWeight: '800', fontSize: '12px' },
  statsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '40px' },
  statBox: { backgroundColor: '#f8fafc', padding: '25px', borderRadius: '20px', textAlign: 'center', border: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  statIcon: { fontSize: '32px', marginBottom: '10px' },
  statLabel: { display: 'block', color: '#64748b', fontSize: '12px', fontWeight: '600', marginBottom: '5px' },
  statValue: { fontSize: '24px', fontWeight: '800', color: '#0f172a' },
  infoSection: { textAlign: 'center', marginBottom: '30px' },
  infoTitle: { fontSize: '14px', color: '#64748b', fontWeight: '700', marginBottom: '10px' },
  infoText: { color: '#475569', lineHeight: '1.6' },
  warningBox: { display: 'flex', gap: '15px', alignItems: 'center', backgroundColor: '#fee2e2', color: '#991b1b', padding: '20px', borderRadius: '15px', fontSize: '14px' },
  error: { textAlign: 'center', padding: '100px', color: '#ef4444', fontWeight: '700' }
};

export default MonitorSalud;