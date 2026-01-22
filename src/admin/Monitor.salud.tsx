import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { doc, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { 
  FaArrowLeft, FaHeartbeat, FaSignal, 
  FaBatteryThreeQuarters, FaMicrochip, FaClock 
} from 'react-icons/fa';

const MonitorSalud: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { id, nombreSala } = location.state || { id: "N/A", nombreSala: "Sin Sala" };

  const [datosReales, setDatosReales] = useState<{
    rssi: number;
    bateria: number;
    ultimaConexion: Date | null;
    estado: 'Óptimo' | 'Inestable' | 'Desconectado';
  }>({
    rssi: -100,
    bateria: 0,
    ultimaConexion: null,
    estado: 'Desconectado'
  });

  useEffect(() => {
    if (id === "N/A") return;

    // ESCUCHA EN TIEMPO REAL DEL ESTADO REPORTADO POR ALUMNOS
    const unsub = onSnapshot(doc(db, "beacons_status", id), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const fechaDoc = (data.last_seen as Timestamp).toDate();
        const ahora = new Date();
        
        // Lógica de estado basada en tiempo y potencia
        let nuevoEstado: 'Óptimo' | 'Inestable' | 'Desconectado' = 'Óptimo';
        
        const diferenciaMinutos = (ahora.getTime() - fechaDoc.getTime()) / 60000;

        if (diferenciaMinutos > 15 || data.current_rssi < -90) {
          nuevoEstado = 'Desconectado';
        } else if (data.current_rssi < -80) {
          nuevoEstado = 'Inestable';
        }

        setDatosReales({
          rssi: data.current_rssi,
          bateria: data.battery_report,
          ultimaConexion: fechaDoc,
          estado: nuevoEstado
        });
      }
    });

    return () => unsub();
  }, [id]);

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <button onClick={() => navigate(-1)} style={styles.backBtn}>
          <FaArrowLeft /> Volver a Gestión
        </button>
        <div style={styles.titleGroup}>
          <h1 style={styles.title}>Estado Real del Beacon</h1>
          <span style={styles.subtitle}>Sala {nombreSala} • Hardware ID: {id}</span>
        </div>
      </header>

      <div style={styles.grid}>
        {/* ESTADO GENERAL */}
        <div style={{...styles.card, borderTop: `6px solid ${getColor(datosReales.estado)}`}}>
          <div style={styles.cardHeader}>
            <FaHeartbeat color={getColor(datosReales.estado)} />
            <span style={styles.cardLabel}>Disponibilidad en Sala</span>
          </div>
          <h2 style={{...styles.statusText, color: getColor(datosReales.estado)}}>
            {datosReales.estado}
          </h2>
          <div style={styles.lastSeenBox}>
            <FaClock size={12} /> 
            <span>Última detección: {datosReales.ultimaConexion?.toLocaleTimeString() || 'Sin registros'}</span>
          </div>
        </div>

        {/* POTENCIA DE SEÑAL */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <FaSignal color="#00AEEF" />
            <span style={styles.cardLabel}>Potencia RSSI (Reporte Alumno)</span>
          </div>
          <h2 style={styles.valueText}>{datosReales.rssi} <small>dBm</small></h2>
          <p style={styles.infoSmall}>
            {datosReales.rssi > -75 ? '🟢 Señal Fuerte' : datosReales.rssi > -85 ? '🟡 Señal Media' : '🔴 Señal Débil'}
          </p>
        </div>

        {/* BATERÍA */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <FaBatteryThreeQuarters color={datosReales.bateria > 20 ? '#10b981' : '#ef4444'} />
            <span style={styles.cardLabel}>Nivel de Energía</span>
          </div>
          <h2 style={styles.valueText}>{datosReales.bateria}%</h2>
          <div style={styles.batteryTrack}>
            <div style={{...styles.batteryFill, width: `${datosReales.bateria}%`, backgroundColor: datosReales.bateria > 20 ? '#10b981' : '#ef4444'}} />
          </div>
        </div>
      </div>

      <div style={styles.infoBox}>
        <FaMicrochip />
        <p>
          <strong>¿Cómo funciona este monitor?</strong> Este panel no usa datos simulados. 
          Cada vez que un alumno marca asistencia en la sala <strong>{nombreSala}</strong>, 
          su smartphone actúa como un sensor que reporta la salud del Beacon a este panel.
        </p>
      </div>
    </div>
  );
};

const getColor = (estado: string) => {
  if (estado === 'Óptimo') return '#10b981';
  if (estado === 'Inestable') return '#f59e0b';
  return '#ef4444';
};

const styles: any = {
  container: { padding: '40px', backgroundColor: '#F8FAFC', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  header: { display: 'flex', alignItems: 'center', gap: '25px', marginBottom: '40px' },
  backBtn: { backgroundColor: '#FFF', border: '1px solid #e2e8f0', padding: '10px 20px', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', color: '#003366' },
  titleGroup: { display: 'flex', flexDirection: 'column' },
  title: { fontSize: '26px', fontWeight: '800', color: '#003366', margin: 0 },
  subtitle: { color: '#64748b', fontSize: '15px', fontWeight: '500' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '25px' },
  card: { backgroundColor: '#FFF', padding: '30px', borderRadius: '24px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '15px', border: '1px solid #f1f5f9' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: '10px', color: '#64748b', fontSize: '13px', fontWeight: '700', textTransform: 'uppercase' },
  statusText: { fontSize: '36px', fontWeight: '900', margin: '5px 0' },
  valueText: { fontSize: '40px', fontWeight: '800', color: '#0f172a', margin: '5px 0' },
  lastSeenBox: { display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '13px', backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: '8px' },
  batteryTrack: { height: '14px', backgroundColor: '#f1f5f9', borderRadius: '7px', overflow: 'hidden' },
  batteryFill: { height: '100%', transition: '1.5s cubic-bezier(0.4, 0, 0.2, 1)' },
  infoSmall: { fontSize: '14px', fontWeight: '700', margin: 0 },
  infoBox: { marginTop: '40px', backgroundColor: '#F0F9FF', padding: '25px', borderRadius: '20px', display: 'flex', gap: '20px', alignItems: 'center', color: '#0369a1', fontSize: '15px', lineHeight: '1.6', border: '1px solid #bae6fd' }
};

export default MonitorSalud;