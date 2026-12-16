/** Dados fictícios do modo demonstração (os mesmos do app original). Nada é salvo. */
import { iso, n0 } from '../../shared/lib/format';
import { CATALOGO_BASE } from '../../domain/alimentos/catalogo';
import { tot } from '../../domain/alimentos/itens';
import { criarRestricoes } from '../../domain/alimentos/restricoes';
import type { Cadastro } from '../../domain/cadastro/questoes';
import { metas } from '../../domain/metas/calculo';
import type { Registro } from '../../domain/metas/tipos';
import { gerarPlano } from '../../domain/plano/gerar';
import type { Dados } from '../../services/dados/banco';

export const UID_DEMO = 'demo';

export const CAD_DEMO: Cadastro = {
  idade: '29', sexo: 'Masculino', altura: '178', peso: '86', objetivo: 'Recomposição corporal', pesoAnt: '90 kg em agosto', prazo: '6 meses', circ: 'Cintura 94', metodo: 'Fita métrica', treinos: '4', fora: 'Pouco ativo', modalidade: 'Musculação e corrida', duracao: '60 min', intensidade: 'Moderada', horaTreino: '18:00', aerobico: '2x, 30 min', acorda: '06:30', dorme: '23:00', trabalho: '8h–17h', sono: 'Regular', refeicoes: '4', gosta: 'Arroz, feijão, frango, ovos, banana', naoGosta: 'Peixe', restricoes: 'Nenhuma', alergias: 'Nenhuma', orcamento: 'Econômico', cozinhar: 'Pouco tempo', suplementos: 'Nenhum', medicamentos: 'Nenhum', dificuldades: 'Belisco à noite',
};

export function semearDemo(agora = Date.now()): Record<string, Dados> {
  const DB: Record<string, Dados> = {};
  const dia = (k: number) => iso(new Date(agora - k * 864e5));
  const base = 'users/' + UID_DEMO;
  const cad = CAD_DEMO;
  const pesos: [number, number][] = [[35, 88.6], [32, 88.3], [28, 88.4], [25, 87.9], [21, 87.8], [18, 87.4], [14, 87.5], [11, 87.0], [7, 86.8], [4, 86.5], [1, 86.3]];
  const reg: Record<string, Registro> = {};
  for (const [k, p] of pesos) {
    const d = dia(k);
    reg[d] = { data: d, peso: p };
    if (k % 14 === 0 || k === 35) reg[d]!.cint = +(96 - (35 - k) * 0.08).toFixed(1);
  }
  reg[dia(4)]!.nota = 'Dormi mal';
  const F = CATALOGO_BASE;
  const m = metas({ cad, aj: {}, reg, avals: [] }, agora)!;
  const cad3 = { ...cad, refeicoes: '3' };
  const antigo = gerarPlano({ F, R: criarRestricoes(cad3, F), cad: cad3, metas: m, hoje: iso(new Date(agora)) });
  const plano = gerarPlano({ F, R: criarRestricoes(cad, F), cad, metas: m, hoje: iso(new Date(agora)) });
  const livreDemo = [{ d: dia(-2), tipo: 'ref' }, { d: dia(5), tipo: 'ref' }];
  DB[base] = { cad, aj: {}, livres: livreDemo, hist: [{ d: dia(36), t: 'Perfil concluído e primeiro plano gerado' }, { d: dia(20), t: 'Refeições por dia: 3 → 4' }, { d: dia(20), t: 'Novo plano gerado (' + n0(m.meta) + ' kcal, 4 refeições)' }] };
  DB[base + '/dados/plano'] = { ...plano, criado: dia(20) };
  const ta = tot(antigo);
  DB[base + '/dietas/exemplo'] = { nome: 'Plano com 3 refeições', criado: new Date(agora - 20 * 864e5).toISOString(), kcal: Math.round(ta.kcal), p: Math.round(ta.p), c: Math.round(ta.c), g: Math.round(ta.g), plano: { ...antigo, criado: dia(36) } };
  for (const [d, r] of Object.entries(reg)) DB[base + '/registros/' + d] = r;
  DB[base + '/avaliacoes/a1'] = { data: dia(35), metodo: 'Fita métrica', peso: 88.6, cintura: 96, abdomen: 99, quadril: 104, braco: 36, coxa: 60, obs: 'Avaliação inicial', fotos: {} };
  DB[base + '/avaliacoes/a2'] = { data: dia(4), metodo: 'Fita métrica', peso: 86.5, cintura: 93.5, abdomen: 96, quadril: 102.5, braco: 36.5, coxa: 59.5, obs: 'Medido pela manhã', fotos: {} };
  const n = plano.refeicoes.length;
  for (let k = 1; k <= 6; k++) {
    const d = dia(k);
    DB[base + '/dias/' + d] = { data: d, ref: Array.from({ length: n }, (_, i) => (k + i) % 5 !== 0) };
  }
  const cm = (id: string, k: number, o: Dados) => {
    DB['comentarios/' + id] = { uid: 'u' + id, nome: '', email: '', tipo: 'Sugestão', texto: '', criado: new Date(agora - k * 864e5).toISOString(), lido: false, resposta: '', ...o };
  };
  cm('c1', 6, { nome: 'Ana', email: 'ana@exemplo.com', tipo: 'Sugestão', texto: 'Seria ótimo ter receitas com os alimentos do plano.', lido: true, resposta: 'Boa ideia, Ana! Está na lista.' });
  cm('c2', 2, { nome: 'Bruno', email: 'bruno@exemplo.com', tipo: 'Problema', texto: 'No celular, o gráfico de peso demorou para carregar.' });
  cm('c3', 1, { uid: 'demo', nome: 'Visitante', email: 'demonstracao@exemplo.com', tipo: 'Elogio', texto: 'Gostei da troca de alimentos direto na dieta!' });
  return DB;
}
