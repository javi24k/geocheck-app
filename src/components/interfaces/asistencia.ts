import { Timestamp } from 'firebase/firestore';

export interface Asistencia {
  id?: string;
  estudianteNombre: string;
  estudianteId: string;
  estado: "Presente" | "Ausente" | "Atrasado";
  sala: string;
  sigla: string;
  fecha: Timestamp;
  metodo: string;
}

export interface Horario {
  docenteId: string;
  sala: string;
  sigla: string;
  bloqueInicio: string; // "14:15"
  bloqueFin: string;    // "15:45"
  diaSemana: number;    // 0=Dom, 1=Lun...
}