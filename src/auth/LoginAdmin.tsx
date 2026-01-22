import React, { useState } from 'react';
import { auth, db } from '../services/firebaseConfig';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'; // Modificación: se añade signOut
import { doc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png'; 

const LoginPersonal: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Validamos que sea uno de los dos dominios permitidos en esta vista
  const esProfesor = email.toLowerCase().endsWith('@profesor.duoc.cl');
  const esAdmin = email.toLowerCase().endsWith('@admin.duoc.cl');
  const emailValido = esProfesor || esAdmin;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 1. Validación de dominio para personal
    if (!emailValido) {
      setError("Use un correo válido (@profesor.duoc.cl o @admin.duoc.cl)");
      return;
    }

    try {
      // 2. Intento de autenticación con Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 3. Verificación de permisos en Firestore
      const userDoc = await getDoc(doc(db, "usuarios", user.uid));

      if (userDoc.exists()) {
        const userData = userDoc.data();
        
        // Verificamos que el rol sea 'administrador'
        if (userData.rol === 2 || userData.rol === 3) {
          navigate('/admin/home');
        } else {
          // Si el dominio es correcto pero el rol no es admin, se expulsa
          await signOut(auth);
          setError("Acceso denegado: No tienes permisos de administrador.");
        }
      } else {
        await signOut(auth);
        setError("Usuario no encontrado en la base de datos de personal.");
      }

    } catch (err: any) {
      console.error("Error en el login admin:", err.code);
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        setError("Correo o contraseña incorrectos.");
      } else {
        setError("Error de conexión. Intente más tarde.");
      }
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <img src={logo} alt="GeoCheck" style={styles.logoImage} />
        <h1 style={styles.logoText}>Personal GeoCheck</h1>

        <form onSubmit={handleLogin}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Correo Institucional</label>
            <input
              type="email"
              placeholder="ejemplo@admin.duoc.cl"
              style={{ 
                ...styles.input, 
                borderColor: email === '' ? '#ccc' : (emailValido ? '#28a745' : '#dc3545') 
              }}
              onChange={(e) => setEmail(e.target.value)}
            />
            {email !== '' && !emailValido && (
              <small style={styles.errorText}>Dominio no autorizado para personal.</small>
            )}
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Contraseña</label>
            <input
              type="password"
              placeholder="••••••••"
              style={styles.input}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div style={styles.errorBanner}>{error}</div>}

          <button type="submit" style={styles.button}>Ingresar al Sistema</button>
        </form>

        <div style={styles.footerLinks}>
          <hr style={styles.hr} />
          <p onClick={() => navigate('/recuperar')} style={styles.link}>
            ¿Olvidaste tu contraseña?
          </p>
        </div>

        <div style={styles.footerLinks}>
          <p onClick={() => navigate('/admin/registro-personal')} style={styles.link}>
            ¿No tienes cuenta? Regístrate aquí
          </p>
          
          <hr style={styles.hr} />
          
        </div>
      </div>
    </div>
  );
};

// --- TUS ESTILOS ORIGINALES ---
const styles = {
  container: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f4f7f9' },
  card: { backgroundColor: 'white', padding: '40px', borderRadius: '25px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', width: '100%', maxWidth: '420px', textAlign: 'center' as 'center' },
  logoImage: { width: '100px', marginBottom: '10px', display: 'block', margin: '0 auto' },
  logoText: { color: '#003366', fontSize: '28px', marginBottom: '30px', fontWeight: 'bold' as 'bold' },
  inputGroup: { marginBottom: '20px', textAlign: 'left' as 'left' },
  label: { display: 'block', fontSize: '14px', marginBottom: '8px', color: '#333', fontWeight: 'bold' as 'bold' },
  input: { width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid #ccc', outline: 'none', boxSizing: 'border-box' as 'border-box' },
  button: { width: '100%', padding: '16px', backgroundColor: '#003366', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' as 'bold', fontSize: '16px' },
  errorBanner: { backgroundColor: '#f8d7da', color: '#721c24', padding: '12px', borderRadius: '10px', marginBottom: '20px', fontSize: '13px' },
  errorText: { color: '#dc3545', fontSize: '11px', marginTop: '5px' },
  footerLinks: { marginTop: '25px' },
  link: { color: '#003366', fontSize: '14px', cursor: 'pointer', textDecoration: 'underline' as 'underline', marginBottom: '10px' },
  hr: { border: '0', borderTop: '1px solid #eee', margin: '15px 0' }
};

export default LoginPersonal;