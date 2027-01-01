/** MeuTreino: consentimento, termos e apagar conta com o mesmo texto, botões e campos do original do MeuTreino. */
import { render, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { usePrivacidade } from '../../perfil/Privacidade';
import { usePedirConsentimento } from '../Consentimento';
import { TERMOS_HTML } from '../../../domain/conta/termos';
import { COMPAT } from '../../../domain/treino/compat';

// comparação com o original, que não tinha o botão de mostrar a senha (dez/2026)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
beforeAll(() => { O = carregarOriginal().__O; const D = HTMLDialogElement.prototype as any; D.showModal ??= function (this: any) { this.open = true; }; D.close ??= function (this: any) { this.open = false; }; });
const semEmoji = (t: string) => t.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '');
const bts = (el: Element) => [...el.querySelectorAll('button')].map((b) => semEmoji(b.textContent || '').trim() + (b.disabled ? '(off)' : '')).join(',');
const campos = (el: Element) => [...el.querySelectorAll('input,textarea,select')].map((i) => `${i.id}:${(i as HTMLInputElement).type}:${i.getAttribute('autocomplete') || ''}`).join(',');
const limpa = (el: Element) => { const c = el.cloneNode(true) as Element; const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); const v: Node[] = []; while (w.nextNode()) if (!/\S/.test(w.currentNode.textContent || '')) v.push(w.currentNode); v.forEach((n) => n.parentNode!.removeChild(n)); return c; };
const norm = (el0: Element) => { const el = limpa(el0); return semEmoji(el.textContent || '').replace(/\s+/g, ' ').trim() + ' |bt:' + bts(el) + ' |campos:' + campos(el) + ' |links:' + el.querySelectorAll('a').length + ' |det:' + el.querySelectorAll('details').length; };
const texto = (h: string) => { const d = document.createElement('div'); d.innerHTML = h.replace(/>\s+</g, '><'); return norm(d); };

type Qual = 'consent' | 'termos' | 'apagar';
function Abre({ qual }: { qual: Qual }) {
  const pedir = usePedirConsentimento();
  const pv = usePrivacidade({ app: 'treino', banco: null, usuario: { uid: 'u1', email: 'a@b.c', nome: 'A' }, demo: false });
  useEffect(() => {
    if (qual === 'consent') pedir({ app: 'treino', banco: null, uid: 'u1', aoGravar: () => {} }, () => {});
    else if (qual === 'termos') pv.termos(); else pv.apagar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
describe('consentimento e privacidade do MeuTreino', () => {
  it('consentimento, termos e apagar conta', async () => {
    try {
      let html = '';
      O.abrir = (h: string) => { html = h; };
      O.S.demo = false; O.S.mode = 'db';
      for (const qual of ['consent', 'termos', 'apagar'] as const) {
        const r = render(<ToastsProvider><DialogoProvider><Abre qual={qual} /></DialogoProvider></ToastsProvider>);
        await waitFor(() => expect(document.querySelector('dialog h3')).toBeTruthy());
        html = '';
        if (qual === 'consent') { O.S.demo = false; O.S.mode = 'db'; O.consentPend = false; O.pedirConsent(); } else if (qual === 'termos') O.dlgTermos(); else O.dlgApagar();
        if (!html) throw new Error(qual + ': o original não abriu');
        const dl = document.querySelector('dialog h3')!.closest('dialog')!;
        // mudanças de texto feitas de propósito depois da migração (14/12/2026): local do banco e data dos termos
        html = html.replace('Os dados ficam no Firebase, serviço de banco de dados e login do Google, cujos servidores podem estar fora do Brasil', 'Os dados ficam no Firebase, serviço de banco de dados e login do Google. O banco de dados fica em servidores em São Paulo, no Brasil. O login (nome e e-mail) é gerenciado pelo Google, que pode guardá-lo em servidores fora do Brasil').replace('Última atualização: 9 de dezembro de 2026.', 'Última atualização: 1º de janeiro de 2027.').replace('não guardamos dados de cartão.</li>', 'não guardamos dados de cartão.</li><li>CPF: só para pagar, usado no Mercado Pago e na nota fiscal; você pode apagar no Perfil.</li>').replace('Os apps são hospedados na Netlify e os pagamentos são processados pelo Mercado Pago.', 'As páginas dos apps ficam no Firebase, do Google; as funções de pagamento ficam na Netlify, e os pagamentos são processados pelo Mercado Pago.');
        // 27/12/2026: autorização do responsável para quem tem de 12 a 17 anos
        html = html.replace('Menores de 18 anos devem usar com o conhecimento do responsável.', 'Quem tem de 12 a 17 anos só pode usar com a autorização do pai, da mãe ou do responsável legal (veja "Menores de 18 anos").')
          .replace(/<p>Os apps não são destinados a menores de 12 anos\.[^<]*<\/p>/, () => /<h4>Menores de 18 anos<\/h4>([\s\S]*?)<h4>/.exec(TERMOS_HTML)![1]!)
          .replace(/<details class="termosd">/, '<div>Tem de 12 a 17 anos? Quem lê, autoriza e paga a assinatura é o pai, a mãe ou o responsável legal. Menores de 12 anos não podem usar os apps.</div>$&')
          .replace('para gerar meus planos.', 'para gerar meus planos. Se a conta for de alguém de 12 a 17 anos, declaro que sou o pai, a mãe ou o responsável legal e autorizo o uso.');
        // 01/01/2027: a exclusão da conta apaga também os comentários
        html = html.replace('avaliações e fotos. Não dá', 'avaliações, fotos e comentários enviados. Não dá');
        if (norm(dl) !== texto(html)) throw new Error(qual + '\nR: ' + norm(dl) + '\nO: ' + texto(html));
        r.unmount();
      }
    } catch (e) { throw new Error(String((e as Error).message)); }
    expect(true).toBe(true);
  });
});
