// src/constants/beacon.constants.ts


export const USER_ROLES = {
    ADMINISTRADOR: 'admin',
    DOCENTE: 'docente',
    ALUMNO: 'alumno'
};

// Definimos los niveles de prioridad para el Log de Auditoría
export type PrioridadLog = 'General' | 'Advertencia' | 'Prioritario' | 'Crítico';

export const getRolByEmail = (email: string | null | undefined): string => {
    if (!email) return 'Invitado';
    if (email.endsWith('@duocuc.cl')) return USER_ROLES.ADMINISTRADOR;
    return USER_ROLES.DOCENTE;
};