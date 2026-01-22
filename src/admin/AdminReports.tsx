import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { 
  FaUsers, 
  FaFilePdf, 
  FaShieldAlt, 
  FaArrowLeft, 
  FaCheckCircle, 
  FaExclamationTriangle 
} from 'react-icons/fa';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useNavigate } from 'react-router-dom';

// Interfaces estandarizadas
interface BeaconData {
  id: string; sala: string; piso: string; sede: string; current_rssi: number; battery_report: number;
}

interface LogData {
  id: string; usuarioEmail: string; accion: string; prioridad: string; fecha: Timestamp;
}

interface CategoriaResumen {
  nombre: string;
  cantidad: number;
  color: string;
}

const AdminReports: React.FC = () => {
  const [sedeSeleccionada, setSedeSeleccionada] = useState('Todas');
  const [resumenCategorias, setResumenCategorias] = useState<CategoriaResumen[]>([]);
  const [beaconsInestables, setBeaconsInestables] = useState<BeaconData[]>([]);
  const [stats, setStats] = useState({ totalAsistencias: 0, tasaPresente: 0, totalLogs: 0 });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Cargar y Categorizar Logs (Sin usar 'limit' para tener el conteo total)
      const qLogs = query(collection(db, 'logs_auditoria'), orderBy('fecha', 'desc'));
      const snapLogs = await getDocs(qLogs);
      const logsRaw = snapLogs.docs.map(doc => ({ id: doc.id, ...doc.data() } as LogData));

      const conteo: { [key: string]: number } = {};
      logsRaw.forEach(log => {
        let cat = "Sistema / Otros";
        const msg = log.accion.toLowerCase();
        if (msg.includes("detección") || msg.includes("beacon") || msg.includes("proximidad")) cat = "Proximidad (Auto)";
        else if (msg.includes("manual") || msg.includes("docente")) cat = "Gestión Manual";
        else if (msg.includes("error") || msg.includes("falla") || msg.includes("inestable")) cat = "Alertas de Red";
        
        conteo[cat] = (conteo[cat] || 0) + 1;
      });

      const categoriasProcesadas = Object.keys(conteo).map(key => ({
        nombre: key,
        cantidad: conteo[key],
        color: key.includes("Auto") ? "#10B981" : key.includes("Manual") ? "#3B82F6" : "#EF4444"
      })).sort((a, b) => b.cantidad - a.cantidad);

      setResumenCategorias(categoriasProcesadas);

      // 2. Cargar Beacons Críticos
      const snapBeacons = await getDocs(collection(db, 'beacons_status'));
      const beaconsTemp = snapBeacons.docs
        .map(doc => ({ ...doc.data(), id: doc.id } as BeaconData))
        .filter(b => (sedeSeleccionada === 'Todas' || b.sede === sedeSeleccionada) && 
                     (b.current_rssi < -85 || b.battery_report < 20));
      setBeaconsInestables(beaconsTemp);

      // 3. Estadísticas de hoy
      const hoy = new Date(); 
      hoy.setHours(0,0,0,0);
      const qAsis = query(collection(db, 'asistencias'), where('fecha', '>=', Timestamp.fromDate(hoy)));
      const snapAsis = await getDocs(qAsis);
      
      setStats({
        totalAsistencias: snapAsis.size,
        totalLogs: logsRaw.length,
        tasaPresente: snapAsis.size > 0 ? Math.round((snapAsis.docs.filter(d => d.data().estado === 'Presente').length / snapAsis.size) * 100) : 0
      });

    } catch (error) { 
      console.error("Error en reportes:", error); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { 
    fetchData(); 
  }, [sedeSeleccionada]);

  const exportarPDF = () => {
    const doc = new jsPDF();
    doc.setFillColor(0, 51, 102); 
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(255, 255, 255); 
    doc.setFontSize(18); 
    doc.text("GEOCHECK - INFORME ESTRATÉGICO", 14, 20);
    
    doc.setTextColor(0, 0, 0); 
    doc.setFontSize(10);
    doc.text(`Sede: ${sedeSeleccionada} | Registros Totales: ${stats.totalLogs}`, 14, 40);

    autoTable(doc, {
      startY: 50,
      head: [['Categoría de Auditoría', 'Registros']],
      body: resumenCategorias.map(c => [c.nombre, c.cantidad]),
      headStyles: { fillColor: [0, 51, 102] }
    });

    doc.save(`Reporte_GeoCheck_${sedeSeleccionada}.pdf`);
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
          <button onClick={() => navigate('/admin/home')} style={styles.backArrowBtn}><FaArrowLeft /></button>
          <h1 style={styles.title}>Centro de Reportes</h1>
        </div>
        <div style={styles.actions}>
          <select value={sedeSeleccionada} onChange={(e) => setSedeSeleccionada(e.target.value)} style={styles.select}>
            <option value="Todas">Todas las Sedes</option>
            <option value="Plaza Vespucio">Plaza Vespucio</option>
            <option value="Boulevard">Boulevard</option>
          </select>
          <button onClick={exportarPDF} style={styles.btnPdf}><FaFilePdf /> Exportar PDF</button>
        </div>
      </header>

      {loading ? (
        <div style={styles.loader}>Sincronizando registros de red...</div>
      ) : (
        <>
          <div style={styles.kpiGrid}>
            <div style={styles.kpiCard}>
              <FaUsers size={22} color="#003366"/> 
              <div><b>{stats.totalLogs}</b><p>Logs Totales</p></div>
            </div>
            <div style={styles.kpiCard}>
              <FaCheckCircle size={22} color="#10B981"/> 
              <div><b>{stats.tasaPresente}%</b><p>Eficacia Proximidad</p></div>
            </div>
          </div>

          <div style={styles.gridContainer}>
            <section style={styles.section}>
              <h3><FaShieldAlt /> Resumen de Auditoría</h3>
              <div style={{marginTop: '15px'}}>
                {resumenCategorias.map((cat, i) => (
                  <div key={i} style={styles.categoryRow}>
                    <div style={{...styles.categoryDot, backgroundColor: cat.color}}></div>
                    <span style={{flex: 1, fontWeight: '500'}}>{cat.nombre}</span>
                    <b style={{color: '#003366'}}>{cat.cantidad} registros</b>
                  </div>
                ))}
              </div>
            </section>

            <section style={styles.section}>
              <h3><FaExclamationTriangle /> Hardware Crítico</h3>
              <table style={styles.table}>
                <thead>
                  <tr style={{textAlign: 'left', borderBottom: '2px solid #eee'}}>
                    <th style={{padding: '10px 0'}}>Sala</th>
                    <th>RSSI</th>
                    <th>Batería</th>
                  </tr>
                </thead>
                <tbody>
                  {beaconsInestables.map(b => (
                    <tr key={b.id} style={{borderBottom: '1px solid #f9f9f9'}}>
                      <td style={{padding: '12px 0'}}>{b.sala}</td>
                      <td style={{color: b.current_rssi < -90 ? '#ef4444' : '#f59e0b'}}>{b.current_rssi} dBm</td>
                      <td style={{fontWeight: 'bold'}}>{b.battery_report}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {beaconsInestables.length === 0 && <p style={{color: '#666', marginTop: '15px'}}>No hay alertas de hardware.</p>}
            </section>
          </div>
        </>
      )}
    </div>
  );
};

const styles: any = {
  container: { padding: '30px', backgroundColor: '#f1f5f9', minHeight: '100vh', fontFamily: 'sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' },
  title: { color: '#003366', margin: 0, fontSize: '24px' },
  backArrowBtn: { border: '1px solid #ddd', background: '#fff', padding: '10px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center' },
  actions: { display: 'flex', gap: '15px' },
  select: { padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontWeight: 'bold', outline: 'none' },
  btnPdf: { backgroundColor: '#D84310', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' },
  kpiGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' },
  kpiCard: { backgroundColor: '#fff', padding: '20px', borderRadius: '15px', display: 'flex', gap: '15px', alignItems: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' },
  gridContainer: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '25px' },
  section: { backgroundColor: '#fff', padding: '20px', borderRadius: '20px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' },
  categoryRow: { display: 'flex', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #f1f5f9' },
  categoryDot: { width: '10px', height: '10px', borderRadius: '50%', marginRight: '12px' },
  table: { width: '100%', borderCollapse: 'collapse', marginTop: '10px' },
  loader: { textAlign: 'center', padding: '50px', color: '#003366', fontWeight: 'bold' }
};

export default AdminReports;