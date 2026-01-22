import React, { useState, useEffect } from 'react';
import {  collection, query, orderBy, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { FaArrowLeft, FaHistory, FaFilter, FaUser, FaCircle } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { db } from '../services/firebaseConfig'; // Asegúrate que esta ruta sea la correcta

const LogAuditoria: React.FC = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Escuchamos los cambios en la colección 'auditoria' en tiempo real
    const q = query(collection(db, "auditoria"), orderBy("fechaHora", "desc"));
    
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      // Cache local para no pedir el mismo nombre varias veces por renderizado
      const nombresCache: { [key: string]: string } = {};

      const promesas = snapshot.docs.map(async (docSnapshot) => {
        const data = docSnapshot.data();
        const adminId = data.administrador; // El UID guardado en el log
        
        let nombreCompleto = "Cargando...";

        if (adminId) {
          if (nombresCache[adminId]) {
            nombreCompleto = nombresCache[adminId];
          } else {
            try {
              // 2. Buscamos en la colección 'usuarios' usando el UID del log
              const userRef = doc(db, 'usuarios', adminId);
              const userSnap = await getDoc(userRef);

              if (userSnap.exists()) {
                const u = userSnap.data();
                // Construimos el nombre con tus campos: nombre + apellidoPaterno
                nombreCompleto = `${u.nombre || ''} ${u.apellidoPaterno || ''}`.trim();
                nombresCache[adminId] = nombreCompleto;
              } else {
                nombreCompleto = "ID no registrado";
              }
            } catch (error) {
              nombreCompleto = "Error de carga";
            }
          }
        }

        return {
          id: docSnapshot.id,
          ...data,
          nombreReal: nombreCompleto 
        };
      });

      const resultados = await Promise.all(promesas);
      setLogs(resultados);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getBadgeStyle = (nivel: string) => {
    switch (nivel) {
      case 'Crítico': return styles.badgeCritico;
      case 'Advertencia': return styles.badgeWarning;
      default: return styles.badgeInfo;
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button 
  onClick={() => navigate('/admin/home')} 
  style={styles.backArrowBtn} 
>
  <FaArrowLeft size={18} color="#003366" />
</button>
          <h1 style={styles.title}>Log de Auditoría</h1>
        </div>
        <div style={styles.statsBox}>
          <FaHistory /> {loading ? '...' : logs.length} Eventos Registrados
        </div>
      </header>

      <div style={styles.dividerLine}></div>

      <div style={styles.tableContainer}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Fecha y Hora</th>
              <th style={styles.th}>Responsable de Acción</th>
              <th style={styles.th}>Acción Realizada</th>
              <th style={styles.th}>Detalle de la Operación</th>
              <th style={styles.th}>Nivel</th> 
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} style={styles.tr}>
                <td style={styles.td}>
                  <div style={{color: '#64748b', fontSize: '13px'}}>
                    {log.fechaHora?.toDate().toLocaleString('es-CL', {
                      day: '2-digit', month: '2-digit', year: 'numeric',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </div>
                </td>

                <td style={styles.td}>
                  <div style={{display: 'flex', flexDirection: 'column'}}>
                    <span style={{fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px'}}>
                      <FaUser size={12} color="#003366" /> {log.nombreReal}
                    </span>
                    <small style={{color: '#94a3b8', fontSize: '11px', marginLeft: '20px'}}>ID: {log.administrador?.substring(0,8)}...</small>
                  </div>
                </td>
                
                <td style={styles.td}>
                    <span style={getBadgeStyle(log.nivel)}>
                      <FaCircle size={6} style={{marginRight: '6px'}} />
                      {log.accion}
                    </span>
                </td>

                <td style={{...styles.td, color: '#334155', maxWidth: '300px'}}>
                  {log.detalle}
                </td>

                <td style={styles.td}>
                  <div style={{
                    ...styles.pisoBadge,
                    backgroundColor: (log.prioridad === 'Prioritario' || log.nivel === 'Crítico') ? '#fff1f2' : '#ffe6d2',
                    color: (log.prioridad === 'Prioritario' || log.nivel === 'Crítico') ? '#990525' : '#f66200',
                    border: `1px solid ${(log.prioridad === 'Prioritario' || log.nivel === 'Crítico') ? '#fecdd3' : '#ffb553'}`
                  }}>
                    <FaFilter size={10} /> {log.prioridad || log.nivel || 'Normal'}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {!loading && logs.length === 0 && (
          <div style={{padding: '40px', textAlign: 'center', color: '#64748b'}}>
            No se han encontrado registros de auditoría en el sistema.
          </div>
        )}
      </div>
    </div>
  );
};

const styles: any = {
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    marginBottom: '30px',
    maxWidth: '1200px',
    margin: '0 auto 40px auto',
  },
  

  container: { padding: '40px', backgroundColor: '#F8FAFC', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' },
  title: { fontSize: '26px', fontWeight: '800', color: '#003366', margin: 0 },
  
  backArrowBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    backgroundColor: '#fff',
    border: '1px solid #e2e8f0',
    cursor: 'pointer',
    boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
    transition: '0.2s'
  },
  statsBox: { backgroundColor: '#003366', color: '#FFF', padding: '10px 18px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', fontSize: '14px' },
  dividerLine: { width: '100%', height: '4px', backgroundColor: '#003366', marginBottom: '30px', borderRadius: '10px', opacity: 0.1 },
  tableContainer: { backgroundColor: '#FFF', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  th: { padding: '18px 20px', backgroundColor: '#F8FAFC', color: '#475569', fontWeight: '700', fontSize: '13px', borderBottom: '2px solid #edf2f7', textTransform: 'uppercase', letterSpacing: '0.5px' },
  td: { padding: '16px 20px', fontSize: '14px', color: '#1e293b', borderBottom: '1px solid #f1f5f9' },
  tr: { transition: '0.2s' },
  badgeInfo: { backgroundColor: '#f0f9ff', color: '#0369a1', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center' },
  badgeWarning: { backgroundColor: '#fff7ed', color: '#c2410c', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center' },
  badgeCritico: { backgroundColor: '#fff1f2', color: '#e11d48', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center' },
  pisoBadge: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: '700', padding: '4px 10px', borderRadius: '6px', width: 'fit-content' }
};

export default LogAuditoria;