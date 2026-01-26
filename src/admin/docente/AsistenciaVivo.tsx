import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { db } from '../../services/firebaseConfig';
import { 
  collection, query, onSnapshot, doc, 
  updateDoc, where, Timestamp, orderBy 
} from 'firebase/firestore'; 
import { 
  FaInfoCircle, FaCheckCircle, FaArrowLeft, FaUserGraduate, FaHistory 
} from 'react-icons/fa';

// Interfaces para tipado de datos
interface LocationState {
  sala: string;
  bloque: string;
  asignatura: string;
}

interface AlumnoAsistencia {
  id: string;
  nombre: string;
  carrera: string;
  estado: string;
  metodo: string;
  fechaFull: string;
  horaLlegada: string;
}

const AsistenciaVivo: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState || { sala: 'PV-608', bloque: '16:41 - 17:20', asignatura: 'TEST SISTEMA BEACONS' };

  const [asistencias, setAsistencias] = useState<AlumnoAsistencia[]>([]);

  useEffect(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    // Consulta simplificada y directa a la colección de asistencias
    const q = query(
      collection(db, "asistencias"),
      where("sala", "==", state.sala),
      where("fecha", ">=", Timestamp.fromDate(hoy)),
      orderBy("fecha", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const lista = snapshot.docs.map(doc => {
        const d = doc.data();
        const fechaDT = d.fecha ? new Date(d.fecha.seconds * 1000) : new Date();
        
        return {
          id: doc.id,
          nombre: d.estudianteNombre || "Estudiante",
          carrera: d.asignatura || "N/A",
          estado: d.estado || "Ausente",
          metodo: d.metodo || "Manual",
          fechaFull: fechaDT.toLocaleDateString(),
          horaLlegada: fechaDT.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        } as AlumnoAsistencia;
      });
      setAsistencias(lista);
    }, (error) => {
      console.error("Error en tiempo real:", error);
    });

    return () => unsubscribe();
  }, [state.sala]);

  return (
    <div style={styles.container}>
      <button onClick={() => navigate('/docente/horario-laboral')} style={styles.backBtn}>
        <FaArrowLeft /> Volver al Horario
      </button>

      <header style={styles.header}>
        <div>
          <h2 style={styles.title}>Monitor en Vivo: {state.sala}</h2>
          <p style={styles.subtitle}>{state.asignatura} | {state.bloque}</p>
        </div>
        <div style={styles.counterBadge}>Total Registros: {asistencias.length}</div>
      </header>

      {/* 1. Grid Visual de Estudiantes */}
      <div style={styles.grid}>
        {asistencias.length > 0 ? asistencias.map((alumno) => (
          <div key={alumno.id} style={styles.cardAlumno}>
            <div style={styles.avatarContainer}>
              <div style={styles.placeholder}><FaUserGraduate /></div>
              <div style={{
                ...styles.statusBadge, 
                backgroundColor: alumno.estado === 'Presente' ? '#28a745' : alumno.estado === 'Atrasado' ? '#ffc107' : '#ef4444'
              }}></div>
            </div>
            <h4 style={styles.nombreText}>{alumno.nombre}</h4>
            <span style={styles.horaLlegada}>{alumno.horaLlegada}</span>
            <div style={styles.actions}>
              <button title="Ver Info" style={styles.iconBtn}><FaInfoCircle color="#003366" /></button>
              <button 
                title="Marcar Presente" 
                style={styles.iconBtn} 
                onClick={async () => await updateDoc(doc(db, 'asistencias', alumno.id), { estado: 'Presente' })}
              >
                <FaCheckCircle color="#28a745" />
              </button>
            </div>
          </div>
        )) : (
          <div style={styles.emptyState}>📡 Esperando señales de Beacons en {state.sala}...</div>
        )}
      </div>

      {/* 2. Tabla de Registros Detallada */}
      <div style={styles.tableSection}>
        <h3 style={styles.tableTitle}><FaHistory /> Historial de Hoy</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Fecha / Hora</th>
                <th style={styles.th}>Estudiante</th>
                <th style={styles.th}>Estado</th>
                <th style={styles.th}>Método de Marcaje</th>
              </tr>
            </thead>
            <tbody>
              {asistencias.map((reg) => (
                <tr key={reg.id} style={styles.tr}>
                  <td style={styles.td}>{reg.fechaFull} - {reg.horaLlegada}</td>
                  <td style={styles.td}><strong>{reg.nombre}</strong></td>
                  <td style={styles.td}>
                    <span style={{
                      ...styles.statusLabel,
                      backgroundColor: reg.estado === 'Presente' ? '#dcfce7' : reg.estado === 'Atrasado' ? '#fef9c3' : '#fee2e2',
                      color: reg.estado === 'Presente' ? '#166534' : reg.estado === 'Atrasado' ? '#854d0e' : '#991b1b'
                    }}>{reg.estado}</span>
                  </td>
                  <td style={styles.td}>{reg.metodo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const styles: any = {
  container: { padding: '40px 20px', backgroundColor: '#f8fafc', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  backBtn: { background: 'none', border: 'none', color: '#003366', cursor: 'pointer', fontWeight: 'bold', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' },
  title: { color: '#003366', margin: 0, fontSize: '24px', fontWeight: '900' },
  subtitle: { color: '#64748b', margin: 0, fontWeight: 'bold' },
  counterBadge: { backgroundColor: '#003366', color: '#fff', padding: '10px 25px', borderRadius: '15px', fontWeight: 'bold' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '20px', marginBottom: '50px' },
  cardAlumno: { backgroundColor: '#fff', padding: '20px', borderRadius: '25px', textAlign: 'center', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' },
  avatarContainer: { position: 'relative', width: '60px', height: '60px', margin: '0 auto 10px' },
  placeholder: { width: '100%', height: '100%', borderRadius: '50%', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', color: '#003366' },
  statusBadge: { position: 'absolute', bottom: '2px', right: '2px', width: '14px', height: '14px', borderRadius: '50%', border: '2px solid #fff' },
  nombreText: { fontSize: '13px', fontWeight: '800', margin: '0 0 5px 0', color: '#1e293b', textTransform: 'uppercase' },
  horaLlegada: { fontSize: '11px', color: '#94a3b8' },
  actions: { display: 'flex', justifyContent: 'center', gap: '15px', marginTop: '10px' },
  iconBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' },
  emptyState: { gridColumn: '1/-1', textAlign: 'center', padding: '50px', color: '#94a3b8', border: '2px dashed #e2e8f0', borderRadius: '25px' },
  tableSection: { backgroundColor: '#fff', padding: '25px', borderRadius: '25px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' },
  tableTitle: { color: '#003366', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '12px', borderBottom: '2px solid #f1f5f9', color: '#64748b', fontSize: '12px', textAlign: 'left', textTransform: 'uppercase' },
  td: { padding: '15px 12px', borderBottom: '1px solid #f1f5f9', fontSize: '14px', color: '#1e293b' },
  statusLabel: { padding: '5px 12px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }
};

export default AsistenciaVivo;