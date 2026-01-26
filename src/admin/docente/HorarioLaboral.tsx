import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../../services/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { FaArrowLeft, FaClock, FaChalkboard, FaArrowRight, FaVideo } from 'react-icons/fa';
import logo from '../../assets/logo.png';

const HorarioLaboral: React.FC = () => {
  const navigate = useNavigate();
  const [clasesHoy, setClasesHoy] = useState<any[]>([]);
  const [ahora, setAhora] = useState(new Date());

  // Actualizar la hora cada minuto para refrescar el estado de "En Curso"
  useEffect(() => {
    const timer = setInterval(() => setAhora(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const docRef = doc(db, 'usuarios', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
          const hoy = dias[new Date().getDay()]; 
          
          let filtrado = (data.horario || []).filter((h: any) => h.dia === hoy);

          // Ordenamiento: La clase en curso siempre va al principio
          filtrado.sort((a: any, b: any) => {
            const esACurrent = estaEnCurso(a.bloque);
            const esBCurrent = estaEnCurso(b.bloque);
            if (esACurrent && !esBCurrent) return -1;
            if (!esACurrent && esBCurrent) return 1;
            return a.bloque.localeCompare(b.bloque);
          });

          setClasesHoy(filtrado);
        }
      }
    });
    return () => unsubscribe();
  }, [ahora]); 

  const estaEnCurso = (bloque: string) => {
    try {
      const [inicio, fin] = bloque.split(' - ');
      const [hIni, mIni] = inicio.split(':').map(Number);
      const [hFin, mFin] = fin.split(':').map(Number);

      const totalMinActual = ahora.getHours() * 60 + ahora.getMinutes();
      const totalMinIni = hIni * 60 + mIni;
      const totalMinFin = hFin * 60 + mFin;

      return totalMinActual >= totalMinIni && totalMinActual <= totalMinFin;
    } catch (e) {
      return false;
    }
  };

  return (
    <div style={styles.container}>
      <button onClick={() => navigate('/docente/home')} style={styles.backBtn}>
        <FaArrowLeft /> Volver al Menú
      </button>
      
      <div style={styles.header}>
        <img src={logo} alt="GeoCheck" style={{width: '150px'}} />
        <h1 style={styles.title}>Horario Laboral</h1>
        <p style={styles.date}>
          <FaClock /> {ahora.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      <section style={styles.section}>
        <h3 style={styles.sectionTitle}>Mi Agenda de Hoy</h3>
        {clasesHoy.length > 0 ? (
          clasesHoy.map((clase, index) => {
            const enCurso = estaEnCurso(clase.bloque);
            return (
              <div 
                key={index} 
                style={{
                  ...styles.claseCard, 
                  border: enCurso ? '2px solid #28a745' : '1px solid #e2e8f0',
                  boxShadow: enCurso ? '0 4px 15px rgba(40, 167, 69, 0.15)' : '0 2px 10px rgba(0,0,0,0.02)'
                }}
              >
                <div style={styles.claseInfo}>
                  <div style={{display: 'flex', gap: '8px', alignItems: 'center'}}>
                    <span style={{
                      ...styles.bloqueBadge, 
                      backgroundColor: enCurso ? '#28a745' : '#003366'
                    }}>
                      {clase.bloque}
                    </span>
                    {enCurso && (
                      <span style={styles.liveBadge}>
                        <FaVideo /> EN CURSO
                      </span>
                    )}
                  </div>
                  <h4 style={styles.claseNombre}>{clase.asignatura}</h4>
                  <p style={styles.claseSala}><FaChalkboard /> Sala: {clase.sala}</p>
                </div>
                <button 
                  onClick={() => navigate('/docente/asistencia', { 
                    state: { sala: clase.sala, bloque: clase.bloque, asignatura: clase.asignatura } 
                  })}
                  style={{
                    ...styles.btnMonitor,
                    backgroundColor: enCurso ? '#28a745' : '#64748b'
                  }}
                >
                  {enCurso ? 'Monitorear ahora' : 'Ver Detalles'} <FaArrowRight />
                </button>
              </div>
            );
          })
        ) : (
          <div style={styles.noClases}>
            <p>No tienes clases programadas para hoy.</p>
          </div>
        )}
      </section>
    </div>
  );
};

const styles: any = {
  container: { padding: '40px 20px', maxWidth: '900px', margin: '0 auto', fontFamily: "'Inter', sans-serif", backgroundColor: '#fff', minHeight: '100vh' },
  backBtn: { background: 'none', border: 'none', color: '#003366', cursor: 'pointer', fontWeight: 'bold', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px' },
  header: { textAlign: 'center', marginBottom: '40px' },
  title: { color: '#003366', fontSize: '36px', fontWeight: '900', margin: '10px 0 0 0' },
  date: { color: '#64748b', fontSize: '18px', textTransform: 'capitalize', marginTop: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' },
  section: { marginBottom: '40px' },
  sectionTitle: { color: '#003366', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px', marginBottom: '20px', fontWeight: 'bold', fontSize: '20px' },
  claseCard: { backgroundColor: '#f8fafc', borderRadius: '20px', padding: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', transition: 'all 0.3s ease' },
  bloqueBadge: { color: '#fff', padding: '4px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold' },
  liveBadge: { backgroundColor: '#ff4757', color: '#fff', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '5px' },
  claseNombre: { fontSize: '20px', fontWeight: '800', color: '#1e293b', margin: '10px 0 5px 0' },
  claseSala: { margin: 0, color: '#64748b', display: 'flex', alignItems: 'center', gap: '5px' },
  btnMonitor: { color: '#fff', border: 'none', padding: '12px 25px', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px', transition: '0.3s' },
  noClases: { textAlign: 'center', padding: '40px', backgroundColor: '#f8fafc', borderRadius: '20px', color: '#64748b', border: '1px dashed #cbd5e1' }
};

export default HorarioLaboral;