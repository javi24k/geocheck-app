import { db } from './firebaseConfig';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export const registrarLog = async (
  usuario: { uid: string, nombre: string, correo: string },
  accion: string,
  detalle: string,
  nivel: 'Normal' | 'Crítico'
) => {
  try {
    await addDoc(collection(db, "auditoria"), {
      administrador: usuario.uid,
      nombreReal: usuario.nombre,
      correo: usuario.correo,
      accion: accion,
      detalle: detalle,
      nivel: nivel,
      fechaHora: serverTimestamp() // Esto garantiza el orden cronológico
    });
  } catch (error) {
    console.error("Error al registrar log:", error);
  }
};