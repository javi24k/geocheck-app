import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCalendarAlt, FaClock, FaMapMarkerAlt } from 'react-icons/fa';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { auth } from '../services/firebaseConfig'; 
import { onAuthStateChanged } from 'firebase/auth';

const HorarioSemanal: React.FC = () => {
  const navigate = useNavigate();
  const db = getFirestore();
  const [horario, setHorario] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. BLOQUES ACTUALIZADOS (DIURNO + VESPERTINO)
  // Se añaden los bloques para que la tabla sea capaz de renderizar las clases de la tarde/noche
  const bloquesInstitucionales = [
    "08:31 - 09:10", "09:11 - 09:50", "10:01 - 10:40", "10:41 - 11:20",
    "12:11 - 12:50", "13:01 - 13:40", "13:41 - 14:20", "14:31 - 15:10",
    "15:11 - 15:50", "16:01 - 16:40", "16:41 - 17:20", "17:31 - 18:10",
    "18:11 - 18:50",
    "19:01 - 19:40", "19:41 - 20:20", "20:31 - 21:10", "21:11 - 21:50", "21:51 - 22:30"
  ];

  const diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const normalizar = (texto: string) => {
    if (!texto) return "";
    return texto.replace(/\s+/g, '').replace(/^0/, '').replace(/-0/, '-').trim();
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        cargarDatos(user.uid);
      } else {
        navigate('/'); 
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  const cargarDatos = async (uid: string) => {
    try {
      const docRef = doc(db, "usuarios", uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setHorario(docSnap.data().horario || []);
      }
    } catch (error) {
      console.error("Error cargando el horario:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={styles.loading}>Cargando horario institucional...</div>;

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.titleContainer}>
          <div style={styles.iconBox}><FaCalendarAlt color="#fff" /></div>
          <h1 style={styles.title}>Horario Semanal</h1>
        </div>
        <button onClick={() => navigate(-1)} style={styles.backLink}>
          <FaArrowLeft size={14} /> Volver
        </button>
      </header>

      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.thFirst}><FaClock /> Bloque</th>
              {diasSemana.map(dia => (
                <th key={dia} style={styles.th}>{dia}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bloquesInstitucionales.map((bloqueFijo, idx) => (
              <tr key={idx}>
                <td style={styles.tdBloque}>{bloqueFijo}</td>
                {diasSemana.map(dia => {
                  const clase = horario.find(h => 
                    h.dia === dia && normalizar(h.bloque) === normalizar(bloqueFijo)
                  );

                  return (
                    <td key={dia} style={styles.td}>
                      {clase ? (
                        <div style={styles.claseContainer}>
                          <span style={styles.claseNombre}>{clase.asignatura}</span>
                          <span style={styles.claseSede}>
                            <FaMapMarkerAlt size={9} /> 
                            {clase.edificio === 'boulevard' ? 'Boulevard' : 'P. Vespucio'}
                          </span>
                          <div style={styles.salaTag}>
                             {clase.sala}
                          </div>
                        </div>
                      ) : (
                        <span style={styles.celdaVacia}>—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: { minHeight: '100vh', backgroundColor: '#f8fafc', padding: '15px', fontFamily: "'Inter', sans-serif" },
  header: { maxWidth: '1400px', margin: '0 auto 15px auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  titleContainer: { display: 'flex', alignItems: 'center', gap: '12px' },
  iconBox: { backgroundColor: '#003366', padding: '8px', borderRadius: '8px', display: 'flex' },
  title: { fontSize: '18px', fontWeight: '800', color: '#1e293b', margin: 0 },
  backLink: { background: '#fff', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '12px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '6px 12px', borderRadius: '10px' },
  tableWrapper: { maxWidth: '1400px', margin: '0 auto', backgroundColor: '#ffffff', borderRadius: '15px', overflowX: 'auto', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9' },
  table: { width: '100%', borderCollapse: 'separate', borderSpacing: 0, minWidth: '1000px' },
  thFirst: { backgroundColor: '#f8fafc', color: '#64748b', padding: '10px', borderBottom: '2px solid #e2e8f0', fontSize: '10px', fontWeight: 'bold', textAlign: 'center', position: 'sticky', left: 0, zIndex: 10 },
  th: { backgroundColor: '#f8fafc', color: '#003366', padding: '10px', fontSize: '11px', fontWeight: '700', borderBottom: '2px solid #e2e8f0', borderLeft: '1px solid #f1f5f9', textAlign: 'center' },
  tdBloque: { padding: '8px', fontWeight: '700', color: '#003366', backgroundColor: '#f8fafc', borderBottom: '1px solid #f1f5f9', textAlign: 'center', fontSize: '9px', position: 'sticky', left: 0, zIndex: 5 },
  td: { padding: '4px', borderBottom: '1px solid #f1f5f9', borderLeft: '1px solid #f1f5f9', textAlign: 'center', verticalAlign: 'middle' },
  claseContainer: { display: 'flex', flexDirection: 'column', gap: '2px', backgroundColor: '#eef2f7', padding: '6px', borderRadius: '6px', borderLeft: '3px solid #003366', textAlign: 'left' },
  claseNombre: { fontSize: '8px', fontWeight: '800', color: '#1e293b', lineHeight: '1', textTransform: 'uppercase' },
  claseSede: { fontSize: '7px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '2px' },
  salaTag: { fontSize: '7px', backgroundColor: '#003366', color: '#fff', padding: '1px 3px', borderRadius: '3px', alignSelf: 'flex-start', fontWeight: 'bold', marginTop: '1px' },
  celdaVacia: { color: '#e2e8f0', fontSize: '12px' },
  loading: { padding: '50px', textAlign: 'center', color: '#64748b' }
};

export default HorarioSemanal;