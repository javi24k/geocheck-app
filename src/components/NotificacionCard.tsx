import React from 'react';
import { FaBullhorn, FaExclamationTriangle, FaClock, FaUser } from 'react-icons/fa';

interface NotificacionProps {
  data: {
    mensaje: string;
    tipo: string;
    emisor: string;
    fecha: any;
  };
}

const NotificacionCard: React.FC<NotificacionProps> = ({ data }) => {
  const esAlerta = data.tipo === 'FALLA_TECNICA';
  const tiempo = data.fecha?.toDate ? data.fecha.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recién';

  return (
    <div style={cardStyles.container} className="notif-card-entrance">
      <div style={{
        ...cardStyles.accentBar,
        backgroundColor: esAlerta ? '#ff4d4d' : '#00c3ff'
      }} />
      
      <div style={cardStyles.content}>
        <div style={cardStyles.header}>
          <div style={{
            ...cardStyles.iconWrapper,
            backgroundColor: esAlerta ? 'rgba(255, 77, 77, 0.1)' : 'rgba(0, 195, 255, 0.1)',
            color: esAlerta ? '#ff4d4d' : '#00c3ff'
          }}>
            {esAlerta ? <FaExclamationTriangle size={20} /> : <FaBullhorn size={20} />}
          </div>
          <div style={cardStyles.badge}>
            {data.tipo.replace('_', ' ')}
          </div>
        </div>

        <h3 style={cardStyles.message}>{data.mensaje}</h3>

        <div style={cardStyles.footer}>
          <div style={cardStyles.footerItem}>
            <FaUser size={12} style={{ marginRight: '5px' }} />
            {data.emisor}
          </div>
          <div style={cardStyles.footerItem}>
            <FaClock size={12} style={{ marginRight: '5px' }} />
            {tiempo}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes cardEntrance {
          from { opacity: 0; transform: translateY(-20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .notif-card-entrance {
          animation: cardEntrance 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
          box-shadow: 0 15px 35px rgba(0,0,0,0.1);
          transition: all 0.3s ease;
        }
        .notif-card-entrance:hover {
          transform: translateY(-5px);
          box-shadow: 0 20px 40px rgba(0,0,0,0.15);
        }
      `}</style>
    </div>
  );
};

const cardStyles: any = {
  container: {
    position: 'relative',
    width: '100%',
    maxWidth: '500px',
    backgroundColor: '#ffffff',
    borderRadius: '24px',
    display: 'flex',
    overflow: 'hidden',
    marginBottom: '25px',
    border: '1px solid rgba(0,0,0,0.05)',
  },
  accentBar: {
    width: '8px',
    height: 'auto',
  },
  content: {
    padding: '20px 25px',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconWrapper: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    fontSize: '10px',
    fontWeight: '800',
    letterSpacing: '1px',
    textTransform: 'uppercase',
    color: '#94a3b8',
    backgroundColor: '#f1f5f9',
    padding: '4px 10px',
    borderRadius: '8px',
  },
  message: {
    fontSize: '17px',
    color: '#1e293b',
    fontWeight: '600',
    margin: 0,
    lineHeight: '1.4',
  },
  footer: {
    display: 'flex',
    gap: '20px',
    marginTop: '5px',
    borderTop: '1px solid #f1f5f9',
    paddingTop: '12px',
  },
  footerItem: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '12px',
    color: '#64748b',
    fontWeight: '500',
  },
};

export default NotificacionCard;