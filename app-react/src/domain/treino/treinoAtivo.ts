/** treino em andamento esquecido: começou em outro dia e há mais de 12 horas (quem treina na virada da noite continua) */
export const treinoVencido = (a: { ini: number; data?: string }, hoje: string, agora = Date.now()): boolean => a.data !== hoje && agora - a.ini > 12 * 36e5;
