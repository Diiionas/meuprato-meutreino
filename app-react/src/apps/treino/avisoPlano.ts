/** Aviso do plano no topo das telas em texto do MeuTreino (avisoPlano do original: mesmo texto do AvisoPlano). */
import { avisoPlanoInfo, type App, type EstadoVendas } from '../../domain/assinaturas/regras';
import { br, esc } from '../../shared/lib/format';

export function avisoPlanoHtml(E: EstadoVendas, app: App, hj: string, view: string): string {
  if (['perfil', 'admin'].includes(view)) return '';
  const i = avisoPlanoInfo(E, app, hj, Date.now());
  if (!i || (i.so && i.so !== view)) return '';
  let dis = '';
  try { dis = localStorage.getItem('avpl') || ''; } catch { /* armazenamento indisponível */ }
  if (dis === i.k + '|' + hj) return '';
  return `<div class="avteste avplano ${i.cls || ''}" role="status"><span>💳 <b>${i.t}</b>${i.dt ? ` <b>${br(i.dt)}</b>.` : ''}${i.s ? ` <span>${i.s}</span>` : ''}</span><span class="avx"><button class="btn sm" data-act="meu-plano">Meu plano</button><button class="btn ghost sm" data-act="avpl-x" data-k="${esc(i.k)}" aria-label="Dispensar aviso por hoje" title="Dispensar aviso por hoje">✕</button></span></div>`;
}
