import React, { useEffect, useState } from 'react';
import { db } from '../services/firebaseConfig';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { 
  FaArrowLeft, FaFilePdf, FaHistory, FaExclamationTriangle, 
  FaInfoCircle, FaTools, FaSearch, FaCheckDouble 
} from 'react-icons/fa';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const LogAuditoria: React.FC = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<any[]>([]);
  const [filtro, setFiltro] = useState('');

  useEffect(() => {
    const q = query(collection(db, "logs"), orderBy("fecha", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  // Filtro mejorado para incluir la columna Acción
  const logsFiltrados = logs.filter(log => 
    log.usuario?.correo.toLowerCase().includes(filtro.toLowerCase()) ||
    log.detalle.toLowerCase().includes(filtro.toLowerCase()) ||
    log.accion?.toLowerCase().includes(filtro.toLowerCase())
  );

  const exportarPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Reporte de Auditoría - GeoCheck", 14, 20);
    doc.setFontSize(10);
    doc.text(`Fecha de exportación: ${new Date().toLocaleString()}`, 14, 28);

    const tableRows = logsFiltrados.map(log => [
      log.fecha?.toDate().toLocaleString('es-CL'),
      `${log.usuario.nombre}\n(${log.usuario.correo})`,
      log.accion,
      log.detalle,
      log.prioridad
    ]);

    autoTable(doc, {
      head: [['Fecha/Hora', 'Responsable', 'Acción', 'Detalle', 'Prioridad']],
      body: tableRows,
      startY: 35,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [0, 51, 102] } 
    });

    doc.save(`Auditoria_GeoCheck_${new Date().getTime()}.pdf`);
  };

  // Función de estilos actualizada para capturar "Alta" y "Media" de los nuevos logs
  const getPriorityStyle = (prio: string) => {
    const p = prio?.toLowerCase();
    if (p === 'riesgo' || p === 'alta') {
      return { color: '#ef4444', bg: '#fee2e2', icon: <FaExclamationTriangle /> };
    }
    if (p === 'prioritario') {
      return { color: '#f59e0b', bg: '#fef3c7', icon: <FaTools /> };
    }
    if (p === 'medio' || p === 'media') {
      return { color: '#00AEEF', bg: '#e0f2fe', icon: <FaInfoCircle /> };
    }
    if (p === 'baja') {
        return { color: '#10b981', bg: '#d1fae5', icon: <FaCheckDouble /> };
    }
    return { color: '#64748b', bg: '#f1f5f9', icon: null };
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <button onClick={() => navigate('/admin/home')} style={styles.backBtn}><FaArrowLeft /></button>
          <div>
            <h1 style={styles.title}>Auditoría de Acciones</h1>
            <p style={styles.subtitle}>Trazabilidad total: Gestión de Beacons y Soporte Técnico</p>
          </div>
        </div>
        <button onClick={exportarPDF} style={styles.pdfBtn}>
          <FaFilePdf /> Exportar PDF
        </button>
      </header>

      <div style={styles.filterBar}>
        <FaSearch color="#94a3b8" />
        <input 
          placeholder="Buscar por usuario, acción (ej: Beacon) o detalle sala..." 
          style={styles.input} 
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        />
      </div>

      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Fecha y Hora</th>
              <th style={styles.th}>Responsable</th>
              <th style={styles.th}>Módulo / Acción</th>
              <th style={styles.th}>Detalle de la Operación</th>
              <th style={styles.th}>Prioridad</th>
            </tr>
          </thead>
          <tbody>
            {logsFiltrados.map((log) => {
              const pStyle = getPriorityStyle(log.prioridad);
              return (
                <tr key={log.id} style={styles.tr}>
                  <td style={styles.td}>{log.fecha?.toDate().toLocaleString('es-CL')}</td>
                  <td style={styles.td}>
                    <div style={{fontWeight:'700'}}>{log.usuario.nombre}</div>
                    <div style={{fontSize:'12px', color:'#64748b'}}>{log.usuario.correo}</div>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.accionTag}>{log.accion}</span>
                  </td>
                  <td style={styles.td}>{log.detalle}</td>
                  <td style={styles.td}>
                    <span style={{...styles.badge, color: pStyle.color, backgroundColor: pStyle.bg}}>
                      {pStyle.icon} <span style={{marginLeft:'5px'}}>{log.prioridad}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {logsFiltrados.length === 0 && (
          <div style={styles.empty}><FaHistory size={40} /><p>No se encontraron registros de auditoría.</p></div>
        )}
      </div>
    </div>
  );
};

const styles: any = {
  container: { padding: '40px 20px', backgroundColor: '#f8fafc', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  header: { maxWidth: '1200px', margin: '0 auto 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '20px' },
  backBtn: { backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '12px', borderRadius: '12px', cursor: 'pointer', color: '#003366' },
  title: { fontSize: '26px', margin: 0, color: '#0f172a', fontWeight: '800' },
  subtitle: { margin: '5px 0 0 0', color: '#64748b' },
  pdfBtn: { backgroundColor: '#ef4444', color: '#fff', border: 'none', padding: '12px 24px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' },
  filterBar: { maxWidth: '1200px', margin: '0 auto 20px', backgroundColor: '#fff', padding: '12px 20px', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '15px', border: '1px solid #e2e8f0' },
  input: { border: 'none', outline: 'none', width: '100%', fontSize: '15px' },
  tableWrapper: { maxWidth: '1200px', margin: '0 auto', backgroundColor: '#fff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '18px', backgroundColor: '#003366', color: '#fff', fontSize: '14px', fontWeight: '600' },
  td: { padding: '18px', fontSize: '14px', borderBottom: '1px solid #f1f5f9', color: '#1e293b' },
  tr: { transition: '0.2s' },
  badge: { padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center' },
  empty: { textAlign: 'center', padding: '50px', color: '#94a3b8' }
};

export default LogAuditoria;