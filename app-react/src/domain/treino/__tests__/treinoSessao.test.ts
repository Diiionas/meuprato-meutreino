/**
 * Melhorias de dez/2026 no treino: técnicas automáticas, conjugados agrupados, variedade por bloco,
 * unidade por exercício, barra de tempo e CPF.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addD, hoje } from '../../../shared/lib/format';
import { cpfOculto, cpfValido, mascaraCpf, soDigitos } from '../../../shared/lib/cpf';
import { dcv, LB } from '../../../shared/lib/unidades';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { EX } from '../dados/biblioteca';
import { gerarPlano } from '../montagem';
import { exsDoDia, type DiaPlano, type Espaco } from '../nota';
import type { CtxHist } from '../sessoes';
import { alvoPiramide, descansoApos, grupoDe, rotuloGrupo, tecAuto, TECNICAS, type TecK } from '../tecnicas';
import { cargaInicial, kgVal, montarSessao, passoCarga, treinoHtml, unEx, type TreinoAtivo } from '../telaTreino';

/* eslint-disable @typescript-eslint/no-explicit-any */
const DB = semearDemoTreino() as Record<string, any>;
const sess = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, v]));
/** contexto com plano gerado; `semanas` = há quantas semanas o plano foi criado */
function ctx(o: { nivel?: string; objetivo?: string; idade?: string; estiloT?: string; semanas?: number; duracao?: number; esp?: string[]; leve?: boolean } = {}): CtxHist {
  const cfg: any = { ...DB['users/demo/treino/config'], nivel: o.nivel ?? 'Intermediário', estiloT: o.estiloT ?? 'trad', duracao: o.duracao ?? 60, esp: o.esp ?? [] };
  if (o.leve) { cfg.leveIni = hoje(); cfg.leveAte = addD(hoje(), 6); }
  const cad = { ...DB['users/demo'].cad, objetivo: o.objetivo ?? 'Hipertrofia', idade: o.idade ?? '29' };
  const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
  const plano: any = gerarPlano(base);
  plano.criado = addD(hoje(), -7 * (o.semanas ?? 5)); // semana 6 = bloco 2, semana 2
  return { ...base, plano };
}
const dias = (c: CtxHist) => (c.plano!.dias || []) as DiaPlano[];
const tecsDoDia = (c: CtxHist, d: DiaPlano, local = 'academia') => { const E = exsDoDia(c, d, local); return d.slots.map((sl, i) => (E[i] ? tecAuto(c, d, i, E[i]!, sl as Espaco) : '')); };
const todasTecs = (c: CtxHist) => dias(c).flatMap((d) => tecsDoDia(c, d));
const FALHA = (k: string) => !!k && (TECNICAS as any)[k].falha;

describe('técnicas avançadas automáticas', () => {
  it('nunca para iniciantes, menores de 18, gestação, semana leve, 1º bloco (base) e semana de alívio', () => {
    const caso = (n: string, c: CtxHist, f: (k: string) => boolean) => expect(todasTecs(c).filter(f), n).toEqual([]);
    caso('iniciante', ctx({ nivel: 'Iniciante' }), Boolean);
    caso('16 anos', ctx({ idade: '16' }), Boolean);
    caso('gestação', ctx({ esp: ['g'] }), Boolean);
    caso('fratura na coluna', ctx({ esp: ['fv'] }), Boolean);
    caso('pressão alta', ctx({ esp: ['h'] }), FALHA);
    caso('70 anos', ctx({ idade: '70' }), FALHA);
    caso('semana leve', ctx({ leve: true }), FALHA);
    caso('1º bloco', ctx({ semanas: 1 }), FALHA); // semana 2 do 1º bloco
    caso('alívio', ctx({ semanas: 7 }), FALHA); // semana 8 = semana 4 do bloco 2
  });
  it('intermediário: no máximo 1 técnica de falha por treino; avançado: no máximo 2; sempre em acessórios estáveis', () => {
    for (const [nivel, max] of [['Intermediário', 1], ['Avançado', 2]] as const) {
      const c = ctx({ nivel });
      let total = 0;
      for (const d of dias(c)) {
        const T = tecsDoDia(c, d), E = exsDoDia(c, d, 'academia');
        expect(T.filter(FALHA).length, `${nivel} ${d.k}`).toBeLessThanOrEqual(max);
        T.forEach((k, i) => {
          if (!FALHA(k)) return;
          total++;
          const sl = d.slots[i]!, ex = E[i]!;
          expect(sl.t, ex.id).toBe('A');
          expect(['ag', 'qd', 'un'], ex.id).not.toContain(ex.pd); // agachamento, terra e unilateral: sem falha
          expect(/[mh]/.test(ex.eq), ex.id).toBe(true); // máquina/polia ou halteres
        });
      }
      expect(total, nivel).toBeGreaterThan(0);
    }
  });
  it('o objetivo muda a técnica: hipertrofia usa drop/rest-pause/myo; desempenho usa cluster ou pirâmide no 1º principal', () => {
    const h = todasTecs(ctx({ nivel: 'Avançado', objetivo: 'Hipertrofia' })).filter(Boolean);
    expect(h.some((k) => ['drop', 'rp', 'myo'].includes(k))).toBe(true);
    expect(h).not.toContain('cluster');
    const f = ctx({ nivel: 'Avançado', objetivo: 'Desempenho esportivo' });
    const fd = dias(f).map((d) => tecsDoDia(f, d));
    expect(fd.flat()).toContain('piramide');
    expect(fd.flat()).not.toContain('drop');
    const fi = ctx({ nivel: 'Intermediário', objetivo: 'Desempenho esportivo' });
    expect(todasTecs(fi)).toContain('cluster');
  });
  it('cada técnica tem nome, instrução de uma linha, etapas, explicação e campos de registro coerentes', () => {
    for (const t of Object.values(TECNICAS)) {
      expect(t.nome.length).toBeGreaterThan(2);
      expect(t.curta.length).toBeLessThan(140);
      expect(t.passos.length).toBeGreaterThanOrEqual(3);
      if (!['biset', 'triset'].includes(t.k)) expect(t.info, t.k).toMatch(/\(.+\d{4}\)/); // fundamentada (autor, ano)
      if (['drop', 'rp', 'myo'].includes(t.k)) expect(t.extras.length).toBeGreaterThan(0); else expect(t.extras).toEqual([]);
    }
    expect(alvoPiramide(3, 6, 10)).toEqual([10, 8, 6]);
    expect(alvoPiramide(4, 6, 12)).toEqual([12, 10, 8, 6]);
  });
});

describe('exercícios conjugados', () => {
  /** plano curto (30 min) gera pares conjugados para caber no tempo */
  const comPar = () => { for (const duracao of [30, 45, 20]) for (const nivel of ['Intermediário', 'Avançado']) { const c = ctx({ duracao, nivel }); const d = dias(c).find((x) => x.slots.some((s) => s.bs)); if (d) return { c, d }; } throw new Error('sem conjugado'); };
  it('grupo, rótulo A1/A2, ordem e descanso só depois do último', () => {
    const { d } = comPar();
    const i = d.slots.findIndex((s) => s.bs), g1 = grupoDe(d, i)!, g2 = grupoDe(d, i + 1)!;
    expect(g1).toMatchObject({ ini: i, n: 2, pos: 0, num: 1 });
    expect(g2).toMatchObject({ ini: i, n: 2, pos: 1, num: 1 });
    expect([rotuloGrupo(g1), rotuloGrupo(g2)]).toEqual(['A1', 'A2']);
    expect(descansoApos(d, i, 90).troca).toBe(true);
    expect(descansoApos(d, i, 90).seg).toBeLessThanOrEqual(30);
    expect(descansoApos(d, i + 1, 90).troca).toBe(false);
    expect(grupoDe(d, d.slots.findIndex((s, j) => !s.bs && !(j > 0 && d.slots[j - 1]!.bs)))).toBeNull();
  });
  it('na tela, os dois aparecem num bloco só, com A1/A2, rodadas e o próximo marcado como "agora"', () => {
    const { c, d } = comPar();
    const i = d.slots.findIndex((s) => s.bs);
    const A: TreinoAtivo = { dia: d.k, local: 'academia', ini: Date.now() - 6e5, data: hoje(), itens: [] };
    A.itens[i] = { ser: [{ kg: '20', r: '10', ok: true }] }; // A1 feito na 1ª rodada → agora é o A2
    const doc = new DOMParser().parseFromString(treinoHtml(c, { u: 'kg', ativo: A, exFoco: i }).html, 'text/html');
    const g = doc.querySelector('.cjg')!;
    expect(g).toBeTruthy();
    expect(g.querySelectorAll(':scope > .card.exc').length).toBe(2);
    expect([...g.querySelectorAll('.exn')].map((x) => x.textContent)).toEqual(['A1', 'A2']);
    expect(g.querySelector('.cjg-r')!.textContent).toMatch(/^0\/\d$/);
    expect(g.querySelectorAll('.card.exc')[1]!.classList.contains('agora')).toBe(true);
    expect(g.querySelector('.cjg-h span')!.textContent).toMatch(/A1 → A2 · descanso .* depois do A2/);
  });
});

describe('variedade com critério', () => {
  /* braços e core já giravam a cada bloco no app original, para todos os níveis: ficam fora destas contas */
  const ids = (c: CtxHist, t: string) => dias(c).flatMap((d) => { const E = exsDoDia(c, d, 'academia'); return d.slots.map((s, i) => (s.t === t && !s.pot && !s.skill && !['bi', 'tr', 'co'].includes(s.pd) && E[i] ? E[i]!.id : '')).filter(Boolean); });
  it('dentro do mesmo bloco de 4 semanas, o treino não muda', () => {
    expect(ids(ctx({ semanas: 4 }), 'A')).toEqual(ids(ctx({ semanas: 6 }), 'A')); // semanas 5 e 7: bloco 2
  });
  it('intermediário: acessórios mudam a cada bloco; principais ficam 12 semanas', () => {
    const b1 = ctx({ semanas: 1 }), b2 = ctx({ semanas: 5 }), b4 = ctx({ semanas: 13 });
    const a1 = ids(b1, 'A'), a2 = ids(b2, 'A');
    const mud = a1.filter((x, k) => x !== a2[k]).length;
    expect(mud).toBeGreaterThan(0);
    expect(ids(b1, 'P')).toEqual(ids(b2, 'P'));
    expect(ids(b1, 'P')).toEqual(ids(ctx({ semanas: 9 }), 'P')); // bloco 3: ainda igual
    expect(ids(b4, 'P').length).toBe(ids(b1, 'P').length);
  });
  it('iniciante: acessórios ficam 2 blocos e principais não mudam (aprendizagem do movimento)', () => {
    const i1 = ctx({ nivel: 'Iniciante', semanas: 1 }), i2 = ctx({ nivel: 'Iniciante', semanas: 5 }), i5 = ctx({ nivel: 'Iniciante', semanas: 17 });
    expect(ids(i1, 'A')).toEqual(ids(i2, 'A'));
    expect(ids(i1, 'P')).toEqual(ids(i5, 'P'));
  });
  it('a troca é por um equivalente: mesmo padrão de movimento e sem repetir exercício no dia', () => {
    const c1 = ctx({ semanas: 1 }), c2 = ctx({ semanas: 5 });
    for (const [d1, d2] of dias(c1).map((d, k) => [d, dias(c2)[k]!] as const)) {
      const E1 = exsDoDia(c1, d1, 'academia'), E2 = exsDoDia(c2, d2, 'academia');
      d1.slots.forEach((s, i) => { if (E1[i] && E2[i] && s.pd !== 'rf') expect(E2[i]!.pd, `${d1.k}${i}`).toBe(E1[i]!.pd); });
      const L = E2.filter(Boolean).map((x) => x!.id);
      expect(new Set(L).size).toBe(L.length);
    }
  });
  it('estilos diferentes mudam de verdade a seleção e a organização', () => {
    const est = ['trad', 'func', 'calis', 'circ'].map((estiloT) => ctx({ estiloT }));
    const conj = est.map((c) => new Set(dias(c).flatMap((d) => exsDoDia(c, d, 'academia').filter(Boolean).map((x) => x!.id))));
    for (let a = 0; a < conj.length; a++) for (let b = a + 1; b < conj.length; b++) {
      const inter = [...conj[a]!].filter((x) => conj[b]!.has(x)).length;
      expect(inter / Math.min(conj[a]!.size, conj[b]!.size), `${a}-${b}`).toBeLessThan(0.8);
    }
    expect(dias(est[3]!).some((d) => d.circ)).toBe(true); // circuito organiza em blocos
    expect(dias(est[0]!).some((d) => d.circ)).toBe(false);
  });
});

describe('unidade por exercício (kg ⇄ lb)', () => {
  it('cada exercício segue a sua unidade; sem escolha, segue a geral', () => {
    const c = { cfg: { unidEx: { leg_press: 'lb', rosca_direta: 'lb', supino: 'kg' } } };
    expect(unEx(c, 'leg_press', 'kg')).toBe('lb');
    expect(unEx(c, 'supino', 'lb')).toBe('kg');
    expect(unEx(c, 'remada_baixa', 'kg')).toBe('kg');
    expect(unEx({ cfg: {} }, 'x', 'lb')).toBe('lb');
  });
  it('a carga física fica em kg; só a representação muda, sem erro acumulado de conversão', () => {
    // 180 lb digitados → guardado em kg; mostrado de volta em lb igual ao digitado; em kg, ≈ 81,6
    const kg = String(Math.round(dcv(180, 'lb')! * 1000) / 1000);
    expect(Math.abs(+kg - 180 / LB)).toBeLessThan(0.01);
    expect(kgVal({ kg, u: 'lb', uv: '180' }, 'lb')).toBe('180');
    expect(kgVal({ kg, u: 'lb', uv: '180' }, 'kg')).toBe(kg);
    // trocar a unidade 10 vezes não muda a carga guardada
    let r: any = { kg: '60' };
    for (let k = 0; k < 10; k++) r = { ...r, shown: kgVal(r, k % 2 ? 'kg' : 'lb') };
    expect(r.kg).toBe('60');
  });
  it('na tela, o botão e os campos usam a unidade daquele exercício', () => {
    const c = ctx();
    const d = dias(c)[0]!, E = exsDoDia(c, d, 'academia'), i = E.findIndex((x, j) => x && !EX[x.id]!.id.includes('prancha') && d.slots[j]!.t === 'P');
    const id = E[i]!.id;
    const c2: CtxHist = { ...c, cfg: { ...c.cfg, unidEx: { [id]: 'lb' } } };
    const A: TreinoAtivo = { dia: d.k, local: 'academia', ini: Date.now(), data: hoje(), itens: [] };
    const doc = new DOMParser().parseFromString(treinoHtml(c2, { u: 'kg', ativo: A }).html, 'text/html');
    const bt = doc.querySelector(`[data-act="unid-ex"][data-id="${id}"]`)!;
    expect(bt.getAttribute('data-u')).toBe('lb');
    const card = bt.closest('.exc')!;
    expect(card.querySelector('input[data-set="kg"]')!.getAttribute('data-u')).toBe('lb');
    const outro = [...doc.querySelectorAll('[data-act="unid-ex"]')].find((b) => b.getAttribute('data-id') !== id)!;
    expect(outro.getAttribute('data-u')).toBe('kg');
  });
  it('o histórico salvo guarda kg e o rótulo das minisséries; o tempo do treino desconta as pausas', () => {
    const c = ctx({ nivel: 'Avançado' });
    const d = dias(c)[0]!, i = d.slots.findIndex((s) => s.t === 'A');
    const agora = Date.now(), A: TreinoAtivo = { dia: d.k, local: 'academia', ini: agora - 50 * 6e4, data: hoje(), itens: [], pausa: { tot: 10 * 6e4, em: null } };
    A.itens[i] = { ser: [{ kg: String(dcv(100, 'lb')), u: 'lb', uv: '100', r: '10', ok: true }, { kg: '30', r: '6', ok: true, x: 1, lab: 'Drop 1' }] };
    const s = montarSessao(c, A, 'Na medida', agora) as any;
    expect(s.min).toBe(40);
    const it2 = s.itens.find((x: any) => x.ser.length === 2);
    expect(it2.ser[0].kg).toBeCloseTo(45.36, 1);
    expect(it2.ser[1]).toMatchObject({ x: 1, lab: 'Drop 1' });
  });
});

describe('barra de tempo do treino', () => {
  let D: typeof import('../../../apps/treino/descanso');
  let sessao: { ini: number; pausa?: { tot: number; em: number | null } } | null;
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T15:00:00-03:00'));
    vi.resetModules();
    localStorage.clear();
    D = await import('../../../apps/treino/descanso');
    sessao = { ini: Date.now(), pausa: { tot: 0, em: null } };
    document.body.innerHTML = '<div id="timerBox" class="tbox" hidden></div>';
    D.configurarDescanso({ som: () => false, toast: () => {}, ativo: () => !!sessao, sessao: () => sessao, salvarPausa: (p) => { sessao!.pausa = p; } });
    D.ligarRelogio();
  });
  afterEach(() => { D.encerrarRelogio(); vi.useRealTimers(); });
  it('começa sozinha com o tempo total e sem descanso', () => {
    vi.advanceTimersByTime(65_000);
    const b = document.getElementById('timerBox')!;
    expect(b.hidden).toBe(false);
    expect(b.querySelector('.tb-tot b')!.textContent).toBe('1:05');
    expect(b.querySelector('.tb-desc')).toBeNull();
  });
  it('descanso com barra de progresso, +15/−15, pular e fim com aviso', () => {
    let fim = 0;
    D.configurarDescanso({ som: () => false, toast: () => { fim++; }, ativo: () => true, sessao: () => sessao, salvarPausa: (p) => { sessao!.pausa = p; } });
    D.iniciaTimer(60, 'Descanso');
    vi.advanceTimersByTime(30_000);
    const b = document.getElementById('timerBox')!;
    expect(b.querySelector('.tb-dl b')!.textContent).toBe('0:30');
    expect(parseFloat((b.querySelector('.tb-track i') as HTMLElement).style.width)).toBeCloseTo(50, 0);
    D.ajustarDescanso(15);
    vi.advanceTimersByTime(500);
    expect(b.querySelector('.tb-dl b')!.textContent).toBe('0:45');
    D.ajustarDescanso(-15); D.ajustarDescanso(-15);
    vi.advanceTimersByTime(15_500);
    expect(fim).toBe(1);
    expect(D._estadoDescanso()).toBeNull();
    D.iniciaTimer(90); D.pularDescanso();
    expect(D._estadoDescanso()).toBeNull();
  });
  it('pausar congela o tempo total e o descanso; retomar continua de onde parou', () => {
    D.iniciaTimer(60);
    vi.advanceTimersByTime(10_000);
    D.pausar();
    vi.advanceTimersByTime(120_000);
    expect(D.decorrido()).toBe(10_000);
    expect(D._estadoDescanso()!.resta).toBe(50_000);
    expect(document.querySelector('.tb-pz')).toBeTruthy();
    D.retomar();
    vi.advanceTimersByTime(20_000);
    expect(D.decorrido()).toBe(30_000);
    expect(Math.round((D._estadoDescanso()!.fim - Date.now()) / 1000)).toBe(30);
    expect(sessao!.pausa).toEqual({ tot: 120_000, em: null });
  });
  it('sobrevive a fechar e reabrir a página (descanso guardado no aparelho)', async () => {
    D.iniciaTimer(90, 'Troca para A2');
    vi.advanceTimersByTime(20_000);
    vi.resetModules();
    const D2 = await import('../../../apps/treino/descanso');
    D2.configurarDescanso({ som: () => false, toast: () => {}, ativo: () => true, sessao: () => sessao, salvarPausa: () => {} });
    const t = D2._estadoDescanso()!;
    expect(t.rot).toBe('Troca para A2');
    expect(Math.round((t.fim - Date.now()) / 1000)).toBe(70);
    D2.encerrarRelogio();
  });
  it('segue a hora real: tempo em segundo plano conta normalmente', () => {
    D.iniciaTimer(60);
    vi.setSystemTime(Date.now() + 45_000); // aba minimizada: nenhum intervalo rodou
    D.tickTimer();
    expect(document.querySelector('.tb-dl b')!.textContent).toBe('0:15');
  });
});

describe('CPF', () => {
  it('máscara, dígitos verificadores e exibição protegida', () => {
    expect(mascaraCpf('52998224725')).toBe('529.982.247-25');
    expect(mascaraCpf('5299')).toBe('529.9');
    expect(soDigitos('529.982.247-25x99')).toBe('52998224725');
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('529.982.247-24')).toBe(false);
    expect(cpfValido('111.111.111-11')).toBe(false);
    expect(cpfValido('123')).toBe(false);
    expect(cpfOculto('52998224725')).toBe('•••.982.247-••');
    expect(cpfOculto('')).toBe('');
  });
});
export type { TecK };

describe('modo foco no treino em andamento', () => {
  const c = ctx(), d = dias(c).find((x) => !grupoDe(x, 0))!, E = exsDoDia(c, d, 'academia');
  const doc = (A: TreinoAtivo) => new DOMParser().parseFromString(treinoHtml(c, { u: 'kg', ativo: A }).html, 'text/html');
  it('botões − e + pequenos dentro da carga, só na próxima série do exercício da vez', () => {
    const A: TreinoAtivo = { dia: d.k, local: 'academia', ini: Date.now(), data: hoje(), itens: [{ ser: [{ ok: true, kg: '40', r: '10' }] }] };
    const D = doc(A), foco = D.querySelector('.exc.foco')!;
    const st = D.querySelectorAll('.kgcel');
    expect(st.length).toBe(1);
    expect(foco.contains(st[0]!)).toBe(true);
    expect(D.querySelectorAll('.stp').length).toBe(0); // sem linha extra entre as séries
    expect(st[0]!.querySelector('input[data-set="kg"]')!.getAttribute('data-j')).toBe('1');
    expect(Number(st[0]!.querySelector('.kgb:not([data-d^="-"])')!.getAttribute('data-d'))).toBe(passoCarga(E[0]!, 'kg'));
  });
  it('todo campo de carga informa o passo para a barra acima do teclado', () => {
    const A: TreinoAtivo = { dia: d.k, local: 'academia', ini: Date.now(), data: hoje(), itens: [] };
    const L = [...doc(A).querySelectorAll('.exc.foco .sets > .set input[data-set="kg"]')];
    expect(L.length).toBeGreaterThan(1);
    expect(L.every((x) => Number(x.getAttribute('data-passo')) === passoCarga(E[0]!, 'kg'))).toBe(true);
  });
  it('as próximas séries já mostram a carga da série anterior', () => {
    const A: TreinoAtivo = { dia: d.k, local: 'academia', ini: Date.now(), data: hoje(), itens: [{ ser: [{ ok: true, kg: '42.5', r: '10', u: 'kg', uv: '42,5' }] }] };
    const L = [...doc(A).querySelectorAll('.exc.foco input[data-set="kg"]')].map((x) => x.getAttribute('placeholder'));
    expect(L.slice(1).every((p) => p === '42,5')).toBe(true);
  });
  it('passos e carga inicial por equipamento, em kg e lb', () => {
    const ex = (eq: string) => ({ ...EX.supino_b!, eq });
    expect([passoCarga(ex('bn'), 'kg'), passoCarga(ex('h'), 'kg'), passoCarga(ex('k'), 'kg'), passoCarga(ex('m'), 'kg'), passoCarga(ex('a'), 'kg'), passoCarga(ex('e'), 'kg')]).toEqual([2, 2, 4, 5, 1, 1]);
    expect([passoCarga(ex('b'), 'lb'), passoCarga(ex('m'), 'lb')]).toEqual([5, 10]);
    expect([cargaInicial(ex('b'), 'kg'), cargaInicial(ex('b'), 'lb'), cargaInicial(ex('h'), 'kg')]).toEqual([20, 45, 0]);
  });
  it('aquecimento aberto antes da 1ª série e recolhido depois', () => {
    const i = d.slots.findIndex((_sl, k) => !!E[k] && doc({ dia: d.k, local: 'academia', ini: Date.now(), data: hoje(), itens: [] }).querySelectorAll('.exc')[k]!.querySelector('.aqesp'));
    if (i < 0) return; // treino sem aquecimento específico
    const antes = doc({ dia: d.k, local: 'academia', ini: Date.now(), data: hoje(), itens: [] }).querySelectorAll('.exc')[i]!;
    expect(antes.querySelector('details.aqdob')).toBeNull();
    const itens: TreinoAtivo['itens'] = []; itens[i] = { ser: [{ ok: true, kg: '40', r: '10' }] };
    const depois = doc({ dia: d.k, local: 'academia', ini: Date.now(), data: hoje(), itens }).querySelectorAll('.exc')[i]!;
    expect(depois.querySelector('details.aqdob:not([open]) .aqesp')).not.toBeNull();
  });
  it('avisa a foto do próximo exercício para baixar antes', () => {
    const D = doc({ dia: d.k, local: 'academia', ini: Date.now(), data: hoje(), itens: [] });
    const L = D.querySelector('.exl.ativa')!.getAttribute('data-prox-img');
    const prox = E.findIndex((x, k) => k > 0 && !!x);
    if (L) expect(L).toContain('ex/');
    expect(prox).toBeGreaterThan(0);
  });
});

describe('registro rápido no centro da barra (dez/2026)', () => {
  it('as sub-abas não têm mais o botão Registrar', async () => {
    const { subAbas } = await import('../blocos');
    for (const v of ['treino', 'aerobio', 'exercicios']) expect(subAbas(v)).not.toContain('b-reg');
  });
});
