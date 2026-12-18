import type { ViewT } from './rotas';

/** A barra inferior agrupa as rotas secundárias de treino, mas mantém a biblioteca como destino direto. */
export function abasRedesignTreino(view: ViewT) {
  return [
    { k: 'inicio', nome: 'Hoje', ativo: view === 'inicio' },
    { k: 'treino', nome: 'Treinos', ativo: ['treino', 'aerobio', 'montar', 'alongamentos'].includes(view) },
    { k: 'exercicios', nome: 'Exercícios', ativo: view === 'exercicios' },
    { k: 'progresso', nome: 'Progresso', ativo: view === 'progresso' },
  ] as const;
}
