import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../../services/firebaseConfig';
import { 
  collection, query, onSnapshot, addDoc, 
  serverTimestamp, orderBy, getDoc, doc 
} from 'firebase/firestore';
import { 
  FaPaperPlane, FaUserShield, FaHistory, 
  FaBullhorn, FaEnvelopeOpenText, FaArrowLeft, 
  FaCheckCircle, FaUser, FaExclamationTriangle
} from 'react-icons/fa';

interface Mensaje {
  id: string;
  emisor: string;
  mensaje: string;
  tipo: string;
  fecha: any;
  prioridad?: string;
  receptor: string;
  estado: string;
  respuestaAdmin?: string;
  fechaResolucion?: any;
  esFallaTecnica?: boolean;
}

const BuzonDocente: React.FC = () => {
  const navigate = useNavigate();
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [nuevoMensaje, setNuevoMensaje] = useState("");
  const [docenteNombre, setDocenteNombre] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const obtenerDatos = async () => {
      const user = auth.currentUser;
      if (user) {
        const docSnap = await getDoc(doc(db, 'usuarios', user.uid));
        if (docSnap.exists()) {
          const data = docSnap.data();
          const nombreCompleto = `${data.nombre} ${data.apellidoPaterno || ''}`.trim();
          setDocenteNombre(nombreCompleto);
        }
      }
    };
    obtenerDatos();
  }, []);

  useEffect(() => {
    if (!docenteNombre) return;

    const q = query(
      collection(db, "notificaciones_buzon"),
      orderBy("fecha", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Mensaje[];
      
      const filtrados = docs.filter(m => 
        m.emisor === docenteNombre || 
        m.receptor === "Todos" || 
        m.receptor === docenteNombre
      );
      setMensajes(filtrados);
    });

    return () => unsubscribe();
  }, [docenteNombre]);

  const enviarMensajeAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoMensaje.trim()) return;

    setEnviando(true);
    try {
      await addDoc(collection(db, "notificaciones_buzon"), {
        emisor: docenteNombre,
        receptor: "Administrador",
        mensaje: nuevoMensaje,
        tipo: "CONSULTA_DOCENTE",
        fecha: serverTimestamp(),
        leido: false,
        prioridad: "Normal",
        estado: "pendiente"
      });
      setNuevoMensaje("");
      alert("✅ Mensaje enviado al Administrador");
    } catch (error) {
      console.error(error);
      alert("❌ Error al enviar");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div style={styles.container}>
      <button onClick={() => navigate(-1)} style={styles.backArrowBtn} title="Volver">
        <FaArrowLeft size={18} color="#003366" />
      </button>
      
      <h2 style={styles.title}><FaEnvelopeOpenText /> Buzón de Comunicaciones</h2>

      <div style={styles.writeCard}>
        <h3 style={styles.subtitle}><FaUserShield /> Contactar al Administrador</h3>
        <form onSubmit={enviarMensajeAdmin}>
          <textarea
            style={styles.textArea}
            placeholder="Escriba su duda, reporte o solicitud aquí..."
            value={nuevoMensaje}
            onChange={(e) => setNuevoMensaje(e.target.value)}
          />
          <button type="submit" style={styles.sendBtn} disabled={enviando}>
            <FaPaperPlane /> {enviando ? "Enviando..." : "Enviar al Administrador"}
          </button>
        </form>
      </div>

      <div style={styles.historySection}>
        <h3 style={styles.subtitle}><FaHistory /> Mi Historial de Actividad</h3>
        <div style={styles.messageList}>
          {mensajes.length === 0 ? (
            <p style={styles.emptyText}>No hay mensajes registrados aún.</p>
          ) : (
            mensajes.map((m) => {
              const esAnuncio = m.receptor === "Todos";
              const esResuelto = m.estado === 'resuelto';
              
              // LÓGICA DE COLORES UNIFICADA
              const esFallaTecnica = m.tipo === "FALLA_TECNICA" || m.esFallaTecnica;
              const colorTema = esAnuncio ? '#ffc107' : 
                               (esFallaTecnica ? '#FF8C00' : 
                               (esResuelto ? '#28a745' : '#003366'));

              return (
                <div key={m.id} style={{
                  ...styles.messageCard,
                  borderLeft: `6px solid ${colorTema}`
                }}>
                  <div style={styles.messageHeader}>
                    <span style={{...styles.sender, color: colorTema}}>
                      {esAnuncio ? <FaBullhorn /> : esFallaTecnica ? <FaExclamationTriangle /> : <FaUser />} 
                      {esAnuncio ? " ANUNCIO GLOBAL" : esFallaTecnica ? " SOPORTE TÉCNICO" : ` Enviado por: ${m.emisor}`}
                    </span>
                    <span style={styles.date}>
                      {m.fecha?.toDate() ? m.fecha.toDate().toLocaleString('es-CL') : "Procesando..."}
                    </span>
                  </div>
                  
                  <div style={styles.messageBody}>
                    <p style={styles.text}><strong>Mensaje original:</strong> {m.mensaje}</p>
                    
                    {m.respuestaAdmin && (
                      <div style={{
                        ...styles.replyBox,
                        backgroundColor: `${colorTema}10`,
                        border: `1px solid ${colorTema}30`
                      }}>
                        <div style={{...styles.replyHeader, color: colorTema}}>
                          <FaCheckCircle /> 
                          <strong>Respuesta de Administración:</strong>
                        </div>
                        <p style={styles.replyText}>{m.respuestaAdmin}</p>
                      </div>
                    )}
                  </div>

                  <div style={styles.tagContainer}>
                     <span style={{...styles.typeTag, backgroundColor: `${colorTema}20`, color: colorTema}}>
                       {m.tipo?.replace("_", " ")}
                     </span>
                     {esResuelto && (
                       <span style={{...styles.resolvedTag, backgroundColor: colorTema}}>
                         Resuelto
                       </span>
                     )}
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
    writeCard: { backgroundColor: 'white', padding: '25px', borderRadius: '20px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', marginBottom: '30px' },
    subtitle: { color: '#003366', fontSize: '18px', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' },
    textArea: { width: '100%', height: '100px', padding: '15px', borderRadius: '15px', border: '1px solid #ddd', marginBottom: '15px', outline: 'none', resize: 'none', fontSize: '14px' },
    sendBtn: { backgroundColor: '#003366', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' },
    historySection: { marginTop: '20px' },
    messageList: { display: 'flex', flexDirection: 'column', gap: '15px' },
    messageCard: { backgroundColor: 'white', padding: '20px', borderRadius: '15px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)', transition: '0.3s' },
    messageHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '12px' },
    sender: { fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' },
    date: { fontSize: '11px', color: '#999' },
    messageBody: { marginBottom: '10px' },
    text: { color: '#444', lineHeight: '1.5', margin: 0, fontSize: '14px' },
    replyBox: { marginTop: '15px', padding: '15px', borderRadius: '12px' },
    replyHeader: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', marginBottom: '5px' },
    replyText: { margin: 0, color: '#1a1a1a', fontSize: '14px', fontWeight: '500' },
    tagContainer: { marginTop: '10px', display: 'flex', gap: '10px' },
    typeTag: { fontSize: '10px', padding: '4px 10px', borderRadius: '20px', textTransform: 'uppercase', fontWeight: 'bold' },
    resolvedTag: { fontSize: '10px', padding: '4px 10px', borderRadius: '20px', color: '#fff', fontWeight: 'bold' },
    emptyText: { textAlign: 'center', color: '#888', marginTop: '20px' }
};

export default BuzonDocente;