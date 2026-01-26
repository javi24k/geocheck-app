import React, { useState } from 'react';
import { auth, db } from '../services/firebaseConfig'; // Importamos db para validar el rol
import { 
  signInWithEmailAndPassword, 
  setPersistence, 
  browserLocalPersistence, 
  browserSessionPersistence 
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore'; // Importar funciones de Firestore
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png'; 

const LoginEstudiante: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mantenerSesion, setMantenerSesion] = useState(false);
  const navigate = useNavigate();

  const validEmail = email.endsWith('@duocuc.cl');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validEmail) {
      setError("Debe usar un correo institucional @duocuc.cl");
      return;
    }

    setLoading(true);
    try {
      // 1. Configurar Persistencia
      const persistencia = mantenerSesion ? browserLocalPersistence : browserSessionPersistence;
      await setPersistence(auth, persistencia);

      // 2. Intentar Login en Authentication
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 3. VALIDACIÓN DE ROL EN FIRESTORE
      const docRef = doc(db, "usuarios", user.uid);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.rol === 1) {
          // Es un estudiante, permitimos el paso
          navigate('/inicio'); 
        } else {
          // No es estudiante, cerramos sesión y avisamos
          await auth.signOut();
          setError("Acceso denegado: Esta cuenta no está registrada como estudiante.");
        }
      } else {
        await auth.signOut();
        setError("Error: El perfil de usuario no existe en la base de datos.");
      }
      
    } catch (err: any) {
      console.error("Error login:", err.code);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError("Correo o contraseña incorrectos.");
      } else {
        setError("Error de conexión. Intente más tarde.");
      }
    } finally {
      setLoading(false);
    }
  };

  const getEmailStatus = () => {
    if (email === '') return { color: '#6c757d', text: 'Ingresa tu correo institucional', border: '#ccc' };
    return validEmail 
      ? { color: '#28a745', text: '✔ Formato Correcto', border: '#28a745' }
      : { color: '#dc3545', text: '✘ Debe ser @duocuc.cl', border: '#dc3545' };
  };

  const emailStatus = getEmailStatus();

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <img src={logo} alt="Logo" style={styles.logoImage} />
        <h1 style={styles.logo}>¡Bienvenido!</h1>

        <form onSubmit={handleLogin}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Correo institucional</label>
            <input
              type="email"
              value={email}
              disabled={loading}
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
              disabled={loading}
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
              <span>⚠️</span>
              <div>
                <strong style={{ fontSize: '13px', color: '#856404' }}>Aviso Importante:</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#856404' }}>
                  Debe mantener su sesión abierta para un registro de asistencia exitoso.
                </p>
              </div>
            </div>
          </div>

          {error && <div style={styles.errorBanner}>{error}</div>}

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? "Cargando..." : "Iniciar Sesión"}
          </button>
        </form>

        <div style={styles.footerLinks}>
          <p onClick={() => navigate('/recuperar')} style={styles.link}>¿Olvidaste tu contraseña?</p>
          <hr style={styles.hr} />
          <p style={{ fontSize: '14px', color: '#666', marginTop: '20px' }}>
            ¿Aún no tienes cuenta? <span onClick={() => navigate('/registro-estudiante')} style={styles.registerLink}>Regístrate aquí</span>
          </p>
        </div>
      </div>
    </div>
  );
};

const styles: any = {
  container: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f4f7f9' },
  card: { backgroundColor: 'white', padding: '40px', borderRadius: '20px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', width: '100%', maxWidth: '420px', textAlign: 'center' },
  logoImage: { width: '130px', marginBottom: '15px' },
  logo: { color: '#003366', fontSize: '32px', marginBottom: '30px', fontWeight: 'bold' },
  inputGroup: { marginBottom: '20px', textAlign: 'left' },
  label: { display: 'block', fontSize: '14px', marginBottom: '8px', color: '#333', fontWeight: 'bold' },
  input: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid', outline: 'none', boxSizing: 'border-box' },
  checkboxGroup: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', textAlign: 'left' },
  checkboxLabel: { fontSize: '13px', color: '#555' },
  warningBox: { backgroundColor: '#fff9e6', border: '1px solid #ffeeba', padding: '15px', borderRadius: '12px', marginBottom: '20px', textAlign: 'left' },
  errorBanner: { backgroundColor: '#f8d7da', color: '#721c24', padding: '12px', borderRadius: '10px', marginBottom: '20px', fontSize: '13px', border: '1px solid #f5c6cb' },
  button: { width: '100%', padding: '15px', backgroundColor: '#003366', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px' },
  footerLinks: { marginTop: '25px' },
  link: { color: '#003366', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' },
  registerLink: { color: '#003366', cursor: 'pointer', fontWeight: 'bold', textDecoration: 'underline' },
  hr: { border: '0', borderTop: '1px solid #eee', margin: '20px 0' }
};

export default LoginEstudiante;