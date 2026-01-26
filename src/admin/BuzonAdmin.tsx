import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../services/firebaseConfig';
import { 
  collection, query, onSnapshot, orderBy, 
  doc, updateDoc, serverTimestamp 
} from 'firebase/firestore';
import { 
  FaHistory, 
  FaBullhorn, FaEnvelopeOpenText, FaArrowLeft, 
  FaCheckCircle, FaUserTie, FaExclamationTriangle, FaReply
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { registrarLog } from '../services/logService';

interface MensajeUnificado {
  id: string;
  emisor?: string;
  docente?: string;
  mensaje: string;
  tipo: string;
  fecha: any;
  receptor?: string;
  estado: string;
  respuestaAdmin?: string;
  esFallaTecnica: boolean;
  sala?: string;
}

const BuzonAdmin: React.FC = () => {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const [mensajes, setMensajes] = useState<MensajeUnificado[]>([]);
  const [respuestas, setRespuestas] = useState<{ [key: string]: string }>({});

  const firestore = useMemo(() => db, []);

  useEffect(() => {
    const qFallas = query(collection(firestore, "reportes_tecnicos"), orderBy("fecha", "desc"));
    const qConsultas = query(collection(firestore, "notificaciones_buzon"), orderBy("fecha", "desc"));

    let fallasDocs: MensajeUnificado[] = [];
    let consultasDocs: MensajeUnificado[] = [];

    const combinar = () => {
      const todos = [...fallasDocs, ...consultasDocs].sort((a, b) => 
        (b.fecha?.seconds || 0) - (a.fecha?.seconds || 0)
      );
      setMensajes(todos);
    };

    const unsubFallas = onSnapshot(qFallas, (snap) => {
      fallasDocs = snap.docs.map(d => ({ id: d.id, ...d.data(), esFallaTecnica: true })) as MensajeUnificado[];
      combinar();
    });

    const unsubConsultas = onSnapshot(qConsultas, (snap) => {
      consultasDocs = snap.docs.map(d => ({ id: d.id, ...d.data(), esFallaTecnica: false })) as MensajeUnificado[];
      combinar();
    });

    return () => { unsubFallas(); unsubConsultas(); };
  }, [firestore]);

  const enviarRespuesta = async (m: MensajeUnificado) => {
    const texto = respuestas[m.id];
    if (!texto?.trim()) return;

    try {
      const coleccion = m.esFallaTecnica ? "reportes_tecnicos" : "notificaciones_buzon";
      await updateDoc(doc(db, coleccion, m.id), {
        respuestaAdmin: texto,
        estado: 'resuelto',
        adminResponsable: usuario?.nombre || "Administrador",
        fechaResolucion: serverTimestamp()
      });

      if (m.esFallaTecnica && m.sala) {
        await updateDoc(doc(db, "salas", m.sala), { estado: 'Activo' });
      }

      if (usuario) {
        const esCritico = m.esFallaTecnica || m.tipo === "FALLA_TECNICA";
        await registrarLog(
          { uid: usuario.uid, nombre: usuario.nombre, correo: usuario.email },
          esCritico ? "Infraestructura" : "Atención Docente",
          `Respuesta a ${m.docente || m.emisor}. Solución: ${texto}`,
          esCritico ? 'Riesgo' : 'Medio'
        );
      }

      setRespuestas({ ...respuestas, [m.id]: '' });
      alert("✅ Respuesta enviada.");
    } catch (e) { console.error(e); }
  };

  return (
    <div style={styles.container}>
      <button onClick={() => navigate(-1)} style={styles.backArrowBtn}>
        <FaArrowLeft size={18} color="#003366" />
      </button>
      
      <h2 style={styles.title}><FaEnvelopeOpenText /> Buzón Unificado de Gestión</h2>

      <div style={styles.historySection}>
        <h3 style={styles.subtitle}><FaHistory /> Historial de Incidencias y Consultas</h3>
        <div style={styles.messageList}>
          {mensajes.length === 0 ? (
            <p style={styles.emptyText}>No hay registros aún.</p>
          ) : (
            mensajes.map((m) => {
              const esAnuncio = m.receptor === "Todos";
              const esResuelto = m.estado === 'resuelto';
              const esFalla = m.esFallaTecnica || m.tipo === "FALLA_TECNICA";
              
              const colorTema = esAnuncio ? '#ffc107' : (esFalla ? '#FF8C00' : (esResuelto ? '#10b981' : '#B026FF'));
              
              // Resolvemos el nombre del emisor buscando en ambos campos
              const nombreEmisor = m.docente || m.emisor || "Docente Desconocido";

              return (
                <div key={m.id} style={{ ...styles.messageCard, borderLeft: `6px solid ${colorTema}` }}>
                  <div style={styles.messageHeader}>
                    <span style={{ ...styles.sender, color: colorTema }}>
                      {esAnuncio ? <FaBullhorn /> : esFalla ? <FaExclamationTriangle /> : <FaUserTie />} 
                      {esAnuncio ? " ANUNCIO GLOBAL" : esFalla ? ` FALLA: SALA ${m.sala} | ${nombreEmisor}` : ` DOCENTE: ${nombreEmisor}`}
                    </span>
                    <span style={styles.date}>
                      {m.fecha?.toDate() ? m.fecha.toDate().toLocaleString('es-CL') : "Pendiente"}
                    </span>
                  </div>
                  
                  <div style={styles.messageBody}>
                    <p style={styles.text}><strong>Mensaje:</strong> {m.mensaje}</p>
                    
                    {!esResuelto && !esAnuncio ? (
                      <div style={styles.actionZone}>
                        <textarea 
                          placeholder="Escriba la solución aquí..."
                          style={styles.textArea}
                          value={respuestas[m.id] || ''}
                          onChange={(e) => setRespuestas({...respuestas, [m.id]: e.target.value})}
                        />
                        <button onClick={() => enviarRespuesta(m)} style={{...styles.sendBtn, backgroundColor: colorTema}}>
                          <FaReply /> Enviar Solución
                        </button>
                      </div>
                    ) : (
                      m.respuestaAdmin && (
                        <div style={{ ...styles.replyBox, backgroundColor: `${colorTema}10`, border: `1px solid ${colorTema}30` }}>
                          <div style={{ ...styles.replyHeader, color: colorTema }}>
                            <FaCheckCircle /> <strong>Solución Entregada:</strong>
                          </div>
                          <p style={styles.replyText}>{m.respuestaAdmin}</p>
                        </div>
                      )
                    )}
                  </div>

                  <div style={styles.tagContainer}>
                     <span style={{ ...styles.typeTag, backgroundColor: `${colorTema}20`, color: colorTema }}>
                       {esFalla ? "Infraestructura" : m.tipo?.replace("_", " ")}
                     </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

const styles: any = {
    container: { padding: '30px', backgroundColor: '#f4f7f6', minHeight: '100vh', fontFamily: "'Inter', sans-serif" },
    backArrowBtn: { background: '#fff', border: '1px solid #ddd', padding: '10px', borderRadius: '50%', cursor: 'pointer', marginBottom: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px' },
    title: { color: '#003366', marginBottom: '25px', display: 'flex', alignItems: 'center', gap: '12px' },
    subtitle: { color: '#003366', fontSize: '18px', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' },
    historySection: { marginTop: '20px' },
    messageList: { display: 'flex', flexDirection: 'column', gap: '15px' },
    messageCard: { backgroundColor: 'white', padding: '20px', borderRadius: '15px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' },
    messageHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '12px' },
    sender: { fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' },
    date: { fontSize: '11px', color: '#999' },
    messageBody: { marginBottom: '10px' },
    text: { color: '#444', lineHeight: '1.5', margin: '0 0 15px 0', fontSize: '14px' },
    actionZone: { display: 'flex', flexDirection: 'column', gap: '10px' },
    textArea: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px', outline: 'none' },
    sendBtn: { color: '#fff', border: 'none', padding: '10px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', display: 'flex', justifyContent: 'center', gap: '8px' },
    replyBox: { marginTop: '15px', padding: '15px', borderRadius: '12px' },
    replyHeader: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', marginBottom: '5px' },
    replyText: { margin: 0, color: '#1a1a1a', fontSize: '14px', fontWeight: '500' },
    tagContainer: { marginTop: '10px', display: 'flex', gap: '10px' },
    typeTag: { fontSize: '10px', padding: '4px 10px', borderRadius: '20px', textTransform: 'uppercase', fontWeight: 'bold' },
    emptyText: { textAlign: 'center', color: '#888', marginTop: '20px' }
};

export default BuzonAdmin;