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
  bloqueOriginal: string; // Para control interno
}

const AsistenciaVivo: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState;

  const [asistencias, setAsistencias] = useState<AlumnoAsistencia[]>([]);

  useEffect(() => {
    // 1. Verificación de seguridad de parámetros
    if (!state?.sala || !state?.bloque) return;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    // 2. CONSULTA OPTIMIZADA:
    // Filtramos por sala y fecha. Quitamos el filtro 'where' del bloque para evitar 
    // que discrepancias de formato (espacios/guiones) oculten a los alumnos.
    const q = query(
      collection(db, "asistencias"),
      where("sala", "==", state.sala),
      where("fecha", ">=", Timestamp.fromDate(hoy)),
      orderBy("fecha", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      // Normalizamos el bloque del docente (ej: "10:41-11:20") para comparar
      const bloqueDocenteLimpio = state.bloque.replace(/\s+/g, '');

      const lista = snapshot.docs.map(doc => {
        const d = doc.data();
        const fechaDT = d.fecha?.toDate() || new Date();
        
        return {
          id: doc.id,
          // Corregido: Usamos 'estudianteNombre' que es el campo que guarda la App del Alumno
          nombre: d.estudianteNombre || "Estudiante", 
          carrera: d.asignatura || "N/A",
          estado: d.estado || "Ausente",
          metodo: d.metodo || "Manual",
          fechaFull: fechaDT.toLocaleDateString('es-CL'),
          horaLlegada: fechaDT.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          bloqueOriginal: d.bloque || ""
        } as AlumnoAsistencia;
      })
      // 3. FILTRADO POST-CONSULTA:
      // Solo mostramos los alumnos cuyo bloque coincida con el del monitor actual
      .filter(alumno => {
        const bloqueAlumnoLimpio = alumno.bloqueOriginal.replace(/\s+/g, '');
        return bloqueAlumnoLimpio === bloqueDocenteLimpio;
      });

      setAsistencias(lista);
    }, (error) => {
      console.error("Error en el monitor en vivo:", error);
    });

    return () => unsubscribe();
  }, [state?.sala, state?.bloque]);

  if (!state?.bloque) {
    return (
      <div style={styles.emptyState}>
        <p>No se detectaron parámetros de clase. Por favor, regrese al horario.</p>
        <button onClick={() => navigate('/docente/horario-laboral')} style={styles.backBtn}>Volver</button>
      </div>
    );
  }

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
        <div style={styles.counterBadge}>Presentes en bloque: {asistencias.length}</div>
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
          <div style={styles.emptyState}>
            📡 Escaneando proximidad... <br/> 
            <small>Esperando que los estudiantes ingresen al bloque {state.bloque}</small>
          </div>
        )}
      </div>

      {/* 2. Tabla de Registros Detallada */}
      <div style={styles.tableSection}>
        <h3 style={styles.tableTitle}><FaHistory /> Detalle de Ingresos</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Hora de Registro</th>
                <th style={styles.th}>Estudiante</th>
                <th style={styles.th}>Estado</th>
                <th style={styles.th}>Sede</th>
                <th style={styles.th}>Método</th>
              </tr>
            </thead>
            <tbody>
              {asistencias.map((reg) => (
                <tr key={reg.id} style={styles.tr}>
                  <td style={styles.td}>{reg.horaLlegada}</td>
                  <td style={styles.td}><strong>{reg.nombre}</strong></td>
                  <td style={styles.td}>
                    <span style={{
                      ...styles.statusLabel,
                      backgroundColor: reg.estado === 'Presente' ? '#dcfce7' : reg.estado === 'Atrasado' ? '#fef9c3' : '#fee2e2',
                      color: reg.estado === 'Presente' ? '#166534' : reg.estado === 'Atrasado' ? '#854d0e' : '#991b1b'
                    }}>{reg.estado}</span>
                  </td>
                  <td style={styles.td}>{state.sala.includes('PV') ? 'Plaza Vespucio' : 'Boulevard'}</td>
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

// ... (Los estilos se mantienen igual a los que proporcionaste)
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