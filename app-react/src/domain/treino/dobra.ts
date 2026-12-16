/**
 * Redesenho do original: cada tela mostra o essencial e o resto vira cartão recolhível (dobrarAuto) ou some
 * (cortarAuto), pelas regras DOBRA_REGRAS e CORTES. Feito depois de desenhar a tela, como no original.
 */
import { prepDobra } from './telaTreino';
import { trocarEmojis } from '../../shared/lib/emojisDom';

interface Regra { so?: string[]; todas?: boolean; manter?: string[]; titulo?: [string, string][]; manterPrimeiro?: boolean; manterPrimeiroCom?: string }
const DOBRA_REGRAS: Record<string, Regra> = { inicio: { so: ['.pescard-x'] }, treino: { so: ['.cal', '.albloco'] }, progresso: { todas: true, manter: ['.kpi', ':has(> .fig)'] }, perfil: { todas: true, manter: ['.dorcard', ':has([data-act="apagar-conta"])'] }, aerobio: { todas: true, manter: ['.sugc'] } };
const CORTES: Record<string, string[]> = { treino: ['.cal'], aerobio: ['.outras'], progresso: ['.integ', ':has(> .chead [data-act="rm-info"])'], perfil: ['t:Para complementar', '.conqp', 't:Treinos anteriores', 't:Ligado ao MeuPrato', ':has(> .chead [data-act="lembretes"])', ':has([data-act="lembretes"])', 't:Como seu treino é montado'] };
const casa = (c: Element, L?: string[]) => (L || []).some((sel) => { try { return c.matches(sel); } catch { return false; } });

export function dobrarAuto(v: Element): void {
  const R = DOBRA_REGRAS[v.id.slice(2)];
  if (!R) return;
  const cards = [...v.querySelectorAll<HTMLElement>('.card')].filter((c) => !c.parentElement!.closest('.card') && !c.closest('.wiz,dialog'));
  let prim = true;
  for (const c of cards) {
    if (c.dataset.dobraFeito) continue;
    c.dataset.dobraFeito = '1';
    for (const [sel, t] of R.titulo || []) { try { if (c.matches(sel) && !c.querySelector(':scope>.chead')) { const h = c.ownerDocument.createElement('div'); h.className = 'chead'; h.innerHTML = '<h3>' + t + '</h3>'; c.prepend(h); } } catch { /* seletor */ } }
    let h = c.querySelector(':scope>.chead');
    if (!h) { const f = c.firstElementChild; if (f && /^H[23]$/.test(f.tagName)) { h = c.ownerDocument.createElement('div'); h.className = 'chead'; c.insertBefore(h, f); h.appendChild(f); } }
    if (!h || c.hasAttribute('data-dobra')) continue;
    if (R.manterPrimeiro && prim) { prim = false; continue; }
    if (R.manterPrimeiroCom && prim && (h.textContent || '').trim().startsWith(R.manterPrimeiroCom)) { prim = false; continue; }
    if (R.so) { if (casa(c, R.so)) c.setAttribute('data-dobra', ''); continue; }
    if (R.todas && !casa(c, R.manter)) c.setAttribute('data-dobra', '');
  }
}
export function cortarAuto(v: Element): void {
  const L = CORTES[v.id.slice(2)];
  if (!L) return;
  const norm = (t: string | null) => (t || '').replace(/\s+/g, ' ').trim().replace(/\d+([.,]\d+)?/g, '{n}');
  const tits = L.filter((x) => x.startsWith('t:')).map((x) => x.slice(2)), sels = L.filter((x) => !x.startsWith('t:'));
  const alvo = new Set<string>();
  const I = (globalThis as { I18N?: { t?: (s: string) => string | null } }).I18N;
  tits.forEach((t) => { alvo.add(t); try { const e = I && I.t ? I.t(t) : null; if (e) alvo.add(e); } catch { /* sem tradução */ } });
  for (const c of v.querySelectorAll<HTMLElement>('.card')) {
    if (c.parentElement!.closest('.card')) continue;
    let corta = casa(c, sels);
    if (!corta && alvo.size) { const h = c.querySelector('h2,h3') || c.querySelector(':scope>b,:scope>div>b'); if (h) { const t = norm(h.textContent); corta = [...alvo].some((a) => norm(a) === t); } }
    if (corta) { c.style.display = 'none'; c.setAttribute('data-cortado', ''); }
  }
}
/** o que o original faz depois de desenhar uma tela (o elemento é a própria seção, com id v-...) */
export function depoisTela(el: Element): void {
  dobrarAuto(el);
  cortarAuto(el);
  prepDobra(el);
  trocarEmojis(el);
}
