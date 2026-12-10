/**
 * PDF do plano (dieta, substituições ou os dois). O documento é montado como HTML e convertido pelo html2pdf
 * (carregado só quando precisa); sem ele, abre a impressão do navegador. Mesmo conteúdo do original.
 */
import { momento, soma, sugestoes } from '../../domain/alimentos/itens';
import type { PerfilAlimentar, Restricoes } from '../../domain/alimentos/restricoes';
import type { Catalogo, Plano } from '../../domain/alimentos/tipos';
import type { Metas } from '../../domain/metas/tipos';
import { tot } from '../../domain/alimentos/itens';
import { esc, hoje, n0 } from '../../shared/lib/format';

const H2P = 'https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.2/dist/html2pdf.bundle.min.js';
const CSS = `<style>.pdf,.pdf *{color:#1d2b24}.pdf{font-family:Plus Jakarta Sans,Arial,Helvetica,sans-serif;color:#1d2b24;width:718px;background:#fff;line-height:1.35}.pdf *{box-sizing:border-box}.pdf .p-top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #2f9e6b;padding-bottom:10px;margin-bottom:14px}.pdf h1{font:700 26px Plus Jakarta Sans,Arial,sans-serif;margin:0;color:#14563a}.pdf .p-sub{color:#5b6b63;font-size:12px;margin-top:2px}.pdf .p-marca{font:700 16px Plus Jakarta Sans,Arial,sans-serif;color:#2f9e6b;text-align:right}.pdf .p-metas{display:flex;gap:8px;margin:0 0 16px}.pdf .p-mt{flex:1;border-radius:10px;padding:8px 10px;background:#f1f7f3;border-top:4px solid #2f9e6b}.pdf .p-mt.p{border-color:#3b82f6}.pdf .p-mt.c{border-color:#f59e0b}.pdf .p-mt.g{border-color:#ef4444}.pdf .p-mt b{display:block;font-size:17px}.pdf .p-mt span{font-size:11px;color:#5b6b63}.pdf .p-ref{border:1px solid #dfe9e3;border-radius:12px;margin:0 0 10px;overflow:hidden;page-break-inside:avoid}.pdf .p-rh{display:flex;justify-content:space-between;align-items:center;background:#eaf5ee;padding:8px 12px;font-weight:700;font-size:14px}.pdf .p-rh small{font-weight:500;color:#5b6b63;font-size:12px}.pdf table{width:100%;border-collapse:collapse;font-size:12.5px}.pdf td{padding:6px 12px;border-top:1px solid #eef3f0;vertical-align:top}.pdf td.q{text-align:right;white-space:nowrap;font-weight:600}.pdf td.k{text-align:right;color:#5b6b63;width:74px;white-space:nowrap}.pdf h2{font:700 19px Plus Jakarta Sans,Arial,sans-serif;margin:4px 0 4px;color:#14563a}.pdf .p-exp{font-size:12px;color:#5b6b63;margin:0 0 10px}.pdf .p-sb{border:1px solid #dfe9e3;border-radius:12px;margin:0 0 8px;padding:9px 12px;page-break-inside:avoid}.pdf .p-sb .it{font-size:13px}.pdf .p-sb .it small{color:#5b6b63}.pdf .p-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}.pdf .p-chip{background:#f1f7f3;border:1px solid #dfe9e3;border-radius:999px;padding:3px 9px;font-size:11.5px}.pdf .p-grupo{font-size:12px;font-weight:700;color:#2f9e6b;margin:12px 0 6px;text-transform:uppercase;letter-spacing:.04em}.pdf .p-nota{background:#fff8e6;border-radius:10px;padding:8px 12px;font-size:12px;margin:8px 0}.pdf .p-rod{margin-top:14px;font-size:10.5px;color:#7a8a82;border-top:1px solid #e3ebe6;padding-top:8px}</style>`;

export type ModoPdf = 'tudo' | 'dieta' | 'subs';

interface Entrada { plano: Plano; F: Catalogo; R: Restricoes; perfil: PerfilAlimentar; metas: Metas | null; nome: string; objetivo?: string }

export function pdfHtml(modo: ModoPdf, e: Entrada): string {
  const p = e.plano;
  const m = e.metas;
  const t = tot(p);
  const pf = e.perfil;
  const ex = (x: unknown) => esc(x);
  const topo = `<div class="p-top"><div><h1>${modo === 'subs' ? 'Tabela de substituições' : 'Meu plano alimentar'}</h1><div class="p-sub">${ex(e.nome || '')}${e.nome ? ' · ' : ''}gerado em ${new Date().toLocaleDateString('pt-BR')}${e.objetivo ? ' · objetivo: ' + ex(e.objetivo.toLowerCase()) : ''}</div></div><div class="p-marca">MeuPrato</div></div>`;
  const metasH = `<div class="p-metas"><div class="p-mt"><b>${n0(t.kcal)} kcal</b><span>no plano${m ? ` (meta ${n0(m.meta)})` : ''}</span></div><div class="p-mt p"><b>${Math.round(t.p)} g</b><span>proteína</span></div><div class="p-mt c"><b>${Math.round(t.c)} g</b><span>carboidrato</span></div><div class="p-mt g"><b>${Math.round(t.g)} g</b><span>gordura</span></div></div>`;
  const dieta = p.refeicoes.map((r) => {
    const s = soma(r.itens);
    return `<div class="p-ref"><div class="p-rh"><span>${ex(r.hora || '')} · ${ex(r.nome)}</span><small>${n0(s.kcal)} kcal · P ${Math.round(s.p)} g · C ${Math.round(s.c)} g · G ${Math.round(s.g)} g</small></div><table>${r.itens.map((it) => `<tr><td>${ex(it.a)}</td><td class="q">${ex(it.q)}</td><td class="k">${n0(it.kcal)} kcal</td></tr>`).join('')}</table></div>`;
  }).join('') + (p.nota ? `<div class="p-nota">${ex(p.nota)}</div>` : '');
  const subs = p.refeicoes.map((r) => {
    const its = r.itens.map((it) => {
      const L = sugestoes(e.F, e.R, it, momento(r.nome)).slice(0, 5);
      return L.length ? `<div class="p-sb"><div class="p-it"><b>${ex(it.a)}</b> <small>· ${ex(it.q)} (${n0(it.kcal)} kcal)</small></div><div class="p-chips">${L.map((x) => `<span class="p-chip">${ex(x.a)} · ${ex(x.q)}</span>`).join('')}</div></div>` : '';
    }).join('');
    return its ? `<div class="p-grupo">${ex(r.nome)}</div>${its}` : '';
  }).join('');
  const subsH = `<h2>Tabela de substituições</h2><p class="p-exp">Troque um alimento por qualquer opção da mesma linha, na quantidade indicada. Elas têm calorias e nutriente principal parecidos e combinam com a refeição.</p>${subs}`;
  const rod = `<div class="p-rod">Plano gerado automaticamente pelo MeuPrato com base em equações validadas e na literatura científica. Valores dos alimentos são médias de tabelas (TACO/USDA). Este material não substitui o acompanhamento de um nutricionista.${pf.dm2 || pf.bari || pf.glp1 || pf.gest ? ' Como você informou uma condição de saúde, confirme o plano com seu médico ou nutricionista.' : ''}</div>`;
  const corpo = modo === 'subs' ? topo + subsH : modo === 'dieta' ? topo + metasH + dieta : topo + metasH + dieta + '<div class="html2pdf__page-break"></div>' + subsH;
  return CSS + `<div class="pdf">${corpo}${rod}</div>`;
}

type H2PApi = () => { set(o: unknown): { from(el: Element): { save(): Promise<void> } } };

function carregarH2P(): Promise<void> {
  const w = window as unknown as { html2pdf?: H2PApi };
  return w.html2pdf ? Promise.resolve() : new Promise((ok, er) => {
    const s = document.createElement('script');
    s.src = H2P;
    s.onload = () => ok();
    s.onerror = er;
    document.head.appendChild(s);
  });
}

/** Gera e baixa o PDF; se não der, abre a impressão do navegador. Retorna a mensagem para o aviso. */
export async function baixarPDF(modo: ModoPdf, e: Entrada): Promise<{ msg: string; erro?: boolean }> {
  const box = document.createElement('div');
  box.className = 'pdfbox';
  box.innerHTML = pdfHtml(modo, e);
  document.body.appendChild(box);
  const nome = `MeuPrato-${modo === 'subs' ? 'substituicoes' : 'dieta'}-${hoje()}.pdf`;
  try {
    await carregarH2P();
    const h2p = (window as unknown as { html2pdf: H2PApi }).html2pdf;
    await h2p().set({ margin: [10, 10, 12, 10], filename: nome, image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, backgroundColor: '#ffffff', useCORS: true, scrollX: 0, scrollY: 0 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['.p-ref', '.p-sb', 'tr'] } }).from(box.querySelector('.pdf')!).save();
    return { msg: 'PDF pronto.' };
  } catch {
    const w = window.open('', '_blank');
    if (w) {
      const I = window.I18N as unknown as { html?: (x: string) => string; lang?: string } | undefined;
      const html = (I?.html ?? ((x: string) => x))(`<!DOCTYPE html><html lang="${I?.lang ?? 'pt-BR'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${nome}</title></head><body style="margin:16px">${box.innerHTML}<script>setTimeout(function(){print()},400)<\/script></body></html>`);
      w.document.write(html);
      w.document.close();
      return { msg: 'Use "Salvar como PDF" na tela de impressão.' };
    }
    return { msg: 'Não consegui gerar o PDF. Tente de novo.', erro: true };
  } finally {
    box.remove();
  }
}
