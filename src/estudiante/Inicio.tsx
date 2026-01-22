import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUserCircle, FaSignOutAlt, FaBook, FaMapMarkerAlt, FaClock } from 'react-icons/fa';
import { getFirestore, doc, getDoc, onSnapshot, type Unsubscribe } from 'firebase/firestore';

interface InicioProps {
  usuario: any;
  onLogout: () => Promise<void>;
}

const Inicio: React.FC<InicioProps> = ({ usuario, onLogout }) => {
  const navigate = useNavigate();
  const db = getFirestore();
  const [datosEstudiante, setDatosEstudiante] = useState<any>(null);
  const [ahora, setAhora] = useState(new Date());
  const [estadosSalas, setEstadosSalas] = useState<{ [key: string]: string }>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const diaHoy = dias[ahora.getDay()];

  const esBloqueActual = (bloque: string) => {
    try {
      const [inicio, fin] = bloque.split(' - ');
      const [hInicio, mInicio] = inicio.split(':').map(Number);
      const [hFin, mFin] = fin.split(':').map(Number);
      const ahoraTotal = ahora.getHours() * 60 + ahora.getMinutes();
      return ahoraTotal >= (hInicio * 60 + mInicio) && ahoraTotal <= (hFin * 60 + mFin);
    } catch { return false; }
  };

  const clasesHoy = datosEstudiante?.horario
    ?.filter((h: any) => h.dia === diaHoy)
    .sort((a: any, b: any) => {
      const aVigente = esBloqueActual(a.bloque);
      const bVigente = esBloqueActual(b.bloque);
      if (aVigente && !bVigente) return -1;
      if (!aVigente && bVigente) return 1;
      return a.bloque.localeCompare(b.bloque);
    }) || [];

  useEffect(() => {
    const timer = setInterval(() => setAhora(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const cargarDatos = async () => {
      if (usuario?.uid) {
        const docRef = doc(db, "usuarios", usuario.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          // IMPORTANTE: Guardamos el UID aquí para el Dashboard
          setDatosEstudiante({ ...docSnap.data(), uid: usuario.uid });
        }
      }
    };
    cargarDatos();
  }, [usuario, db]);

  useEffect(() => {
    if (clasesHoy.length > 0) {
      const unsubscribers: Unsubscribe[] = clasesHoy.map((clase: any) => {
        return onSnapshot(doc(db, "salas", clase.sala), (docSnap) => {
          if (docSnap.exists()) {
            setEstadosSalas(prev => ({ ...prev, [clase.sala]: docSnap.data().estado }));
          }
        });
      });
      return () => unsubscribers.forEach((unsub) => unsub());
    }
  }, [datosEstudiante]);

  const handleLogoutClick = () => {
    onLogout();
    navigate('/login');
  };

  const nombreAMostrar = datosEstudiante 
    ? `${datosEstudiante.nombre} ${datosEstudiante.apellidoPaterno}` 
    : "Cargando...";

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div style={styles.logo}>GeoCheck</div>
        <button onClick={() => navigate('/perfil')} style={styles.iconBtn}>
          <FaUserCircle size={35} color="#003366" />
        </button>
      </nav>

      <main style={styles.main}>
        <div style={styles.welcomeSection}>
          <h1 style={styles.greeting}>¡Hola {nombreAMostrar}!</h1>
          <p style={styles.subtext}>{diaHoy}, {ahora.toLocaleDateString()}</p>
        </div>

        <section style={styles.section}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>Clases de hoy</h2>
            <button onClick={() => navigate('/horario')} style={styles.linkVerTodo}>Ver horario completo</button>
          </div>

          <div ref={scrollRef} style={styles.horizontalScroll}>
            {clasesHoy.length > 0 ? (
              clasesHoy.map((clase: any, index: number) => {
                const vigente = esBloqueActual(clase.bloque);
                const enMantencion = estadosSalas[clase.sala] === 'mantenimiento';
                const colorCard = enMantencion ? '#28a745' : (vigente ? '#00c3ff' : '#003366');

                return (
                  <div 
                    key={index} 
                    onClick={() => navigate('/dashboard-estudiante', { 
                        state: { 
                            claseSeleccionada: clase, 
                            usuario: datosEstudiante // Pasamos todo el objeto corregido
                        } 
                    })}
                    style={{
                      ...styles.classCard,
                      borderColor: colorCard,
                      boxShadow: vigente ? `0 12px 24px ${colorCard}44` : '0 8px 20px rgba(0,0,0,0.05)',
                      transform: vigente ? 'scale(1.02)' : 'scale(1)',
                      borderLeft: `6px solid ${colorCard}`,
                    }}
                  >
                    <div style={styles.cardHeader}>
                      <FaClock size={14} color={colorCard} />
                      <span style={{...styles.bloqueTexto, color: colorCard}}>
                        {clase.bloque} {vigente && "(Ahora)"}
                      </span>
                    </div>
                    <h3 style={styles.className}>{clase.asignatura}</h3>
                    <p style={styles.classSigla}>{clase.sigla}</p>
                    <div style={styles.classFooter}>
                      <FaMapMarkerAlt size={14} color="#003366" />
                      <span style={styles.salaTexto}>{clase.sala}</span>
                    </div>
                    {vigente && !enMantencion && <div style={styles.badgeEnVivo}>En curso</div>}
                  </div>
                );
              })
            ) : (
              <div style={styles.noClassesCard}><p style={styles.noClassesText}>No tienes clases hoy</p></div>
            )}
          </div>
        </section>

        <div style={styles.infoGrid}>
          <div style={styles.infoCard}>
            <FaBook color="#003366" size={20} />
            <span style={styles.infoText}>{datosEstudiante?.carrera || 'Cargando...'}</span>
          </div>
        </div>

        <button style={styles.quickLogout} onClick={handleLogoutClick}>
          <FaSignOutAlt /> Cerrar Sesión
        </button>
      </main>
    </div>
  );
};

const styles: any = {
    container: { minHeight: '100vh', backgroundColor: '#f4f7f9', fontFamily: "'Segoe UI', sans-serif" },
    navbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 25px', backgroundColor: '#fff', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' },
    logo: { fontSize: '22px', fontWeight: 'bold', color: '#003366' },
    iconBtn: { background: 'none', border: 'none', cursor: 'pointer' },
    main: { padding: '20px', maxWidth: '600px', margin: '0 auto' },
    welcomeSection: { marginBottom: '30px' },
    greeting: { fontSize: '26px', color: '#003366', margin: 0, fontWeight: 'bold' },
    subtext: { color: '#666', fontSize: '14px', marginTop: '5px' },
    section: { marginBottom: '35px' },
    sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' },
    sectionTitle: { fontSize: '18px', color: '#1e293b', margin: 0, fontWeight: '700' },
    linkVerTodo: { background: 'none', border: 'none', color: '#888', fontSize: '13px', textDecoration: 'underline', cursor: 'pointer' },
    horizontalScroll: { display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '20px', scrollbarWidth: 'none' },
    classCard: { position: 'relative', minWidth: '260px', backgroundColor: '#fff', padding: '20px', borderRadius: '20px', transition: 'all 0.3s ease', cursor: 'pointer' },
    badgeEnVivo: { position: 'absolute', top: '15px', right: '15px', backgroundColor: '#00c3ff', color: 'white', fontSize: '10px', padding: '4px 10px', borderRadius: '20px', fontWeight: 'bold' },
    cardHeader: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' },
    bloqueTexto: { fontSize: '13px', fontWeight: 'bold' },
    className: { fontSize: '16px', color: '#003366', margin: '0 0 5px 0', fontWeight: 'bold' },
    classSigla: { fontSize: '12px', color: '#94a3b8', marginBottom: '15px' },
    classFooter: { display: 'flex', alignItems: 'center', gap: '8px' },
    salaTexto: { fontSize: '13px', color: '#64748b' },
    infoGrid: { display: 'grid', gridTemplateColumns: '1fr', gap: '12px', marginBottom: '30px' },
    infoCard: { display: 'flex', alignItems: 'center', gap: '15px', padding: '18px', backgroundColor: '#fff', borderRadius: '18px' },
    infoText: { fontSize: '14px', color: '#1e293b', fontWeight: '600' },
    quickLogout: { display: 'flex', alignItems: 'center', gap: '10px', margin: '20px auto 0', padding: '12px 28px', border: '1.5px solid #ef4444', color: '#ef4444', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' },
    noClassesCard: { width: '100%', padding: '30px', backgroundColor: '#fff', borderRadius: '20px', textAlign: 'center', border: '1px dashed #cbd5e1' },
    noClassesText: { color: '#94a3b8', fontStyle: 'italic' }
};

export default Inicio;