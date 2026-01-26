import React, { useState, useEffect } from 'react';
import { 
  collection, getDocs, doc, updateDoc, 
  addDoc, setDoc, deleteDoc, serverTimestamp 
} from 'firebase/firestore'; 

import { 
  FaArrowLeft, FaCheckCircle, FaBuilding, 
  FaLayerGroup, FaChevronLeft, FaSave, FaClock, FaPlus, FaTrash, 
  FaBluetooth, FaInfoCircle
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

import { db } from '../services/firebaseConfig'; 
import { registrarLog } from '../services/logService'; 
import { useAuth } from '../context/AuthContext'; 

import imgVespucio from '../assets/plaza-vespucio.jpg';
import imgBoulevard from '../assets/boulevard.jpg';
import logoImg from '../assets/logo.png'; 

const AdminBeacons: React.FC = () => {
  const navigate = useNavigate();
  const { usuario } = useAuth(); 

  const [sedeSel, setSedeSel] = useState<'vespucio' | 'boulevard' | ''>('');
  const [pisoSel, setPisoSel] = useState<number | null>(null);
  const [horariosData, setHorariosData] = useState<any[]>([]);
  const [horaActual, setHoraActual] = useState(new Date());
  const [mostrarForm, setMostrarForm] = useState(false);
  const [cargando, setCargando] = useState(false);

  const UUID_INSTITUCIONAL = 'D0CAE123123D0AE45645600000000000';

  const [nuevaSala, setNuevaSala] = useState({ 
    nombre: '', 
    bleName: '', 
    major: '', 
    minor: '',
    mac: ''
  });

  const infraestructura: any = {
    vespucio: { nombre: "Sede Plaza Vespucio", img: imgVespucio, pisos: [1, 5, 6, 7], major: '1' },
    boulevard: { nombre: "Sede Boulevard", img: imgBoulevard, pisos: [2, 3], major: '2' }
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

  const seleccionarSede = (key: 'vespucio' | 'boulevard') => {
    setCargando(true);
    setNuevaSala(prev => ({ ...prev, major: infraestructura[key].major }));
    setTimeout(() => {
      setSedeSel(key);
      setCargando(false);
    }, 800);
  };

  const crearSalaManual = async () => {
    if (!nuevaSala.nombre || !nuevaSala.bleName || !nuevaSala.major || !nuevaSala.minor || !nuevaSala.mac) {
      alert("Error: Complete todos los campos técnicos del Beacon.");
      return;
    }

    try {
      const configTecnica = { 
        uuid: UUID_INSTITUCIONAL,
        major: parseInt(nuevaSala.major),
        minor: parseInt(nuevaSala.minor),
        bleName: nuevaSala.bleName,
        mac: nuevaSala.mac.toUpperCase(),
        umbral: -85 
      };

      await addDoc(collection(db, "horarios"), {
        sala: nuevaSala.nombre,
        idBeacon: nuevaSala.bleName,
        sede: sedeSel,
        piso: pisoSel,
        estadoBeacon: 'Activo',
        inicio: '08:30',
        fin: '22:30',
        configTecnica
      });

      await setDoc(doc(db, "salas", nuevaSala.nombre), {
        nombre: nuevaSala.nombre,
        sede: sedeSel,
        beacon: configTecnica,
        estado: 'Activo',
        telemetria: { bateria: 100, actualizado: serverTimestamp() }
      });

      // REGISTRO DE AUDITORÍA: Prioridad Medio
      if (usuario) {
        await registrarLog(
          { uid: usuario.uid, nombre: `${usuario.nombre} ${usuario.apellidoPaterno || ''}`, correo: usuario.email },
          "Vinculación Beacon",
          `Se vinculó un nuevo dispositivo ${nuevaSala.bleName} en la sala ${nuevaSala.nombre} de la Sede ${infraestructura[sedeSel].nombre}`,
          "Medio"
        );
      }

      alert("✅ Dispositivo vinculado con éxito.");
      setNuevaSala({ ...nuevaSala, nombre: '', bleName: '', minor: '', mac: '' });
      setMostrarForm(false);
      cargarDatos();
    } catch (e) { console.error(e); }
  };

  const gestionarMantencion = async (item: any) => {
    try {
      const docRef = doc(db, "horarios", item.id);
      const nuevoEstado = item.estadoBeacon === 'mantenimiento' ? 'Activo' : 'mantenimiento';
      const fechaHoy = new Date().toLocaleDateString('es-CL');

      await updateDoc(docRef, { estadoBeacon: nuevoEstado });
      await updateDoc(doc(db, "salas", item.sala), { estado: nuevoEstado });

      // REGISTRO DE AUDITORÍA: Prioridad Prioritario
      if (usuario) {
        await registrarLog(
          { uid: usuario.uid, nombre: `${usuario.nombre} ${usuario.apellidoPaterno || ''}`, correo: usuario.email },
          "Cambio de Estado",
          `Se cambió el estado del beacon ${item.idBeacon} (Sala ${item.sala}) a ${nuevoEstado.toUpperCase()}`,
          "Prioritario"
        );
      }

      if (nuevoEstado === 'mantenimiento') {
        const mensajeDocente = `Estimado docente, el registro de la sala ${item.sala} debe ser registrada de forma manual durante el día ${fechaHoy}.`;
        const correoLimpio = item.correoDocente ? item.correoDocente.split('@')[0] : "docente";

        await addDoc(collection(db, "reportes_tecnicos"), {
          sala: item.sala,
          docente: usuario ? `${usuario.nombre} ${usuario.apellidoPaterno || ''}` : "Administración Central",
          correoDocente: `${correoLimpio}@profesor.duoc.cl`,
          mensaje: "Cambio de estado: Sala en Mantención",
          respuestaAdmin: mensajeDocente,
          estado: 'resuelto',
          fecha: serverTimestamp(),
          fechaResolucion: serverTimestamp()
        });
      }
      cargarDatos();
    } catch (e) { console.error("Error:", e); }
  };

  const eliminarSalaConValidacion = async (item: any) => {
    const confirm = window.prompt(`Para eliminar la sala ${item.sala}, escriba el BLE NAME (${item.idBeacon}):`);
    if (confirm === item.idBeacon) {
      await deleteDoc(doc(db, "horarios", item.id));
      await deleteDoc(doc(db, "salas", item.sala));

      // REGISTRO DE AUDITORÍA: Prioridad Riesgo
      if (usuario) {
        await registrarLog(
          { uid: usuario.uid, nombre: `${usuario.nombre} ${usuario.apellidoPaterno || ''}`, correo: usuario.email },
          "Eliminación Beacon",
          `Se eliminó la sala ${item.sala} de la sede ${infraestructura[sedeSel].nombre}`,
          "Riesgo"
        );
      }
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

              <div style={styles.instructionCard}>
                <FaInfoCircle size={20} color="#3730a3" />
                <p style={styles.instructionText}>
                  Sincronice el <b>Minor</b> y la <b>MAC</b> desde DX-Smart. UUID y Major son automáticos.
                </p>
              </div>

              <div style={styles.formBody}>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'15px'}}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Nombre de Sala</label>
                    <input style={styles.input} value={nuevaSala.nombre} onChange={e => setNuevaSala({...nuevaSala, nombre: e.target.value})} placeholder="PV-608" />
                  </div>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Nombre BLE (Hardware)</label>
                    <input style={styles.input} value={nuevaSala.bleName} onChange={e => setNuevaSala({...nuevaSala, bleName: e.target.value})} placeholder="BEACON_01" />
                  </div>
                </div>

                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'15px'}}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Minor (ID Sala)</label>
                    <input style={styles.input} type="number" value={nuevaSala.minor} onChange={e => setNuevaSala({...nuevaSala, minor: e.target.value})} placeholder="501" />
                  </div>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Dirección MAC</label>
                    <input style={styles.input} value={nuevaSala.mac} onChange={e => setNuevaSala({...nuevaSala, mac: e.target.value})} placeholder="48:87:..." />
                  </div>
                </div>

                <button onClick={crearSalaManual} style={styles.btnSaveFull}>
                  <FaSave /> Sincronizar e Iniciar Telemetría
                </button>
              </div>
            </div>
          )}

          {pisoSel && (
            <div style={styles.salasGrid}>
              {horariosData
                .filter(h => h.sede === sedeSel && h.piso === pisoSel)
                .map((item) => {
                  const esMantencion = item.estadoBeacon === 'mantenimiento';
                  return (
                    <div key={item.id} style={{...styles.salaCardGlow, borderColor: esMantencion ? '#ef4444' : '#00AEEF'}}>
                      <div style={styles.salaHeader}>
                        <h3 style={styles.salaTitle}>Sala {item.sala}</h3>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <div style={esMantencion ? styles.tagMaint : styles.tagActive}>{esMantencion ? 'REPARACIÓN' : 'OPERATIVO'}</div>
                          <button onClick={() => eliminarSalaConValidacion(item)} style={styles.btnDelete}><FaTrash/></button>
                        </div>
                      </div>
                      <div style={styles.idBox}>
                        <FaBluetooth size={12} color="#00AEEF" /> 
                        <span style={styles.idLabel}>BLE: {item.idBeacon}</span>
                        <span style={styles.idCode}>M:{item.configTecnica?.major} m:{item.configTecnica?.minor}</span>
                      </div>
                      <div style={styles.actions}>
                        <button onClick={() => gestionarMantencion(item)} style={esMantencion ? styles.btnActivate : styles.btnMaint}>
                           {esMantencion ? 'Habilitar' : 'Mantención'}
                        </button>
                        <button onClick={() => navigate('/admin/salud', { state: { mac: item.configTecnica?.mac, sala: item.sala } })} style={styles.btnHealth}>
                          <FaCheckCircle color="#10b981" /> Monitor Salud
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
  tagActive: { backgroundColor: '#dcfce7', color: '#166534', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700' },
  tagMaint: { backgroundColor: '#fee2e2', color: '#991b1b', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: '700' },
  idBox: { backgroundColor: '#f8fafc', padding: '14px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #f1f5f9' },
  idLabel: { fontSize: '11px', color: '#64748b', fontWeight: '600' },
  idCode: { fontWeight: '700', color: '#003366', fontSize: '11px' },
  actions: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
  btnMaint: { padding: '10px', borderRadius: '10px', border: 'none', background: '#f59e0b', color: '#FFF', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  btnActivate: { padding: '10px', borderRadius: '10px', border: 'none', background: '#10b981', color: '#FFF', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  btnHealth: { padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', display: 'flex', justifyContent: 'center', gap: '8px', fontWeight: '700', fontSize: '12px', color: '#1e293b' },
  btnDelete: { background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' },
  backArrowBtn: { width: '40px', height: '40px', borderRadius: '12px', border: '1px solid #e2e8f0', background: '#FFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  dividerLine: { height: '1px', background: '#e2e8f0', margin: '20px 0 40px' },
  instructionCard: { backgroundColor: '#eef2ff', padding: '15px', borderRadius: '12px', marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center' },
  instructionText: { margin: 0, fontSize: '13px', color: '#4338ca' }
};

export default AdminBeacons;