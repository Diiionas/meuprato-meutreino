/**
 * Sincronia com a conta (dez/2026). O Firestore grava primeiro no aparelho e depois envia ao servidor; a promessa só
 * termina quando o servidor confirma. Sem internet isso pode levar horas, e as telas que esperavam a promessa (por
 * exemplo, o resumo ao concluir o treino) ficavam paradas. Aqui:
 *  - acompanhar(): conta as gravações ainda não confirmadas (para o aviso "Enviando…" / "guardado neste aparelho");
 *  - semTravar(): a tela segue depois que a gravação já está no aparelho (sem internet, logo; com internet, espera a
 *    confirmação por alguns segundos, para que uma recusa do servidor ainda chegue como erro a quem gravou).
 * Se o servidor recusar uma gravação depois que a tela já seguiu, os ouvintes de erro são avisados.
 */
type Ouvinte = (pendentes: number) => void;
let pend = 0;
const ouvintes = new Set<Ouvinte>();
const ouvintesErro = new Set<(e: unknown) => void>();
const avisar = () => { for (const f of ouvintes) try { f(pend); } catch { /* ouvinte com erro */ } };

export const pendentes = (): number => pend;

export function ouvirSincronia(f: Ouvinte): () => void {
  ouvintes.add(f);
  return () => { ouvintes.delete(f); };
}
export function ouvirErroSincronia(f: (e: unknown) => void): () => void {
  ouvintesErro.add(f);
  return () => { ouvintesErro.delete(f); };
}

/** conta a gravação até o servidor confirmar (ou recusar) */
export function acompanhar<T>(p: Promise<T>): Promise<T> {
  pend++;
  avisar();
  p.then(() => {}, () => {}).finally(() => { pend = Math.max(0, pend - 1); avisar(); });
  return p;
}

const online = () => (typeof navigator === 'undefined' || navigator.onLine !== false);

/** espera a confirmação, mas não trava a tela: sem internet segue logo; com internet, no máximo `ms` */
export function semTravar<T>(p: Promise<T>, ms = 4000): Promise<T | undefined> {
  return new Promise<T | undefined>((ok, erro) => {
    let seguiu = false;
    const t = setTimeout(() => { seguiu = true; ok(undefined); }, online() ? ms : 250);
    p.then(
      (v) => { if (!seguiu) { seguiu = true; clearTimeout(t); ok(v); } },
      (e: unknown) => {
        if (!seguiu) { seguiu = true; clearTimeout(t); erro(e); return; }
        for (const f of ouvintesErro) try { f(e); } catch { /* ouvinte com erro */ }
      },
    );
  });
}
