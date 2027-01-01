/** MeuTreino: instalar app e comentário com o mesmo texto e botões do original do MeuTreino. */
import { render, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { NOVIDADES_T, VERSAO_T } from '../dadosTreino';
import { useNovidadesBase } from '../Novidades';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
beforeAll(() => { O = carregarOriginal().__O; const D = HTMLDialogElement.prototype as any; D.showModal ??= function (this: any) { this.open = true; }; D.close ??= function (this: any) { this.open = false; }; });
const semEmoji = (t: string) => t.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '');
const bts = (el: Element) => [...el.querySelectorAll('button')].map((b) => semEmoji(b.textContent || '').trim()).join(',');
const norm = (el: Element) => semEmoji(el.textContent || '').replace(/\s+/g, ' ').trim() + ' |bt:' + bts(el) + ' |campos:' + el.querySelectorAll('input,textarea,select').length;
const texto = (h: string) => { const d = document.createElement('div'); d.innerHTML = h.replace(/>\s+</g, '><'); return norm(d); };

function Abre({ qual }: { qual: 'nov' | 'promo' | 'fb' }) {
  const n = useNovidadesBase({ app: 'treino', usuario: { uid: 'u1', email: 'a@b.c', nome: 'A' }, demo: false, banco: null, temDados: () => true });
  useEffect(() => { if (qual === 'nov') n.mostraNovidades(); else if (qual === 'promo') n.mostraPromo(); else n.feedback(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
describe('novidades do MeuTreino', () => {
  // a lista mudou em 01/01/2027; o original guarda a de novembro
  it('a lista de novidades abre com a versão atual', async () => {
    const r = render(<ToastsProvider><DialogoProvider><Abre qual="nov" /></DialogoProvider></ToastsProvider>);
    await waitFor(() => expect(document.querySelectorAll('dialog .novs li').length).toBe(NOVIDADES_T.length));
    expect(document.querySelector('dialog')!.textContent).toContain('Atualização de janeiro de 2027');
    expect(localStorage.getItem('nov_treino')).toBe(VERSAO_T);
    r.unmount();
  });
  it('instalar app e comentário', async () => {
    try {
      let html = '';
      O.abrir = (h: string) => { html = h; };
      for (const qual of ['promo', 'fb'] as const) {
        const r = render(<ToastsProvider><DialogoProvider><Abre qual={qual} /></DialogoProvider></ToastsProvider>);
        await waitFor(() => expect(document.querySelector('dialog h3')).toBeTruthy());
        if (qual === 'promo') O.mostraPromo(); else O.dlgFeedback(true);
        const dl = document.querySelector('dialog h3')!.closest('dialog')!;
        if (norm(dl) !== texto(html)) throw new Error("\nR: " + norm(dl) + "\nO: " + texto(html)); 
        r.unmount();
      }
    } catch (e) { throw new Error(String((e as Error).message)); }
  });
});
