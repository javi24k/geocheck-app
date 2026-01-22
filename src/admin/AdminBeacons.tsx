import React, { useState, useEffect } from 'react';
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  addDoc, 
  setDoc, 
  deleteDoc, 
  serverTimestamp 
} from 'firebase/firestore'; 

import { 
  FaArrowLeft, FaExchangeAlt,  
  FaCheckCircle, FaTools, FaBuilding, 
  FaLayerGroup, FaChevronLeft, FaSave, FaClock, FaPlus, FaTrash, FaBluetooth, FaInfoCircle
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { getAuth } from 'firebase/auth';
import { db } from '../services/firebaseConfig'; 

import imgVespucio from '../assets/plaza-vespucio.jpg';
import imgBoulevard from '../assets/boulevard.jpg';
import logoImg from '../assets/logo.png'; 

import { type PrioridadLog } from '../constants/beacons.constants';

const AdminBeacons: React.FC = () => {
  const navigate = useNavigate();
  const auth = getAuth();
  const currentUser = auth.currentUser;

  const [sedeSel, setSedeSel] = useState<'vespucio' | 'boulevard' | ''>('');
  const [pisoSel, setPisoSel] = useState<number | null>(null);
  const [horariosData, setHorariosData] = useState<any[]>([]);
  const [editando, setEditando] = useState<string | null>(null);
  const [nuevoID, setNuevoID] = useState('');
  const [horaActual, setHoraActual] = useState(new Date());
  const [mostrarForm, setMostrarForm] = useState(false);
  const [cargando, setCargando] = useState(false);

  // MODIFICACIÓN: UUID MAESTRO POR DEFECTO
  const [nuevaSala, setNuevaSala] = useState({ 
    nombre: '', 
    bleName: '', 
    uuid: 'D0CAE123123D0AE45645600000000000', 
    major: '', 
    minor: '' 
  });

  const infraestructura: any = {
    vespucio: { nombre: "Sede Plaza Vespucio", img: imgVespucio, pisos: [1, 5, 6, 7] },
    boulevard: { nombre: "Sede Boulevard", img: imgBoulevard, pisos: [2, 3] }
  };

  useEffect(() => {
    const timer = setInterval(() => setHoraActual(new Date()), 60000);
    cargarDatos();
    return () => clearInterval(timer);
  }, []);

  const cargarDatos = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "horarios"));
      setHorariosData(querySnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
  };

  const registrarAuditoria = async (accion: string, salaInfo: any, nivelLog: PrioridadLog) => {
    try {
      if (!currentUser) return;
      const sedeLimpia = sedeSel ? infraestructura[sedeSel].nombre.replace("Sede ", "") : "";
      await addDoc(collection(db, "auditoria"), {
        fechaHora: serverTimestamp(),
        administrador: currentUser.uid,
        accion: accion,
        detalle: `Sala ${salaInfo?.sala} (BLE: ${salaInfo?.idBeacon}) - ${accion} en Piso ${pisoSel} de ${sedeLimpia}`,
        prioridad: nivelLog,
        nivel: nivelLog 
      });
    } catch (e) { console.error("Error en auditoría:", e); }
  };
  
  const seleccionarSede = (key: 'vespucio' | 'boulevard') => {
    setCargando(true);
    setNuevaSala(prev => ({ ...prev, major: key === 'vespucio' ? '1' : '2' }));
    setTimeout(() => {
      setSedeSel(key);
      setCargando(false);
    }, 800);
  };

  const estaEnClase = (inicio: string, fin: string) => {
    if (!inicio || !fin) return false;
    const ahora = horaActual.getHours() * 60 + horaActual.getMinutes();
    const [hIni, mIni] = inicio.split(':').map(Number);
    const [hFin, mFin] = fin.split(':').map(Number);
    return ahora >= (hIni * 60 + mIni) && ahora <= (hFin * 60 + mFin);
  };

  const gestionarMantencion = async (item: any) => {
    try {
      const docRef = doc(db, "horarios", item.id);
      const nuevoEstado = item.estadoBeacon === 'mantenimiento' ? 'Activo' : 'mantenimiento';
      await updateDoc(docRef, { estadoBeacon: nuevoEstado });
      await registrarAuditoria("Cambio de Estado", item, "Advertencia");
      cargarDatos();
    } catch (e) { alert("Error al actualizar estado"); }
  };

  const crearSalaManual = async () => {
    if (!nuevaSala.nombre || !nuevaSala.bleName || !nuevaSala.major || !nuevaSala.minor) {
      alert("Error: Complete todos los campos técnicos del Beacon.");
      return;
    }

    try {
      const dataHorario = {
        sala: nuevaSala.nombre,
        idBeacon: nuevaSala.bleName,
        sede: sedeSel,
        piso: pisoSel,
        estadoBeacon: 'Activo',
        inicio: '08:30',
        fin: '22:30',
        configTecnica: { 
          uuid: nuevaSala.uuid.trim().toUpperCase(),
          major: parseInt(nuevaSala.major),
          minor: parseInt(nuevaSala.minor),
          bleName: nuevaSala.bleName,
          umbral: -85 
        }
      };

      await addDoc(collection(db, "horarios"), dataHorario);
      await setDoc(doc(db, "salas", nuevaSala.nombre), {
        nombre: nuevaSala.nombre,
        sede: sedeSel,
        beacon: dataHorario.configTecnica,
        estado: 'Activo',
        actualizado: serverTimestamp()
      });

      await registrarAuditoria("Creación Sala/Beacon", dataHorario, "General");
      // RESET FORM CON UUID MAESTRO
      setNuevaSala({ nombre: '', bleName: '', uuid: 'D0CAE123123D0AE45645600000000000', major: sedeSel === 'vespucio' ? '1' : '2', minor: '' });
      setMostrarForm(false);
      cargarDatos();
      alert("✅ Dispositivo vinculado con éxito.");
    } catch (e) { console.error(e); }
  };

  const vincularBeacon = async (id: string) => {
    if (!nuevoID.trim()) return;
    const item = horariosData.find(h => h.id === id);
    try {
      await updateDoc(doc(db, "horarios", id), { idBeacon: nuevoID });
      await setDoc(doc(db, "salas", item.sala), { 
        beacon: { ...item.configTecnica, bleName: nuevoID } 
      }, { merge: true });
      
      await registrarAuditoria("Actualización ID Beacon", item, "Prioritario");
      setEditando(null); setNuevoID(''); cargarDatos();
    } catch (e) { console.error(e); }
  };

  const eliminarSalaConValidacion = async (item: any) => {
    const confirm = window.prompt(`Para eliminar la sala ${item.sala}, escriba el BLE NAME (${item.idBeacon}):`);
    if (confirm === item.idBeacon) {
      await deleteDoc(doc(db, "horarios", item.id));
      await deleteDoc(doc(db, "salas", item.sala));
      await registrarAuditoria("Eliminación de Beacon", item, "Crítico");
      cargarDatos();
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button onClick={() => navigate('/admin/home')} style={styles.backArrowBtn}>
            <FaArrowLeft size={18} color="#003366" />
          </button>
          <h1 style={styles.title}>Gestión de Beacons Institucionales</h1>
        </div>
        <div style={styles.clockBox}>
          <FaClock /> {horaActual.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </header>

      <div style={styles.dividerLine}></div>

      {!sedeSel && (
        <div style={styles.mainView}>
          {cargando ? (
            <div style={styles.loadingWrapper}>
              <img src={logoImg} alt="Cargando" style={styles.logoLoader} />
              <h2 style={styles.loadingText}>Conectando con la Sede...</h2>
            </div>
          ) : (
            <div style={styles.gridSedesCentered}>
              {Object.keys(infraestructura).map((key) => (
                <div key={key} style={styles.sedeCardGrande} onClick={() => seleccionarSede(key as any)}>
                  <div style={{...styles.sedeImg, backgroundImage: `url(${infraestructura[key].img})`}}>
                    <div style={styles.buildingBadge}><FaBuilding /></div>
                  </div>
                  <div style={styles.sedeInfo}>
                    <h2 style={styles.sedeLabel}>{infraestructura[key].nombre}</h2>
                    <button style={styles.btnNav}>Configurar Infraestructura</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {sedeSel && !cargando && (
        <div style={styles.detailView}>
          <div style={styles.detailHeader}>
            <button onClick={() => {setSedeSel(''); setPisoSel(null);}} style={styles.btnBackMain}>
              <FaChevronLeft /> Volver al Mapa de Sedes
            </button>
            <h2 style={styles.titleSedeSelected}>{infraestructura[sedeSel].nombre}</h2>
          </div>

          <div style={styles.pisoActionRow}>
            <div style={styles.pisoGrid}>
              {infraestructura[sedeSel].pisos.map((n: number) => (
                <button key={n} 
                  style={{...styles.pisoBtn, backgroundColor: pisoSel === n ? '#003366' : '#FFF', color: pisoSel === n ? '#FFF' : '#333'}} 
                  onClick={() => { setPisoSel(n); setMostrarForm(false); }}>
                  <FaLayerGroup /> Piso {n}
                </button>
              ))}
            </div>
            {pisoSel && !mostrarForm && (
              <button onClick={() => setMostrarForm(true)} style={styles.btnAddCeleste}>
                <FaPlus /> Vincular Nuevo Beacon
              </button>
            )}
          </div>

          {pisoSel && mostrarForm && (
            <div style={styles.formPanel}>
              <div style={styles.formHeader}>
                <h3 style={styles.formTitle}>Configuración Técnica - Piso {pisoSel}</h3>
                <button onClick={() => setMostrarForm(false)} style={styles.btnCerrarForm}>X</button>
              </div>

              {/* NUEVO: BLOQUE DE INSTRUCCIONES */}
              <div style={styles.instructionCard}>
                <FaInfoCircle size={24} color="#3730a3" style={{ marginTop: '2px' }} />
                <div>
                  <h4 style={styles.instructionTitle}>Instrucciones de Vinculación</h4>
                  <p style={styles.instructionText}>
                    1. Use la app <b>DXSmart</b> para identificar el dispositivo.<br />
                    2. Verifique que el <b>UUID</b> coincida con el institucional indicado abajo.<br />
                    3. El <b>Major</b> identifica la sede: <b>1 (Plaza Vespucio)</b> o <b>2 (Boulevard)</b>.<br />                   
                    4. El <b>Minor</b> debe ser el identificador único de la sala.
                  </p>
                </div>
              </div>

              <div style={styles.formBody}>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'15px'}}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>N° de Sala</label>
                    <input style={styles.input} value={nuevaSala.nombre} onChange={e => setNuevaSala({...nuevaSala, nombre: e.target.value})} placeholder="Ej: 610" />
                  </div>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Nombre BLE (Hardware)</label>
                    <input style={styles.input} value={nuevaSala.bleName} onChange={e => setNuevaSala({...nuevaSala, bleName: e.target.value})} placeholder="Ej: CP-BEACON-01" />
                  </div>
                </div>

                <div style={styles.inputGroup}>
                  <label style={styles.label}>Proximity UUID (Institucional)</label>
                  <input style={styles.input} value={nuevaSala.uuid} onChange={e => setNuevaSala({...nuevaSala, uuid: e.target.value.toUpperCase()})} />
                </div>

                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'15px'}}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Major (Sede)</label>
                    <input style={styles.input} type="number" value={nuevaSala.major} onChange={e => setNuevaSala({...nuevaSala, major: e.target.value})} />
                  </div>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Minor (ID Sala)</label>
                    <input style={styles.input} type="number" value={nuevaSala.minor} onChange={e => setNuevaSala({...nuevaSala, minor: e.target.value})} />
                  </div>
                </div>

                <button onClick={crearSalaManual} style={styles.btnSaveFull}>
                  <FaSave /> Sincronizar Dispositivo
                </button>
              </div>
            </div>
          )}

          {pisoSel && (
            <div style={styles.salasGrid}>
              {horariosData
                .filter(h => h.sede === sedeSel && h.piso === pisoSel)
                .map((item) => {
                  const enCurso = estaEnClase(item.inicio, item.fin);
                  const esMantencion = item.estadoBeacon === 'mantenimiento';
                  return (
                    <div key={item.id} style={{...styles.salaCardGlow, borderColor: esMantencion ? '#fca5a5' : '#00AEEF'}}>
                      <div style={styles.salaHeader}>
                        <h3 style={styles.salaTitle}>Sala {item.sala}</h3>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          {enCurso && <span style={styles.tagLive}>CLASE ACTUAL</span>}
                          <div style={esMantencion ? styles.tagMaint : styles.tagActive}>{esMantencion ? 'EN REPARACIÓN' : 'OPERATIVO'}</div>
                          <button onClick={() => eliminarSalaConValidacion(item)} style={styles.btnDelete} title="Eliminar"><FaTrash/></button>
                        </div>
                      </div>

                      <div style={styles.idBox}>
                        <FaBluetooth size={12} color="#00AEEF" /> 
                        <span style={styles.idLabel}>BLE ID:</span>
                        {editando === item.id ? (
                          <input style={styles.inputEdit} value={nuevoID} onChange={e => setNuevoID(e.target.value)} autoFocus />
                        ) : (
                          <code style={styles.idCode}>{item.idBeacon || '---'}</code>
                        )}
                      </div>

                      <div style={{...styles.idBox, backgroundColor: '#f1f5f9'}}>
                        <FaTools size={12} color="#475569" />
                        <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>
                          M: {item.configTecnica?.major} | m: {item.configTecnica?.minor}
                        </span>
                      </div>

                      <div style={styles.actions}>
                        {editando === item.id ? (
                          <button onClick={() => vincularBeacon(item.id)} style={styles.btnSaveAction}><FaSave /> Guardar</button>
                        ) : (
                          <button onClick={() => {setEditando(item.id); setNuevoID(item.idBeacon);}} style={styles.btnEdit}><FaExchangeAlt /> Reemplazar</button>
                        )}
                        <button onClick={() => gestionarMantencion(item)} style={esMantencion ? styles.btnActivate : styles.btnMaint}>
                           {esMantencion ? 'Habilitar' : 'Mantención'}
                        </button>
                        <button onClick={() => navigate('/admin/MonitorSalud', { state: { id: item.idBeacon, nombreSala: item.sala } })} style={styles.btnHealth}>
                          <FaCheckCircle color="#10b981" /> Monitor de Salud
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const styles: any = {
  // ... tus estilos previos se mantienen igual ...
  container: { padding: '40px 20px', backgroundColor: '#F8FAFC', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', maxWidth: '1200px', margin: '0 auto 40px' },
  title: { fontSize: '26px', fontWeight: '800', color: '#003366', margin: 0 },
  clockBox: { backgroundColor: '#003366', color: '#FFF', padding: '10px 20px', borderRadius: '14px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px' },
  loadingWrapper: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh' },
  logoLoader: { width: '120px', marginBottom: '20px' },
  loadingText: { color: '#003366', fontWeight: '700' },
  gridSedesCentered: { display: 'flex', justifyContent: 'center', gap: '40px', marginTop: '5vh' },
  sedeCardGrande: { width: '380px', backgroundColor: '#FFF', borderRadius: '24px', overflow: 'hidden', cursor: 'pointer', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', transition: '0.3s' },
  sedeImg: { height: '220px', backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' },
  buildingBadge: { position: 'absolute', bottom: '15px', right: '15px', padding: '10px', borderRadius: '12px', backgroundColor: '#FFF', color: '#003366' },
  sedeInfo: { padding: '25px', textAlign: 'center' },
  sedeLabel: { margin: '0 0 15px 0', fontSize: '22px', fontWeight: '800', color: '#1e293b' },
  btnNav: { border: 'none', background: '#f1f5f9', padding: '12px 24px', borderRadius: '12px', fontWeight: '700', color: '#003366' },
  detailHeader: { display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '40px', maxWidth: '1200px', margin: '0 auto 30px' },
  btnBackMain: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' },
  titleSedeSelected: { fontSize: '28px', fontWeight: '800', color: '#0f172a' },
  pisoActionRow: { display: 'flex', justifyContent: 'space-between', marginBottom: '30px', maxWidth: '1200px', margin: '0 auto 30px' },
  pisoGrid: { display: 'flex', gap: '12px' },
  pisoBtn: { padding: '12px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', cursor: 'pointer', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px', transition: '0.2s' },
  btnAddCeleste: { backgroundColor: '#00AEEF', color: '#FFF', border: 'none', padding: '12px 24px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 14px 0 rgba(0,174,239,0.39)' },
  formPanel: { backgroundColor: '#FFF', padding: '30px', borderRadius: '24px', marginBottom: '40px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0', maxWidth: '800px', margin: '0 auto 40px' },
  formHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '25px', alignItems: 'center' },
  formTitle: { margin: 0, fontSize: '18px', color: '#0f172a', fontWeight: '800' },
  btnCerrarForm: { border: 'none', background: '#f1f5f9', color: '#64748b', cursor: 'pointer', fontWeight: '700', width: '32px', height: '32px', borderRadius: '8px' },
  formBody: { display: 'flex', flexDirection: 'column', gap: '20px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '13px', fontWeight: '700', color: '#475569' },
  input: { padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '15px' },
  btnSaveFull: { backgroundColor: '#059669', color: '#FFF', border: 'none', padding: '16px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', justifyContent: 'center', gap: '10px', fontSize: '16px' },
  salasGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '25px', maxWidth: '1200px', margin: '0 auto' },
  salaCardGlow: { backgroundColor: '#FFF', padding: '25px', borderRadius: '20px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '15px' },
  salaHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  salaTitle: { margin: 0, fontSize: '22px', color: '#0f172a', fontWeight: '800' },
  tagLive: { backgroundColor: '#003366', color: '#FFF', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700' },
  tagActive: { backgroundColor: '#dcfce7', color: '#166534', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700' },
  tagMaint: { backgroundColor: '#fee2e2', color: '#991b1b', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700' },
  idBox: { backgroundColor: '#f8fafc', padding: '14px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '10px', border: '1px solid #f1f5f9' },
  idLabel: { fontSize: '11px', color: '#64748b', fontWeight: '600' },
  idCode: { fontWeight: '700', color: '#003366', fontFamily: 'monospace', fontSize: '14px' },
  actions: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
  btnEdit: { padding: '10px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#FFF', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  btnSaveAction: { padding: '10px', borderRadius: '10px', border: 'none', background: '#003366', color: '#FFF', cursor: 'pointer', fontWeight: '600' },
  btnMaint: { padding: '10px', borderRadius: '10px', border: 'none', background: '#f59e0b', color: '#FFF', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  btnActivate: { padding: '10px', borderRadius: '10px', border: 'none', background: '#10b981', color: '#FFF', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  btnHealth: { gridColumn: 'span 2', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', display: 'flex', justifyContent: 'center', gap: '8px', fontWeight: '700', fontSize: '13px', color: '#1e293b' },
  btnDelete: { background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '5px' },
  backArrowBtn: { width: '40px', height: '40px', borderRadius: '12px', border: '1px solid #e2e8f0', background: '#FFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  dividerLine: { height: '1px', background: '#e2e8f0', margin: '20px 0 40px' },
  inputEdit: { border: '2px solid #003366', padding: '6px', borderRadius: '8px', width: '100%', outline: 'none' },
  
  // ESTILOS DE INSTRUCCIONES
  instructionCard: {
    backgroundColor: '#eef2ff',
    borderLeft: '5px solid #4f46e5',
    padding: '18px',
    borderRadius: '12px',
    marginBottom: '20px',
    display: 'flex',
    gap: '15px',
    alignItems: 'flex-start'
  },
  instructionTitle: {
    margin: '0 0 5px 0',
    fontSize: '15px',
    fontWeight: '800',
    color: '#3730a3'
  },
  instructionText: {
    margin: 0,
    fontSize: '13px',
    color: '#4338ca',
    lineHeight: '1.6'
  }
};

export default AdminBeacons;