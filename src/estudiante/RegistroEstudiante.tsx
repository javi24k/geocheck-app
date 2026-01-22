import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../services/firebaseConfig';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import logo from '../assets/logo.png'; 

// --- GENERADOR DE HORARIO (SIN CAMBIOS) ---
const generarHorarioAleatorio = () => {
  const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
  const bloques = [
    "08:31 - 09:10", "09:11 - 09:50", "10:01 - 10:40", "10:41 - 11:20",
    "12:11 - 12:50", "13:01 - 13:40", "13:41 - 14:20", "14:31 - 15:10",
    "15:11 - 15:50", "16:01 - 16:40", "16:41 - 17:20", "17:31 - 18:10",
    "18:11 - 18:50"
  ];
  const poolDeRamos = [
    { nombre: "Minería de Datos", sigla: "MDY3131" },
    { nombre: "Calidad de Software", sigla: "CSY4111" },
    { nombre: "Arquitectura de Sistemas", sigla: "ASY4131" },
    { nombre: "Ética Profesional", sigla: "ETY1111" },
    { nombre: "Inglés Intermedio", sigla: "INI5111" },
    { nombre: "Programación Móvil", sigla: "PMY2131" },
    { nombre: "BPM", sigla: "BIY5121" },
    { nombre: "SEGURIDAD EN SISTEMAS", sigla: "ASY6131" }
  ];
  const sedes = ['vespucio', 'boulevard'];
  let horarioFinal: any[] = [];
  let bloquesOcupados: string[] = [];
  const seleccion = [...poolDeRamos].sort(() => 0.5 - Math.random()).slice(0, 4);
  seleccion.forEach(ramo => {
    let asignado = false;
    let intentos = 0;
    while (!asignado && intentos < 20) {
      const dia = dias[Math.floor(Math.random() * dias.length)];
      const idx = Math.floor(Math.random() * (bloques.length - 1));
      const b1 = bloques[idx];
      const b2 = bloques[idx + 1];
      if (!bloquesOcupados.includes(`${dia}-${b1}`) && !bloquesOcupados.includes(`${dia}-${b2}`)) {
        const sede = sedes[Math.floor(Math.random() * sedes.length)];
        const sala = `${sede === 'vespucio' ? 'PV' : 'B'}-${Math.floor(Math.random() * 7 + 1)}0${Math.floor(Math.random() * 9 + 1)}`;
        const claseBase = { asignatura: ramo.nombre, sigla: ramo.sigla, dia, edificio: sede, sala };
        horarioFinal.push({ ...claseBase, bloque: b1 }, { ...claseBase, bloque: b2 });
        bloquesOcupados.push(`${dia}-${b1}`, `${dia}-${b2}`);
        asignado = true;
      }
      intentos++;
    }
  });
  return horarioFinal;
};

const RegistroEstudiante: React.FC = () => {
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    nombre: '',
    paterno: '',
    materno: '',
    email: '',
    telefono: '+56', 
    password: '',
    carrera: 'Ingeniería en Informática'
  });

  // --- VALIDACIONES ORIGINALES ---
  const iniciaConMayuscula = (texto: string) => /^[A-Z]/.test(texto);
  const getValidationState = (valor: string) => {
    if (valor === '') return 'default';
    return iniciaConMayuscula(valor) ? 'success' : 'error';
  };
  const nombreState = getValidationState(form.nombre);
  const paternoState = getValidationState(form.paterno);
  const maternoState = getValidationState(form.materno);
  const esCorreoValido = form.email.toLowerCase().endsWith('@duocuc.cl');
  const tieneLargo = form.password.length >= 6;
  const tieneMayuscula = /[A-Z]/.test(form.password);
  const tieneSimbolo = /[!@#$.;_=%^&*]/.test(form.password);
  const esClaveValida = tieneLargo && tieneMayuscula && tieneSimbolo;
  const esTelefonoValido = form.telefono.length === 12;

  const formularioApto = 
    nombreState === 'success' && 
    paternoState === 'success' && 
    maternoState === 'success' && 
    esCorreoValido && esClaveValida && esTelefonoValido;

  const handleTelefonoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value.startsWith('+56') && /^\+56\d*$/.test(value) && value.length <= 12) {
      setForm({ ...form, telefono: value });
    }
  };

  const getBorderColor = (state: string) => {
    if (state === 'success') return '#28a745';
    if (state === 'error') return '#ff4444';
    return '#dce4ec';
  };

  const handleFinalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formularioApto) return;
    setErrorMsg(null);

    try {
      const res = await createUserWithEmailAndPassword(auth, form.email, form.password);
      
      let horarioFinal;

      if (form.email.toLowerCase() === 'user.prueba@duocuc.cl') {
        const diasPrueba = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
        const bloquesPrueba = [
          "08:31 - 09:10", "09:11 - 09:50", "10:01 - 10:40", "10:41 - 11:20",
          "12:11 - 12:50", "13:01 - 13:40", "13:41 - 14:20", "14:31 - 15:10",
          "15:11 - 15:50", "16:01 - 16:40", "16:41 - 17:20", "17:31 - 18:10",
          "18:11 - 18:50", "19:01 - 19:40", "19:41 - 20:20", "20:31 - 21:10", 
          "21:11 - 21:50", "21:51 - 22:30"
        ];

        horarioFinal = diasPrueba.flatMap(dia => 
          bloquesPrueba.map(bloque => ({
            asignatura: "TEST SISTEMA BEACONS",
            sigla: "TEST-608",
            dia: dia,
            bloque: bloque,
            edificio: "vespucio", 
            sala: "PV-608"       
          }))
        );
      } else {
        horarioFinal = generarHorarioAleatorio();
      }

      await setDoc(doc(db, 'usuarios', res.user.uid), {
        nombre: form.nombre,
        apellidoPaterno: form.paterno,
        apellidoMaterno: form.materno,
        email: form.email,
        telefono: form.telefono,
        carrera: form.carrera,
        rol: 1, // Se mantiene numérico para coincidir con App.tsx
        horario: horarioFinal,
        sede: 'Plaza Vespucio'
      });
      
      navigate('/inicio');
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        setErrorMsg("Este correo ya está registrado. Intenta con otro o inicia sesión.");
      } else {
        setErrorMsg("Ocurrió un error al registrar: " + err.message);
      }
    }
  };

  return (
    <div style={styles.container}>
      {errorMsg && (
        <div style={styles.errorAlert}>
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} style={styles.closeAlert}>✕</button>
        </div>
      )}

      <div style={styles.card}>
        <img src={logo} alt="Logo GeoCheck" style={styles.logoImage} />
        <h1 style={styles.title}>Crear Cuenta Estudiante</h1>

        <form onSubmit={handleFinalizar}>
          <div style={styles.inputWrapper}>
            <label style={styles.label}>Primer Nombre</label>
            <input 
              type="text" placeholder="Ej: Pedro" 
              style={{
                ...styles.inputBox,
                borderColor: getBorderColor(nombreState),
                color: nombreState === 'error' ? '#ff4444' : '#333'
              }}
              onChange={(e) => setForm({...form, nombre: e.target.value})}
              required
            />
            <span style={{
              ...styles.subLabel, 
              color: nombreState === 'error' ? '#ff4444' : (nombreState === 'success' ? '#28a745' : '#888')
            }}>
              {nombreState === 'error' ? '¡Incorrecto! Debe iniciar con Mayúscula' : 'Inicia con Mayúscula'}
            </span>
          </div>

          <div style={styles.row}>
            <div style={{...styles.inputWrapper, flex: 1}}>
              <label style={styles.label}>Ap. Paterno</label>
              <input type="text" required
                style={{
                  ...styles.inputBox,
                  borderColor: getBorderColor(paternoState),
                  color: paternoState === 'error' ? '#ff4444' : '#333'
                }}
                onChange={(e) => setForm({...form, paterno: e.target.value})} 
              />
              <span style={{
                ...styles.subLabel, 
                color: paternoState === 'error' ? '#ff4444' : (paternoState === 'success' ? '#28a745' : '#888')
              }}>
                {paternoState === 'error' ? 'Incorrecto' : 'Inicia con Mayúscula'}
              </span>
            </div>
            <div style={{...styles.inputWrapper, flex: 1}}>
              <label style={styles.label}>Ap. Materno</label>
              <input type="text" required
                style={{
                  ...styles.inputBox,
                  borderColor: getBorderColor(maternoState),
                  color: maternoState === 'error' ? '#ff4444' : '#333'
                }}
                onChange={(e) => setForm({...form, materno: e.target.value})} 
              />
              <span style={{
                ...styles.subLabel, 
                color: maternoState === 'error' ? '#ff4444' : (maternoState === 'success' ? '#28a745' : '#888')
              }}>
                {maternoState === 'error' ? 'Incorrecto' : 'Inicia con Mayúscula'}
              </span>
            </div>
          </div>

          <div style={styles.inputWrapper}>
            <label style={styles.label}>Carrera</label>
            <select 
              style={styles.inputBox}
              value={form.carrera}
              onChange={(e) => setForm({...form, carrera: e.target.value})}
            >
              <option value="Ingeniería en Informática">Ingeniería en Informática</option>
            </select>
          </div>

          <div style={styles.inputWrapper}>
            <label style={styles.label}>Correo Institucional</label>
            <input 
              type="email" placeholder="usuario@duocuc.cl" 
              style={{
                ...styles.inputBox, 
                borderColor: form.email === '' ? '#dce4ec' : (esCorreoValido ? '#28a745' : '#ff4444')
              }}
              onChange={(e) => setForm({...form, email: e.target.value})}
              required
            />
            <span style={{...styles.subLabel, color: form.email !== '' && esCorreoValido ? '#28a745' : '#888'}}>
                {form.email !== '' && !esCorreoValido ? '¡Debe ser @duocuc.cl!' : 'usuario@duocuc.cl'}
            </span>
          </div>

          <div style={styles.inputWrapper}>
            <label style={styles.label}>Teléfono Móvil</label>
            <input 
              type="text" value={form.telefono} 
              style={{...styles.inputBox, borderColor: esTelefonoValido ? '#28a745' : '#dce4ec'}}
              onChange={handleTelefonoChange} required
            />
          </div>

          <div style={styles.inputWrapper}>
            <label style={styles.label}>Contraseña</label>
            <input 
              type="password" style={styles.inputBox}
              onChange={(e) => setForm({...form, password: e.target.value})}
              required
            />
            <div style={styles.requirementsBox}>
              <p style={{...styles.reqItem, color: tieneLargo ? '#28a745' : '#888'}}>{tieneLargo ? '●' : '○'} Mínimo 6 caracteres</p>
              <p style={{...styles.reqItem, color: tieneMayuscula ? '#28a745' : '#888'}}>{tieneMayuscula ? '●' : '○'} Una Mayúscula</p>
              <p style={{...styles.reqItem, color: tieneSimbolo ? '#28a745' : '#888'}}>{tieneSimbolo ? '●' : '○'} 1 Símbolo (@#%)</p>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={!formularioApto}
            style={{
              ...styles.mainBtn,
              backgroundColor: !formularioApto ? '#ccc' : '#003366',
              cursor: !formularioApto ? 'not-allowed' : 'pointer'
            }}
          >
            Finalizar Registro
          </button>
        </form>

        <button onClick={() => navigate('/login')} style={styles.linkBtn}>Volver al inicio</button>
      </div>
    </div>
  );
};

const styles: any = {
  errorAlert: {
    position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)',
    backgroundColor: '#ff4444', color: 'white', padding: '15px 25px', borderRadius: '15px',
    display: 'flex', alignItems: 'center', gap: '15px', boxShadow: '0 10px 20px rgba(0,0,0,0.1)',
    zIndex: 1000, fontSize: '14px', fontWeight: 'bold', width: '90%', maxWidth: '380px'
  },
  closeAlert: { background: 'none', border: 'none', color: 'white', fontSize: '18px', cursor: 'pointer', padding: 0 },
  logoImage: { width: '130px', height: 'auto', marginBottom: '15px', display: 'block', marginLeft: 'auto', marginRight: 'auto' },
  container: { backgroundColor: '#f0f4f8', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', position: 'relative' },
  card: { backgroundColor: '#ffffff', width: '100%', maxWidth: '420px', borderRadius: '35px', padding: '30px', boxShadow: '0 15px 35px rgba(0,0,0,0.05)' },
  title: { color: '#003366', textAlign: 'center', fontSize: '26px', fontWeight: 'bold', marginBottom: '25px' },
  inputWrapper: { marginBottom: '15px', display: 'flex', flexDirection: 'column' },
  label: { fontWeight: 'bold', fontSize: '15px', marginBottom: '2px' },
  subLabel: { fontSize: '12px', marginBottom: '8px' },
  inputBox: { width: '100%', padding: '14px', borderRadius: '15px', border: '1px solid #dce4ec', fontSize: '15px', outline: 'none', boxSizing: 'border-box' },
  row: { display: 'flex', gap: '10px' },
  requirementsBox: { backgroundColor: '#f8f9fa', padding: '12px', borderRadius: '15px', marginTop: '10px' },
  reqItem: { margin: '2px 0', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' },
  mainBtn: { width: '100%', padding: '16px', color: 'white', border: 'none', borderRadius: '15px', fontSize: '16px', fontWeight: 'bold', marginTop: '15px' },
  linkBtn: { width: '100%', background: 'none', border: 'none', color: '#666', textDecoration: 'underline', marginTop: '15px', cursor: 'pointer' }
};

export default RegistroEstudiante;