import React, { useEffect, useState, useRef } from 'react';
import { db } from '../services/firebaseConfig';
import { collection, query, where, onSnapshot, orderBy, limit, doc, updateDoc } from 'firebase/firestore';
import { FaBell } from 'react-icons/fa'; // Se eliminó FaEnvelopeOpenText para limpiar el error 6133

interface BadgeProps {
  destinatarioId: string;
}

const NotificationBadge: React.FC<BadgeProps> = ({ destinatarioId }) => {
  const [conteo, setConteo] = useState(0);
  const [mensajes, setMensajes] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!destinatarioId) return;

    const qBadge = query(
      collection(db, "buzon"),
      where("destinatarioId", "in", [destinatarioId, "GLOBAL"]),
      where("leido", "==", false)
    );

    const qMenu = query(
      collection(db, "buzon"),
      where("destinatarioId", "in", [destinatarioId, "GLOBAL"]),
      orderBy("fecha", "desc"),
      limit(5)
    );

    const unsubBadge = onSnapshot(qBadge, (snap) => setConteo(snap.size));
    const unsubMenu = onSnapshot(qMenu, (snap) => {
      setMensajes(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => { unsubBadge(); unsubMenu(); };
  }, [destinatarioId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const marcarComoLeido = async (id: string) => {
    await updateDoc(doc(db, "buzon", id), { leido: true });
  };

  return (
    <div style={styles.container} ref={menuRef}>
      <div onClick={() => setIsOpen(!isOpen)} style={styles.iconWrapper}>
        <FaBell size={28} color="#f6f6f6" />
        {conteo > 0 && <div style={styles.badge}>{conteo > 9 ? '+9' : conteo}</div>}
      </div>

      {isOpen && (
        <div style={styles.dropdown}>
          <div style={styles.dropdownHeader}>Notificaciones Recientes</div>
          <div style={styles.list}>
            {mensajes.length > 0 ? mensajes.map((m) => (
              <div 
                key={m.id} 
                style={{
                  ...styles.item, 
                  backgroundColor: m.leido ? 'transparent' : 'rgba(176, 38, 255, 0.05)'
                }} 
                onClick={() => marcarComoLeido(m.id)}
              >
                <div style={styles.itemHeader}>
                  <strong style={{...styles.sender, color: m.leido ? '#334155' : '#B026FF'}}>{m.remitente}</strong>
                  <span style={styles.time}>{new Date(m.fecha).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                <p style={styles.msgPreview}>{m.mensaje}</p>
                {!m.leido && <div style={styles.neonDot} />}
              </div>
            )) : <p style={styles.empty}>No hay mensajes nuevos</p>}
          </div>
          <div style={styles.footer}>Ver buzón completo</div>
        </div>
      )}
    </div>
  );
};

const styles: any = {
  container: { position: 'relative', display: 'inline-block', marginRight: '15px' },
  iconWrapper: { cursor: 'pointer', position: 'relative' },
  badge: { position: 'absolute', top: '-8px', right: '-8px', backgroundColor: '#ff0000', color: 'white', borderRadius: '50%', minWidth: '20px', height: '20px', fontSize: '11px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #003366' },
  dropdown: { position: 'absolute', top: '45px', right: '0', width: '300px', backgroundColor: '#ffffff', borderRadius: '20px', boxShadow: '0 15px 35px rgba(0,0,0,0.2)', overflow: 'hidden', zIndex: 1000, border: '1px solid #eee' },
  dropdownHeader: { padding: '15px', backgroundColor: '#003366', color: 'white', fontWeight: 'bold', fontSize: '14px', textAlign: 'center' },
  list: { maxHeight: '350px', overflowY: 'auto' },
  item: { padding: '15px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', position: 'relative', transition: '0.3s' },
  itemHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '5px' },
  sender: { fontSize: '13px', fontWeight: 'bold' },
  time: { fontSize: '10px', color: '#94a3b8' },
  msgPreview: { margin: 0, fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  neonDot: { position: 'absolute', right: '15px', top: '50%', width: '8px', height: '8px', backgroundColor: '#B026FF', borderRadius: '50%', boxShadow: '0 0 10px #B026FF' },
  empty: { padding: '30px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' },
  footer: { padding: '12px', textAlign: 'center', fontSize: '12px', color: '#003366', fontWeight: 'bold', cursor: 'pointer', backgroundColor: '#f8fafc', borderTop: '1px solid #eee' }
};

export default NotificationBadge;