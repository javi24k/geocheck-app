import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebaseConfig';
import { 
  FaArrowLeft, FaCheckCircle,
  FaChartLine, FaMicrochip, 
} from 'react-icons/fa';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';

const AdminReports: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [sedeSeleccionada, setSedeSeleccionada] = useState('Todas');
  
  const [totalBeacons, setTotalBeacons] = useState(0);
  const [chartData, setChartData] = useState<any[]>([]);
  const [stats, setStats] = useState({ tasaPresente: 0 });

  const fetchData = async () => {
    setLoading(true);
    try {
      const snapSalas = await getDocs(collection(db, 'salas'));
      const salasData = snapSalas.docs.map(d => ({ id: d.id, ...d.data() } as any));
      
      const filtradas = sedeSeleccionada === 'Todas' 
        ? salasData 
        : salasData.filter((s: any) => s.sede?.toLowerCase() === sedeSeleccionada.toLowerCase());

      setTotalBeacons(filtradas.length);

      // Conteo de estados basado en tu BD
      const countOp = filtradas.filter((s: any) => s.estado === 'Activo').length;
      const countMant = filtradas.filter((s: any) => s.estado === 'mantenimiento').length;
      const countNoOp = filtradas.filter((s: any) => s.estado === 'Inactivo').length;

      setChartData([
        { name: 'Operativos', value: countOp, color: '#10B981' },
        { name: 'Mantenimiento', value: countMant, color: '#FACC15' },
        { name: 'Fuera de Línea', value: countNoOp, color: '#EF4444' }
      ]);

      setStats({ tasaPresente: Math.round((countOp / (filtradas.length || 1)) * 100) });
    } catch (e) { 
      console.error("Error cargando métricas:", e); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { fetchData(); }, [sedeSeleccionada]);

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.headerTitleGroup}>
          <button onClick={() => navigate('/admin/home')} style={styles.backBtn}><FaArrowLeft /></button>
          <h1 style={styles.title}>Centro de Inteligencia</h1>
        </div>
        <div style={styles.headerActions}>
          <select value={sedeSeleccionada} onChange={(e) => setSedeSeleccionada(e.target.value)} style={styles.glassSelect}>
            <option value="Todas">Métricas Globales</option>
            <option value="vespucio">Sede Plaza Vespucio</option>
            <option value="boulevard">Sede Boulevard</option>
          </select>
        </div>
      </header>

      {loading ? ( <div style={styles.loader}>Consolidando infraestructura...</div> ) : (
        <div style={styles.contentWrapper}>
          <div style={styles.kpiGrid}>
            <div style={{...styles.kpiCard, borderLeft: '6px solid #003366'}}>
              <div style={styles.kpiIconBox}><FaMicrochip color="#003366" /></div>
              <div><b>{totalBeacons}</b><p>Hardware en Red</p></div>
            </div>
            <div style={{...styles.kpiCard, borderLeft: '6px solid #10B981'}}>
              <div style={styles.kpiIconBox}><FaCheckCircle color="#10B981" /></div>
              <div><b>{stats.tasaPresente}%</b><p>Disponibilidad</p></div>
            </div>
          </div>

          <section style={styles.centeredChartSection}>
            <h3 style={styles.sectionTitle}><FaChartLine /> Estado de Dispositivos</h3>
            
            {/* Contenedor con altura fija para evitar error de ancho -1 en consola */}
            <div style={styles.chartWrapper}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie 
                    data={chartData} 
                    innerRadius={75} 
                    outerRadius={100} 
                    paddingAngle={8} 
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => ( 
                      <Cell key={index} fill={entry.color} stroke="none" /> 
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div style={styles.legendCustom}>
               <div style={styles.legendItem}><span style={{...styles.dot, backgroundColor: '#10B981'}}></span> Operativos</div>
               <div style={styles.legendItem}><span style={{...styles.dot, backgroundColor: '#FACC15'}}></span> Mantenimiento</div>
               <div style={styles.legendItem}><span style={{...styles.dot, backgroundColor: '#EF4444'}}></span> Fuera de Línea</div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

const styles: any = {
  container: { padding: '40px', backgroundColor: '#F8FAFC', minHeight: '100vh', fontFamily: 'Inter, sans-serif' },
  contentWrapper: { maxWidth: '900px', margin: '0 auto' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' },
  headerTitleGroup: { display: 'flex', alignItems: 'center', gap: '20px' },
  backBtn: { backgroundColor: '#FFF', border: '1px solid #E2E8F0', padding: '12px', borderRadius: '50%', cursor: 'pointer', display: 'flex' },
  title: { fontSize: '26px', fontWeight: '900', color: '#003366' },
  headerActions: { display: 'flex', gap: '15px' },
  glassSelect: { padding: '10px 20px', borderRadius: '12px', border: '1px solid #E2E8F0', backgroundColor: '#FFF', fontWeight: '700', color: '#003366' },
  kpiGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '25px', marginBottom: '30px' },
  kpiCard: { backgroundColor: '#FFF', padding: '25px', borderRadius: '20px', display: 'flex', gap: '20px', alignItems: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.02)' },
  kpiIconBox: { backgroundColor: '#F1F5F9', padding: '15px', borderRadius: '15px' },
  centeredChartSection: { backgroundColor: '#FFF', padding: '40px', borderRadius: '30px', border: '1px solid #F1F5F9', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  chartWrapper: { width: '100%', height: '320px', maxWidth: '450px' },
  sectionTitle: { fontSize: '17px', color: '#1E293B', marginBottom: '25px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '800', alignSelf: 'flex-start' },
  legendCustom: { display: 'flex', justifyContent: 'center', gap: '30px', marginTop: '20px', fontSize: '13px', fontWeight: '600', color: '#64748B' },
  legendItem: { display: 'flex', alignItems: 'center', gap: '8px' },
  dot: { width: '12px', height: '12px', borderRadius: '50%' },
  loader: { textAlign: 'center', padding: '100px', fontWeight: '700', color: '#003366' }
};

export default AdminReports;