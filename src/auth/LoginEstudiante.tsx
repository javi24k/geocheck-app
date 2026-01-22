import React, { useState } from 'react';
import { auth } from '../services/firebaseConfig';
// IMPORTANTE: Añadimos setPersistence y los tipos de persistencia
import { 
  signInWithEmailAndPassword, 
  setPersistence, 
  browserLocalPersistence, 
  browserSessionPersistence 
} from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png'; 

const LoginEstudiante: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mantenerSesion, setMantenerSesion] = useState(false); // Estado para el checkbox
  const navigate = useNavigate();

  const validEmail = email.endsWith('@duocuc.cl');

  const getEmailStatus = () => {
    if (email === '') return { color: '#6c757d', text: 'Ingresa tu correo institucional', border: '#ccc' };
    return validEmail 
      ? { color: '#28a745', text: '✔ Correcto', border: '#28a745' }
      : { color: '#dc3545', text: '✘ Incorrecto: debe ingresar correo institucional "@duocuc.cl"', border: '#dc3545' };
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validEmail) {
      setError("Correo o contraseña incorrectos. Inténtalo de nuevo.");
      return;
    }

    try {
      // --- LÓGICA DE PERSISTENCIA AÑADIDA ---
      // browserLocalPersistence: La sesión se mantiene aunque se cierre el APK.
      // browserSessionPersistence: La sesión se cierra al cerrar la aplicación.
      const persistencia = mantenerSesion ? browserLocalPersistence : browserSessionPersistence;
      
      await setPersistence(auth, persistencia);
      // -------------------------------------

      // Iniciamos sesión en Firebase
      await signInWithEmailAndPassword(auth, email, password);
      
      // Redirección a la ruta de Inicio
      navigate('/inicio'); 
      
    } catch (err: any) {
      setError("Correo o contraseña incorrectos. Inténtalo de nuevo.");
    }
  };

  const emailStatus = getEmailStatus();

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        
        {/* logo */}
        <img src={logo} alt="Logo GeoCheck" style={styles.logoImage} />
        
        <h1 style={styles.logo}>¡Bienvenido!</h1>

        <form onSubmit={handleLogin}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Correo institucional</label>
            <input
              type="email"
              value={email}
              placeholder="ejemplo@duocuc.cl"
              style={{ ...styles.input, borderColor: emailStatus.border }}
              onChange={(e) => setEmail(e.target.value)}
            />
            <small style={{ color: emailStatus.color, display: 'block', marginTop: '5px', fontSize: '12px' }}>
              {emailStatus.text}
            </small>
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Contraseña</label>
            <input
              type="password"
              value={password}
              placeholder="Contraseña"
              style={{ ...styles.input, borderColor: '#ccc' }}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div style={styles.checkboxGroup}>
            <input 
                type="checkbox" 
                id="keep-open" 
                checked={mantenerSesion}
                onChange={(e) => setMantenerSesion(e.target.checked)} 
            />
            <label htmlFor="keep-open" style={styles.checkboxLabel}>
                Acepto mantener inicio de sesión abierto
            </label>
          </div>

          <div style={styles.warningBox}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <span style={{ fontSize: '18px' }}>⚠️</span>
              <div>
                <strong style={{ fontSize: '13px', color: '#856404' }}>Aviso Importante:</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#856404', lineHeight: '1.4' }}>
                  Estimado estudiante, este es el nuevo sistema para registrar su asistencia, por lo tanto debe de mantener su sesión abierta para un registro exitoso.
                </p>
              </div>
            </div>
          </div>

          {error && <div style={styles.errorBanner}>{error}</div>}

          <button type="submit" style={styles.button}>Iniciar Sesión</button>
        </form>

        <div style={styles.footerLinks}>
          <p onClick={() => navigate('/recuperar')} style={styles.link}>¿Olvidaste tu contraseña? Recuperar aquí</p>
          <hr style={styles.hr} />
          <p style={{ fontSize: '14px', color: '#666', textAlign: 'center', marginTop: '20px' }}>
            ¿Aún no tienes cuenta?{' '}
            <span 
              onClick={() => navigate('/registro-estudiante')} 
              style={{
                color: '#003366', 
                fontWeight: 'bold', 
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Regístrate aquí
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

// ... estilos se mantienen iguales ...
const styles = {
  container: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f4f7f9' },
  card: { backgroundColor: 'white', padding: '40px', borderRadius: '20px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', width: '100%', maxWidth: '420px', textAlign: 'center' as 'center' },
  logoImage: { width: '130px', height: 'auto', marginBottom: '15px', display: 'block', marginLeft: 'auto', marginRight: 'auto' },
  logo: { color: '#003366', fontSize: '32px', marginBottom: '30px', fontWeight: 'bold' as 'bold' },
  inputGroup: { marginBottom: '20px', textAlign: 'left' as 'left' },
  label: { display: 'block', fontSize: '14px', marginBottom: '8px', color: '#333', fontWeight: 'bold' as 'bold' },
  input: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid', outline: 'none', boxSizing: 'border-box' as 'border-box' },
  checkboxGroup: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', textAlign: 'left' as 'left' },
  checkboxLabel: { fontSize: '13px', color: '#555' },
  warningBox: { backgroundColor: '#fff9e6', border: '1px solid #ffeeba', padding: '15px', borderRadius: '12px', marginBottom: '20px', textAlign: 'left' as 'left' },
  errorBanner: { backgroundColor: '#f8d7da', color: '#721c24', padding: '12px', borderRadius: '10px', marginBottom: '20px', fontSize: '13px', textAlign: 'center' as 'center', border: '1px solid #f5c6cb' },
  button: { width: '100%', padding: '15px', backgroundColor: '#003366', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' as 'bold', fontSize: '16px' },
  footerLinks: { marginTop: '25px' },
  link: { color: '#003366', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' as 'underline' },
  registerLink: { color: '#003366', cursor: 'pointer', fontWeight: 'bold' as 'bold', textDecoration: 'underline' as 'underline' },
  hr: { border: '0', borderTop: '1px solid #eee', margin: '20px 0' }
};

export default LoginEstudiante;