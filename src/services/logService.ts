// src/services/logService.ts
import { db } from './firebaseConfig';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

// Definimos los tipos permitidos para mantener la consistencia
export type PrioridadLog = 'Riesgo' | 'Prioritario' | 'Medio';

export const registrarLog = async (
  usuario: { uid: string; nombre: string; correo: string },
  accion: string,
  detalle: string,
  prioridad: PrioridadLog
) => {
  try {
    await addDoc(collection(db, "logs"), {
      usuario,
      accion,
      detalle,
      prioridad,
      fecha: serverTimestamp()
    });
    console.log(`✅ Log registrado: ${accion}`);
  } catch (error) {
    console.error("❌ Error al registrar log:", error);
  }
};