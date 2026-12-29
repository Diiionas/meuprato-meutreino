/** Aviso ao concluir o treino: exercícios sem série feita, preenchidos sem marcar como feitos ou sem carga anotada. */
import { esc } from '../../shared/lib/format';
import { ISO } from './dados/biblioteca';
import { exsDoDia, type DiaPlano } from './nota';
import type { CtxHist } from './sessoes';
import type { SerieAtiva, TreinoAtivo } from './telaTreino';
import type { Exercicio } from './tipos';

export interface EmBranco { i: number; nome: string; motivo: string }

const vazio = (v: unknown) => v == null || String(v).trim() === '';
/* aparelhos da academia usados com o peso do corpo ou sem carga em kg para anotar */
const SEM_KG = new Set(['hiper', 'hiper_reversa', 'glute_ham', 'corda_naval', 'subida_corda', 'treno', 'treno_puxar', 'treno_re', 'remada_treno', 'marreta', 'pneu', 'socos_saco', 'saco_areia_ombro']);
/** o exercício sempre usa barra, halter, kettlebell ou máquina (peso do corpo e elástico não pedem carga) */
export const pedeCarga = (ex: Exercicio): boolean =>
  !!ex.eq && !ISO.has(ex.id) && !SEM_KG.has(ex.id) && ex.eq.split('|').every((op) => op.split('+').some((e) => 'bhkm'.includes(e)));

/** exercícios do treino em andamento que merecem um aviso antes de concluir, na ordem da ficha */
export function exerciciosEmBranco(c: CtxHist, A: TreinoAtivo): EmBranco[] {
  const dia = ((c.plano?.dias || []) as DiaPlano[]).find((d) => d.k === A.dia);
  if (!dia) return [];
  return exsDoDia(c, dia, A.local).flatMap((ex, i) => {
    if (!ex) return []; // pausado por dor ou sem opção neste local
    const ser = (A.itens[i]?.ser || []).filter((r): r is SerieAtiva => !!r);
    const feitas = ser.filter((r) => r.ok), soltas = ser.filter((r) => !r.ok && !(vazio(r.kg) && vazio(r.r) && vazio(r.rir))).length;
    const motivo = soltas ? 'Preenchido, mas falta marcar como feito'
      : !feitas.length ? 'Nenhuma série feita'
        : pedeCarga(ex) && feitas.some((r) => !r.x && vazio(r.kg)) ? 'Sem a carga anotada' : '';
    return motivo ? [{ i, nome: ex.n, motivo }] : [];
  });
}

export function dlgEmBrancoHtml(lista: EmBranco[]): string {
  return `<h3 id="dlgTit">Ficou algo em branco</h3><p class="note">O que não for marcado como feito não entra no seu histórico.</p>`
    + `<ul class="embranco">${lista.map((x) => `<li><b>${esc(x.nome)}</b><span>${x.motivo}</span></li>`).join('')}</ul>`
    + `<div class="dlgbtns dlgbtns-wrap"><button class="btn sec" data-act="branco-seguir">Concluir mesmo assim</button><button class="btn" data-act="branco-voltar" data-autofocus="">Voltar e preencher</button></div>`;
}
