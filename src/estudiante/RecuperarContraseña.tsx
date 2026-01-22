import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../services/firebaseConfig'; // Ruta corregida según estructura previa
import { sendPasswordResetEmail } from 'firebase/auth';
import logoGeo from '../assets/logo.png';

const RecuperarContrasena: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  const handleRestablecer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validación de dominio institucional
    if (!email.toLowerCase().endsWith('@duocuc.cl')) {
      setError("Por favor, usa tu correo institucional @duocuc.cl");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      setEnviado(true);
    } catch (err: any) {
      if (err.code === 'auth/user-not-found') {
        setError("Este correo no está registrado en el sistema.");
      } else {
        setError("Error al enviar el correo. Revisa tu conexión.");
      }
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={{ textAlign: 'center' }}>
          <img src={logoGeo} alt="GeoCheck" style={{ width: '130px', marginBottom: '10px' }} />
        </div>

        <h1 style={styles.title}>GeoCheck</h1>
        
        {!enviado ? (
          <form onSubmit={handleRestablecer}>
            <p style={styles.text}>Ingresa tu correo para recibir un enlace oficial de cambio de contraseña.</p>
            
            <div style={{ textAlign: 'left', marginBottom: '15px' }}>
              <label style={styles.label}>Correo institucional</label>
              <input 
                type="email" 
                placeholder="ejemplo@duocuc.cl" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={styles.input}
                required 
              />
            </div>

            {error && <span style={styles.error}>{error}</span>}
            
            <button type="submit" style={styles.button}>Enviar enlace de recuperación</button>
            
            <div style={{ textAlign: 'center', marginTop: '15px' }}>
              <span onClick={() => navigate('/')} style={styles.linkVolver}>
                Volver al inicio
              </span>
            </div>
          </form>
          
        ) : (
          <div>
            <div style={{ fontSize: '50px', marginBottom: '10px' }}>📧</div>
            <h3 style={{ color: '#28a745', marginBottom: '10px' }}>¡Enlace Enviado!</h3>
            <p style={styles.text}>Hemos enviado las instrucciones a tu correo institucional.</p>
            
            <div style={styles.spamNotice}>
              <p style={{ margin: '0 0 5px 0' }}><strong>⚠️ ¿No encuentras el correo?</strong></p>
              <p style={{ margin: 0 }}>Revisa la carpeta de <strong>Correo no deseado (Spam)</strong> o la pestaña "Otros" de tu Gmail.</p>
            </div>

            <div style={{ textAlign: 'center', marginTop: '15px' }}>
              <span onClick={() => navigate('/')} style={styles.linkVolver}>
                Volver al inicio
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f4f7f9' },
  card: { backgroundColor: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', width: '100%', maxWidth: '400px', textAlign: 'center' },
  title: { color: '#003366', marginBottom: '20px', fontSize: '24px', fontWeight: 'bold' },
  label: { fontSize: '14px', fontWeight: '600', display: 'block', marginBottom: '5px' },
  input: { width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ddd', boxSizing: 'border-box' },
  button: { width: '100%', padding: '14px', backgroundColor: '#003366', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', marginTop: '10px', fontWeight: 'bold' },
  text: { fontSize: '14px', color: '#666', marginBottom: '20px' },
  linkVolver: { 
    color: '#6c757d',
    fontSize: '14px',
    cursor: 'pointer',
    textDecoration: 'underline'
  },
  error: { color: '#dc3545', fontSize: '12px', display: 'block', marginBottom: '10px' },
  spamNotice: { 
    backgroundColor: '#fff3cd', 
    color: '#856404', 
    padding: '15px', 
    borderRadius: '8px', 
    fontSize: '13px', 
    marginBottom: '20px', 
    border: '1px solid #ffeeba',
    textAlign: 'left'
  }
};

export default RecuperarContrasena;