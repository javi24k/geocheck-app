import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebaseConfig'; 
import { 
  FaArrowLeft, FaSave, FaUserCircle,  
  FaEnvelope, FaIdCard, FaPhoneAlt, FaGraduationCap, FaCamera 
} from 'react-icons/fa';

interface PerfilProps {
  uid: string;
  onLogout: () => void;
}

const PerfilEstudiante: React.FC<PerfilProps> = ({ uid }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [perfil, setPerfil] = useState<any>(null);
  const [telefono, setTelefono] = useState('');
  const [previewFoto, setPreviewFoto] = useState<string | null>(null);

  useEffect(() => {
    const fetchPerfil = async () => {
      if (uid) {
        try {
          const snap = await getDoc(doc(db, 'usuarios', uid));
          if (snap.exists()) {
            const data = snap.data();
            setPerfil(data);
            setTelefono(data.telefono || '+56');
            if (data.foto) setPreviewFoto(data.foto);
          }
        } catch (error) {
          console.error("Error al cargar perfil:", error);
        }
      }
      setLoading(false);
    };
    fetchPerfil();
  }, [uid]);

  // Maneja el cambio de imagen y la previsualización
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Validar tamaño (opcional, recomendado para Firestore < 1MB)
      if (file.size > 1048487) {
        alert("La imagen es muy pesada. Intenta con una de menos de 1MB.");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewFoto(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Guarda teléfono e imagen en Firebase
  const guardarCambios = async () => {
    setIsSaving(true);
    try {
      const userRef = doc(db, 'usuarios', uid);
      await updateDoc(userRef, { 
        telefono: telefono,
        foto: previewFoto // Se actualiza con la nueva imagen (o la actual)
      });
      alert("¡Perfil actualizado correctamente!");
    } catch (error) {
      console.error("Error al actualizar:", error);
      alert("Error al guardar los cambios.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div style={styles.loading}>Cargando perfil institucional...</div>;

  return (
    <div style={styles.container}>
      {/* Botón Volver Responsivo */}
      <button onClick={() => navigate('/inicio')} style={styles.backArrowBtn} title="Volver">
        <FaArrowLeft size={18} color="#003366" />
      </button>

      <header style={styles.header}>
        <h1 style={styles.title}>Mi Perfil</h1>
        <p style={styles.subtitle}>
          Bienvenido/a <strong>{perfil?.nombre || 'Estudiante'}</strong>, aquí puedes administrar tu información personal.
        </p>
      </header>

      <div style={styles.card}>
        {/* Sección de Avatar Grande */}
        <div style={styles.avatarContainer}>
          <div style={styles.circle}>
            {previewFoto ? (
              <img src={previewFoto} alt="Perfil" style={styles.profileImg} />
            ) : (
              <FaUserCircle size={140} color="#003366" />
            )}
            <label htmlFor="file-input" style={styles.editIcon}>
              <FaCamera size={18} color="white" />
            </label>
            <input 
              id="file-input" 
              type="file" 
              accept="image/*" 
              onChange={handleFileChange} 
              style={{ display: 'none' }} 
            />
          </div>
        </div>

        <div style={styles.infoGrid}>
          <div style={styles.inputGroup}>
            <label style={styles.label}><FaGraduationCap /> Carrera Académica</label>
            <input style={styles.input} value={perfil?.carrera || "Ingeniería en Informática"} disabled />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}><FaEnvelope /> Correo Institucional</label>
            <input style={styles.input} value={perfil?.email || ''} disabled />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}><FaIdCard /> Sede Asignada</label>
            <input style={styles.input} value="Sede Plaza Vespucio" disabled />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}><FaPhoneAlt /> Teléfono de Contacto</label>
            <input 
              style={{...styles.input, backgroundColor: '#fff', border: '1px solid #003366'}} 
              value={telefono} 
              onChange={(e) => setTelefono(e.target.value)}
            />
          </div>
        </div>

        <button 
          style={{...styles.saveBtn, opacity: isSaving ? 0.7 : 1}} 
          onClick={guardarCambios}
          disabled={isSaving}
        >
          <FaSave /> {isSaving ? 'Guardando...' : 'Guardar Cambios'}
        </button>

        
      </div>
    </div>
  );
};

const styles: any = {
  container: { padding: '20px', backgroundColor: '#f4f7f9', minHeight: '100vh', position: 'relative', paddingTop: '60px' },
  loading: { textAlign: 'center', padding: '50px', color: '#003366', fontWeight: 'bold' },
  backArrowBtn: {
    position: 'absolute', top: '20px', left: '20px',
    width: '45px', height: '45px', borderRadius: '50%',
    backgroundColor: '#ffffff', border: '1px solid #dce4ec', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 5px rgba(0,0,0,0.1)', zIndex: 10, outline: 'none'
  },
  header: { marginBottom: '30px', textAlign: 'center' },
  title: { color: '#003366', fontSize: '28px', fontWeight: 'bold', margin: 0 },
  subtitle: { color: '#666', fontSize: '15px', marginTop: '8px' },
  card: { backgroundColor: 'white', maxWidth: '480px', margin: '0 auto', padding: '30px', borderRadius: '24px', boxShadow: '0 8px 30px rgba(0,0,0,0.05)' },
  
  avatarContainer: { display: 'flex', justifyContent: 'center', marginBottom: '30px' },
  circle: { 
    width: '160px', height: '160px', borderRadius: '50%', border: '5px solid #003366', 
    display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
    backgroundColor: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
  },
  profileImg: { width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' },
  editIcon: {
    position: 'absolute', bottom: '8px', right: '8px', backgroundColor: '#003366',
    width: '38px', height: '38px', borderRadius: '50%', display: 'flex', alignItems: 'center',
    justifyContent: 'center', cursor: 'pointer', border: '3px solid white'
  },

  infoGrid: { display: 'flex', flexDirection: 'column', gap: '18px', marginBottom: '25px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '13px', fontWeight: 'bold', color: '#555', display: 'flex', alignItems: 'center', gap: '8px' },
  input: { padding: '12px', borderRadius: '10px', border: '1px solid #ddd', backgroundColor: '#f9f9f9', fontSize: '15px', outline: 'none' },
  saveBtn: { width: '100%', padding: '14px', backgroundColor: '#003366', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', transition: '0.3s' },
  logoutBtn: { width: '100%', padding: '12px', backgroundColor: 'transparent', color: '#dc3545', border: 'none', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '10px' }
};

export default PerfilEstudiante;