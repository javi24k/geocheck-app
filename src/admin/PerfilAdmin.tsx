import React, { useEffect, useState } from 'react';
import {  FaArrowLeft, FaEnvelope, FaIdCard, FaSave, FaPhoneAlt, FaBriefcase, FaCamera } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../services/firebaseConfig';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

const PerfilAdmin: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [previewFoto, setPreviewFoto] = useState<string | null>(null);
  
  const [user, setUser] = useState({
    nombre: "",
    correo: "",
    rol: "",
    sede: "",
    telefono: "",
    especialidad: ""
  });

  useEffect(() => {
    const cargarPerfil = async () => {
      auth.onAuthStateChanged(async (currentUser) => {
        if (currentUser) {
          try {
            const docRef = doc(db, 'usuarios', currentUser.uid);
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
              const data = docSnap.data();
              setUser({
                nombre: `${data.nombre || ''} ${data.apellidoPaterno || ''}`.trim() ,
                correo: data.email || currentUser.email || "",
                rol: data.tipo || "Administrativo",
                sede: data.sede || "Sede Plaza Vespucio",
                telefono: data.telefono || "+56",
                especialidad: data.especialidad || ""
              });
              if (data.foto) setPreviewFoto(data.foto);
            }
          } catch (error) {
            console.error("Error al cargar perfil:", error);
          }
        } else {
          navigate('/login');
        }
        setLoading(false);
      });
    };
    cargarPerfil();
  }, [navigate]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewFoto(event.target?.result as string);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleUpdate = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    setUpdating(true);
    try {
      const docRef = doc(db, 'usuarios', currentUser.uid);
      await updateDoc(docRef, { 
        telefono: user.telefono,
        especialidad: user.especialidad,
        foto: previewFoto
      });
      alert("✅ Perfil actualizado con éxito");
    } catch (error) {
      alert("❌ Error al actualizar");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: '#003366' }}>
      <h3>Cargando perfil institucional...</h3>
    </div>
  );

  return (
    <div style={styles.container}>
      {/* Botón Volver Responsivo */}
      <button 
        onClick={() => navigate('/admin/home')} 
        style={styles.backArrowBtn} 
        title="Volver"
      >
        <FaArrowLeft size={18} color="#003366" />
      </button>

      <header style={styles.header}>
        <h1 style={styles.title}>Mi Perfil</h1>
        <p style={styles.subtitle}>
          Bienvenido/a <strong>{user.nombre}</strong>, aquí puedes administrar tu información personal.
        </p>
      </header>

      <div style={styles.card}>
        {/* Círculo de Foto Grande */}
        <div style={styles.avatarContainer}>
          <div style={styles.circle}>
            {previewFoto ? (
              <img src={previewFoto} alt="Perfil" style={styles.profileImg} />
            ) : (
              <div style={styles.initialsPlaceholder}>
                {user.nombre.charAt(0).toUpperCase()}
              </div>
            )}
            <label htmlFor="file-input-admin" style={styles.editIcon}>
              <FaCamera size={18} color="white" />
            </label>
            <input 
              id="file-input-admin" 
              type="file" 
              accept="image/*" 
              onChange={handleFileChange} 
              style={{ display: 'none' }} 
            />
          </div>
        </div>

        <div style={styles.infoGrid}>
          {/* Campo Especialidad Profesional */}
          <div style={styles.inputGroup}>
            <label style={styles.label}><FaBriefcase /> Especialidad Profesional</label>
            <input 
              style={{...styles.input, backgroundColor: '#fff', border: '2px solid #00336633'}} 
              value={user.especialidad} 
              onChange={(e) => setUser({...user, especialidad: e.target.value})}
              placeholder="Ej: Gestión Académica / TI"
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}><FaEnvelope /> Correo Institucional</label>
            <input style={styles.input} value={user.correo} disabled />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}><FaIdCard /> Sede / Centro de Costo</label>
            <input style={styles.input} value={user.sede} disabled />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}><FaPhoneAlt /> Teléfono de Contacto</label>
            <input 
              style={{...styles.input, backgroundColor: '#fff', border: '2px solid #00336633'}} 
              value={user.telefono} 
              onChange={(e) => setUser({...user, telefono: e.target.value})}
            />
          </div>
        </div>

        <button 
          style={{...styles.saveBtn, opacity: updating ? 0.7 : 1}} 
          onClick={handleUpdate}
          disabled={updating}
        >
          <FaSave /> {updating ? 'Guardando...' : 'Actualizar Información'}
        </button>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: { padding: '20px', backgroundColor: '#f8fafc', minHeight: '100vh', fontFamily: "'Inter', sans-serif", position: 'relative', paddingTop: '80px' },
  backArrowBtn: {
    position: 'absolute', top: '25px', left: '25px',
    width: '45px', height: '45px', borderRadius: '50%',
    backgroundColor: '#ffffff', border: '1px solid #e2e8f0', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', zIndex: 10
  },
  header: { marginBottom: '30px', textAlign: 'center' },
  title: { color: '#003366', fontSize: '32px', fontWeight: 'bold', margin: 0 },
  subtitle: { color: '#64748b', marginTop: '8px', fontSize: '16px' },
  card: { backgroundColor: 'white', maxWidth: '500px', margin: '0 auto', padding: '40px', borderRadius: '28px', boxShadow: '0 15px 35px rgba(0,0,0,0.05)' },
  
  avatarContainer: { display: 'flex', justifyContent: 'center', marginBottom: '30px' },
  circle: { 
    width: '160px', height: '160px', borderRadius: '50%', border: '5px solid #003366', 
    display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
    backgroundColor: '#003366', boxShadow: '0 8px 20px rgba(0,51,102,0.2)'
  },
  profileImg: { width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' },
  initialsPlaceholder: { color: 'white', fontSize: '60px', fontWeight: 'bold' },
  editIcon: {
    position: 'absolute', bottom: '8px', right: '8px', backgroundColor: '#003366',
    width: '38px', height: '38px', borderRadius: '50%', display: 'flex', alignItems: 'center',
    justifyContent: 'center', cursor: 'pointer', border: '3px solid white'
  },

  infoGrid: { display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '30px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left' },
  label: { fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'flex', alignItems: 'center', gap: '8px' },
  input: { padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#f1f5f9', fontSize: '15px', outline: 'none' },
  saveBtn: { 
    width: '100%', padding: '16px', backgroundColor: '#003366', color: 'white', 
    border: 'none', borderRadius: '16px', cursor: 'pointer', fontWeight: '700', 
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' 
  }
};

export default PerfilAdmin;