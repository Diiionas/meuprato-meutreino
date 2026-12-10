/**
 * Ficha de treino em PDF (baixarPDF do MeuTreino). O html2pdf é carregado só quando precisa; sem ele, abre a
 * impressão do navegador. Mesmas opções do original.
 */
import { H2P } from '../../domain/treino/fichaPdf';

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

/** html: o resultado de pdfHtml; data: aaaa-mm-dd (vai no nome do arquivo). Retorna a mensagem para o aviso. */
export async function baixarFichaPdf(html: string, data: string): Promise<{ msg: string; erro?: boolean }> {
  const box = document.createElement('div');
  box.className = 'pdfbox';
  box.innerHTML = html;
  document.body.appendChild(box);
  const nome = `MeuTreino-ficha-${data}.pdf`;
  try {
    await carregarH2P();
    const h2p = (window as unknown as { html2pdf: H2PApi }).html2pdf;
    await h2p().set({ margin: [10, 10, 12, 10], filename: nome, image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['.p-dia', 'tr'] } }).from(box.querySelector('.pdf')!).save();
    return { msg: 'PDF pronto.' };
  } catch {
    const w = window.open('', '_blank');
    if (w) {
      const I = window.I18N as unknown as { html?: (x: string) => string; lang?: string } | undefined;
      w.document.write((I?.html ?? ((x: string) => x))(`<!DOCTYPE html><html lang="${I?.lang ?? 'pt-BR'}"><head><meta charset="utf-8"><title>${nome}</title></head><body style="margin:16px">${box.innerHTML}<script>setTimeout(function(){print()},400)<\/script></body></html>`));
      w.document.close();
      return { msg: 'Use "Salvar como PDF" na tela de impressão.' };
    }
    return { msg: 'Não consegui gerar o PDF.', erro: true };
  } finally {
    box.remove();
  }
}
