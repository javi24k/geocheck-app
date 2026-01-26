import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../services/firebaseConfig';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import logo from '../assets/logo.png'; 
import { registrarLog } from '../services/logService';
// --- GENERADOR DE HORARIO ALEATORIO (Misma lógica que el estudiante) ---
const generarHorarioAleatorioDocente = () => {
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
    { nombre: "Programación Móvil", sigla: "PMY2131" }
  ];
  const sedes = ['vespucio', 'boulevard'];
  let horarioFinal: any[] = [];
  let bloquesOcupados: string[] = [];
  
  const seleccion = [...poolDeRamos].sort(() => 0.5 - Math.random()).slice(0, 3);
  seleccion.forEach(ramo => {
    let asignado = false;
    let intentos = 0;
    while (!asignado && intentos < 15) {
      const dia = dias[Math.floor(Math.random() * dias.length)];
      const idx = Math.floor(Math.random() * (bloques.length - 1));
      const b1 = bloques[idx];
      const b2 = bloques[idx + 1];
      if (!bloquesOcupados.includes(`${dia}-${b1}`) && !bloquesOcupados.includes(`${dia}-${b2}`)) {
        const sede = sedes[Math.floor(Math.random() * sedes.length)];
        const sala = `${sede === 'vespucio' ? 'PV' : 'B'}-${Math.floor(Math.random() * 7 + 1)}0${Math.floor(Math.random() * 9 + 1)}`;
        horarioFinal.push(
          { asignatura: ramo.nombre, sigla: ramo.sigla, dia, edificio: sede, sala, bloque: b1 },
          { asignatura: ramo.nombre, sigla: ramo.sigla, dia, edificio: sede, sala, bloque: b2 }
        );
        bloquesOcupados.push(`${dia}-${b1}`, `${dia}-${b2}`);
        asignado = true;
      }
      intentos++;
    }
  });
  return horarioFinal;
};

const RegistroAdmin: React.FC = () => {
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exito, setExito] = useState(false);
  const [form, setForm] = useState({
    nombre: '',
    paterno: '',
    materno: '',
    email: '',
    telefono: '+56', 
    password: '',
  });

  const iniciaConMayuscula = (texto: string) => /^[A-Z]/.test(texto);
  const getValidationState = (valor: string) => {
    if (valor === '') return 'default';
    return iniciaConMayuscula(valor) ? 'success' : 'error';
  };

  const nombreState = getValidationState(form.nombre);
  const paternoState = getValidationState(form.paterno);
  const maternoState = getValidationState(form.materno);
  const esCorreoAdmin = form.email.toLowerCase().endsWith('@admin.duoc.cl');
  const esCorreoProfesor = form.email.toLowerCase().endsWith('@profesor.duoc.cl');
  const esCorreoValido = esCorreoAdmin || esCorreoProfesor;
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

  const handleFinalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formularioApto) return;
    setErrorMsg(null);

    try {
      const res = await createUserWithEmailAndPassword(auth, form.email, form.password);
      const emailLower = form.email.toLowerCase();
      
      let horarioAsignado: any[] = [];
      const bloquesPrueba = [
        "08:31 - 09:10", "09:11 - 09:50", "10:01 - 10:40", "10:41 - 11:20",
        "12:11 - 12:50", "13:01 - 13:40", "13:41 - 14:20", "14:31 - 15:10",
        "15:11 - 15:50", "16:01 - 16:40", "16:41 - 17:20", "17:31 - 18:10",
        "18:11 - 18:50", "19:01 - 19:40", "19:41 - 20:20", "20:31 - 21:10", 
        "21:11 - 21:50", "21:51 - 22:30"
      ];
      const diasPrueba = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

      if (emailLower === 'ignacio.docente@profesor.duoc.cl') {
        horarioAsignado = diasPrueba.flatMap(dia => 
          bloquesPrueba.slice(0, 9).map(bloque => ({
            asignatura: "TEST SISTEMA BEACONS",
            sigla: "TEST-608",
            dia: dia,
            bloque: bloque,
            edificio: "vespucio", 
            sala: "PV-608" 
          }))
        );
      } else if (emailLower === 'pia.docente@profesor.duoc.cl') {
        horarioAsignado = diasPrueba.flatMap(dia => 
          bloquesPrueba.slice(9).map(bloque => ({
            asignatura: "TEST SISTEMA BEACONS",
            sigla: "TEST-608",
            dia: dia,
            bloque: bloque,
            edificio: "vespucio", 
            sala: "PV-608" 
          }))
        );
      } else if (esCorreoProfesor) {
        horarioAsignado = generarHorarioAleatorioDocente();
      }

      await setDoc(doc(db, 'usuarios', res.user.uid), {
        nombre: form.nombre,
        apellidoPaterno: form.paterno,
        apellidoMaterno: form.materno,
        email: form.email,
        telefono: form.telefono,
        rol: esCorreoAdmin ? 2 : 3,
        horario: horarioAsignado,
        tipo: esCorreoAdmin ? "Administrativo" : "Docente",
        fechaRegistro: new Date().toISOString(),
        sede: 'Plaza Vespucio'
      });

      // --- LOG DE AUDITORÍA: REGISTRA NOMBRE Y FECHA ---
      await registrarLog(
        { uid: res.user.uid, nombre: `${form.nombre} ${form.paterno}`, correo: form.email },
        "Registro de Personal",
        `Nuevo perfil creado: ${form.nombre} ${form.paterno} (${esCorreoAdmin ? 'Administrador' : 'Docente'})`,
        "Medio"
      );
      
      setExito(true);
      setTimeout(() => navigate('/admin/login'), 3000);
    } catch (err: any) {
      setErrorMsg(err.code === 'auth/email-already-in-use' ? "Este correo ya está registrado." : "Error: " + err.message);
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

        {exito ? (
          <div style={styles.successWrapper}>
            <div style={styles.circleCheck}>✓</div>
            <h1 style={styles.title}>¡Registro Exitoso!</h1>
            <p style={styles.successP}>Cuenta creada para <strong>{esCorreoAdmin ? 'Administrativo' : 'Docente'}</strong>.</p>
            <div style={styles.loaderLine}><div style={styles.loaderFill}></div></div>
            <p style={styles.smallText}>Redirigiendo al panel de acceso...</p>
          </div>
        ) : (
          <>
            <h1 style={styles.title}>Registro de Personal</h1>
            <form onSubmit={handleFinalizar}>
              
              <div style={styles.inputWrapper}>
                <label style={styles.label}>Nombre</label>
                <input 
                  type="text" placeholder="Ej: Juan" 
                  style={{ ...styles.inputBox, borderColor: nombreState === 'error' ? '#ff4444' : '#dce4ec' }}
                  onChange={(e) => setForm({...form, nombre: e.target.value})}
                  required
                />
                {nombreState === 'error' && <span style={styles.errorText}>Debe iniciar con Mayúscula</span>}
              </div>

              <div style={styles.row}>
                <div style={{...styles.inputWrapper, flex: 1}}>
                  <label style={styles.label}>Ap. Paterno</label>
                  <input type="text" required
                    style={{ ...styles.inputBox, borderColor: paternoState === 'error' ? '#ff4444' : '#dce4ec' }}
                    onChange={(e) => setForm({...form, paterno: e.target.value})} 
                  />
                </div>
                <div style={{...styles.inputWrapper, flex: 1}}>
                  <label style={styles.label}>Ap. Materno</label>
                  <input type="text" required
                    style={{ ...styles.inputBox, borderColor: maternoState === 'error' ? '#ff4444' : '#dce4ec' }}
                    onChange={(e) => setForm({...form, materno: e.target.value})} 
                  />
                </div>
              </div>

              <div style={styles.inputWrapper}>
                <label style={styles.label}>Correo Institucional</label>
                <input 
                  type="email" placeholder="usuario@admin.duoc.cl" 
                  style={{
                    ...styles.inputBox, 
                    borderColor: form.email === '' ? '#dce4ec' : (esCorreoValido ? '#28a745' : '#ff4444')
                  }}
                  onChange={(e) => setForm({...form, email: e.target.value})}
                  required
                />
                <span style={{...styles.subLabel, color: esCorreoValido ? '#28a745' : '#888'}}>
                  @admin.duoc.cl o @profesor.duoc.cl
                </span>
              </div>

              <div style={styles.inputWrapper}>
                <label style={styles.label}>Teléfono</label>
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
                Registrar Personal
              </button>
            </form>
            <button onClick={() => navigate('/admin/login')} style={styles.linkBtn}>Ya tengo cuenta</button>
          </>
        )}
      </div>
    </div>
  );
};

const styles: any = {
  container: { backgroundColor: '#f0f4f8', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', fontFamily: "'Segoe UI', sans-serif" },
  card: { backgroundColor: '#ffffff', width: '100%', maxWidth: '420px', borderRadius: '30px', padding: '30px', boxShadow: '0 15px 35px rgba(0,0,0,0.08)' },
  logoImage: { width: '120px', marginBottom: '10px', display: 'block', marginLeft: 'auto', marginRight: 'auto' },
  title: { color: '#003366', textAlign: 'center', fontSize: '24px', fontWeight: 'bold', marginBottom: '20px' },
  inputWrapper: { marginBottom: '12px', display: 'flex', flexDirection: 'column' },
  label: { fontWeight: 'bold', fontSize: '14px', marginBottom: '4px', color: '#334155' },
  subLabel: { fontSize: '10px', marginTop: '4px' },
  errorText: { color: '#ff4444', fontSize: '10px', marginTop: '4px' },
  inputBox: { width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #dce4ec', fontSize: '14px', outline: 'none', boxSizing: 'border-box', transition: '0.3s' },
  row: { display: 'flex', gap: '10px' },
  requirementsBox: { backgroundColor: '#f8fafc', padding: '10px', borderRadius: '12px', marginTop: '8px', border: '1px solid #edf2f7' },
  reqItem: { margin: '2px 0', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' },
  mainBtn: { width: '100%', padding: '14px', color: 'white', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: 'bold', marginTop: '10px', transition: '0.3s' },
  linkBtn: { width: '100%', background: 'none', border: 'none', color: '#64748b', textDecoration: 'underline', marginTop: '15px', cursor: 'pointer', fontSize: '13px' },
  errorAlert: { position: 'fixed', top: '20px', backgroundColor: '#ef4444', color: 'white', padding: '12px 20px', borderRadius: '12px', zIndex: 1000, display: 'flex', gap: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
  closeAlert: { background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontWeight: 'bold' },
  successWrapper: { textAlign: 'center', padding: '10px 0' },
  circleCheck: { width: '60px', height: '60px', backgroundColor: '#22c55e', color: 'white', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '30px', margin: '0 auto 15px' },
  successP: { fontSize: '15px', color: '#475569', marginBottom: '20px' },
  loaderLine: { width: '100%', height: '4px', backgroundColor: '#f1f5f9', borderRadius: '2px', overflow: 'hidden', marginBottom: '10px' },
  loaderFill: { width: '100%', height: '100%', backgroundColor: '#003366', animation: 'load 3s linear forward' },
  smallText: { fontSize: '12px', color: '#94a3b8' }
};

export default RegistroAdmin;