/** Caminhos no Firestore (iguais aos do app original). */
export const caminhos = (uid: string) => ({
  perfil: `users/${uid}`,
  plano: `users/${uid}/dados/plano`,
  registros: `users/${uid}/registros`,
  dias: `users/${uid}/dias`,
  dietas: `users/${uid}/dietas`,
  avaliacoes: `users/${uid}/avaliacoes`,
  fotos: `users/${uid}/fotos`,
  comentarios: 'comentarios',
  admin: `admins/${uid}`,
});
export type Caminhos = ReturnType<typeof caminhos>;
