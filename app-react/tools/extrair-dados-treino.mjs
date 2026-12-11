/**
 * Gera os dados estáticos do MeuTreino (biblioteca de exercícios e tabelas das regras) a partir do app ORIGINAL
 * (docs/treino/index.html), sem cópia manual. Os valores são os que o original usa depois de carregar
 * (com as marcas de limitação já aplicadas aos exercícios, como faz o original ao iniciar).
 */
import { carregarOriginal } from './oraculo-treino.mjs';
import { writeFileSync } from 'node:fs';

const w = carregarOriginal();
const O = w.__O;
const ehSet = (x) => x && typeof x === 'object' && !Array.isArray(x) && typeof x.has === 'function' && typeof x.size === 'number' && !x.get;
const js = (v) => JSON.stringify(v);
/** valor → código TS (conjuntos viram new Set; objetos grandes, uma chave por linha) */
function ts(v, linhas) {
  if (ehSet(v)) return 'new Set(' + js([...v]) + ')';
  const p = JSON.parse(JSON.stringify(v));
  if (!linhas) return js(p);
  if (Array.isArray(p)) return '[\n' + p.map((x) => '  ' + js(x) + ',').join('\n') + '\n]';
  return '{\n' + Object.entries(p).map(([k, x]) => '  ' + js(k) + ': ' + js(x) + ',').join('\n') + '\n}';
}
const CAB = (o) => `/* Gerado por tools/extrair-dados-treino.mjs a partir do MeuTreino original (docs/treino/index.html). Não edite à mão: ${o} */\n`;

function arquivo(nome, origem, tipos, itens) {
  const corpo = itens.map(([n, tipo, linhas, valor]) => `export const ${n}: ${tipo} = ${ts(valor ?? O[n], linhas)};`).join('\n\n');
  writeFileSync('src/domain/treino/dados/' + nome, CAB(origem) + (tipos ? `import type { ${tipos} } from '${tipos === 'DefAnimacao' ? '../animacao' : '../tipos'}';\n\n` : '\n') + corpo + '\n');
}

arquivo('biblioteca.ts', 'mude a biblioteca no original e gere de novo.', 'Exercicio, Local', [
  ['EX', 'Readonly<Record<string, Exercicio>>', true],
  ['EXL_IDS', 'readonly string[]', false, O.EXL.map((x) => x[0])],
  ['NOVOS_IDS', 'ReadonlySet<string>', false],
  ['ISO', 'ReadonlySet<string>', false],
  ['ISOH', 'readonly string[]', false],
  ['REFL', 'Readonly<Record<string, readonly string[]>>', true],
  ['LIMS', 'readonly (readonly [string, string])[]', false],
  ['EQ', 'Readonly<Record<string, string>>', true],
  ['LOCAIS', 'Readonly<Record<string, Local>>', true],
  ['PAD', 'Readonly<Record<string, readonly [string, string]>>', true],
  ['PAD_G', 'Readonly<Record<string, string>>', true],
  ['GRUPOS', 'readonly string[]', false],
  ['GRUPO_X', 'Readonly<Record<string, string>>', true],
  ['PI', 'Readonly<Record<string, string>>', true],
  ['MOD_T', 'Readonly<Record<string, string>>', true],
]);

arquivo('ficha.ts', 'fichas dos exercícios (músculos, passos, dicas, substituições, família de variação).', 'Ficha', [
  ['FICHA', 'Readonly<Record<string, Ficha>>', true],
]);

arquivo('regras.ts', 'tabelas usadas na escolha de exercícios e na montagem do plano.', 'Regiao, Template', [
  ['OBJ', 'readonly string[]', false],
  ['NIVEIS', 'readonly (readonly [string, string])[]', false],
  ['INF', 'ReadonlySet<string>', false],
  ['ESP', 'readonly (readonly [string, string])[]', false],
  ['REG', 'Readonly<Record<string, Regiao>>', true],
  ['ALERTAS', 'readonly string[]', false],
  ['IMPACTO', 'readonly string[]', false],
  ['HERNIA_X', 'readonly string[]', false],
  ['J_OK', 'ReadonlySet<string>', false],
  ['QX', 'Readonly<Record<string, number>>', true],
  ['FNX', 'Readonly<Record<string, number>>', false],
  ['SIMPLES', 'ReadonlySet<string>', false],
  ['ESPECIAIS', 'ReadonlySet<string>', false],
  ['FBK', 'Readonly<Record<string, string>>', false],
  ['TPL', 'Readonly<Record<string, Template>>', true],
  ['ESTILOS', 'readonly (readonly [string, string, string])[]', true],
  ['SEC_G', 'Readonly<Record<string, readonly string[]>>', false],
  ['PARQ', 'readonly string[]', true],
  ['ESTILOS_T', 'readonly (readonly [string, string, string])[]', true],
  ['EQ_OPC', 'readonly (readonly [string, string])[]', false],
  ['SO_CROSS', 'ReadonlySet<string>', false],
  ['FUNC_X', 'ReadonlySet<string>', false],
  ['CROSS_X', 'ReadonlySet<string>', false],
]);

arquivo('aerobio.ts', 'modalidades de aeróbio (ao ar livre e na academia) e intensidades.', null, [
  ['AERO', 'readonly { id: string; n: string; [k: string]: unknown }[]', true],
  ['ACAD', 'readonly { id: string; n: string; [k: string]: unknown }[]', true],
  ['MODS', 'readonly (readonly string[])[]', true],
  ['AQ_MODS', 'readonly (readonly [string, string, string, number])[]', true],
  ['INTS', 'readonly (readonly [string, string, string, number])[]', true],
  ['METODOS', 'Readonly<Record<string, readonly [string, string]>>', false],
  ['CR_META', 'Readonly<Record<string, readonly [string, number, number]>>', false],
  ['CR_NIV', 'readonly string[]', false],
  ['ZDESC', 'readonly string[]', false],
  ['CR_WR', 'readonly (readonly [number, number, number])[]', false],
  ['MET_C', 'Readonly<Record<string, readonly [string, string]>>', false],
  ['CD_DICA', 'Readonly<Record<string, string>>', false],
  ['CD_FAM', 'Readonly<Record<string, string>>', false],
  ['CD_ICO', 'Readonly<Record<string, string>>', false],
  ['INT_T', 'Readonly<Record<string, readonly [string, string, readonly [number, number]]>>', false],
]);
arquivo('textos.ts', 'textos dos exercícios (informações por padrão de movimento, passos, músculos e fases).', null, [
  ['PADI', 'Readonly<Record<string, readonly [string, readonly string[], string, readonly string[], readonly string[], string]>>', true],
  ['PADI_X', 'Readonly<Record<string, readonly [string, readonly string[], string, readonly string[], readonly string[], string]>>', true],
  ['FASES', 'Readonly<Record<string, readonly string[]>>', true],
  ['FASES_X', 'Readonly<Record<string, readonly string[]>>', true],
  ['MUSC', 'Readonly<Record<string, readonly [readonly string[], readonly string[]]>>', true],
  ['PASSOS', 'Readonly<Record<string, readonly string[]>>', true],
  ['MODS_X', 'Readonly<Record<string, readonly string[]>>', true],
  ['PI_NOME', 'Readonly<Record<string, string>>', true],
  ['METODOS_T', 'readonly (readonly [string, string, string, string, string, number])[]', false],
]);

arquivo('mobilidade.ts', 'alongamentos e mobilidade (sugestões por treino, cuidados e notas).', null, [
  ['AL_SUG', 'Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>', true],
  ['FLEX_COL', 'readonly string[]', false],
  ['MOB_NOTA', 'Readonly<Record<string, string>>', true],
]);

arquivo('perfil.ts', 'opções do perfil e do assistente (modalidades, conjugados, lados diferentes, integração, motivos de troca).', null, [
  ['CONJ_OPC', 'readonly (readonly [string, string])[]', false],
  ['ASSIM_T', 'readonly (readonly [string, string])[]', false],
  ['ASSIM_R', 'readonly (readonly [string, string])[]', false],
  ['MODALIDADES', 'readonly (readonly [string, string])[]', false],
  ['MOD_DICA', 'Readonly<Record<string, string>>', false],
  ['MOD_ICO', 'Readonly<Record<string, string>>', false],
  ['INTEGRA_ITENS', 'readonly (readonly [string, string, string])[]', false],
  ['MOTIVOS', 'readonly (readonly [string, string])[]', false],
  ['ETAPAS', 'readonly string[]', false],
  ['DSEML', 'readonly string[]', false],
]);
arquivo('midia.ts', 'demonstrações dos exercícios (animações próprias, quadros de traço e imagens).', 'DefAnimacao', [
  ['ANIMS', 'Readonly<Record<string, DefAnimacao>>', true],
  ['FIG', 'Readonly<Record<string, readonly [number, number, string]>>', true],
  ['IMG', 'ReadonlySet<string>', false],
  ['IMG_SRC', 'Readonly<Record<string, string>>', true],
  ['IMG_NOTA', 'Readonly<Record<string, string>>', true],
  ['IMG_REPDB', 'ReadonlySet<string>', false],
  ['IMG_IA', 'ReadonlySet<string>', false],
  ['IMG_UNICA', 'ReadonlySet<string>', false],
  ['IMG_AERO', 'ReadonlySet<string>', false],
  ['ANIM_ALIAS', 'ReadonlySet<string>', false],
  ['DEMOS', 'Readonly<Record<string, { f: string; n: number; ms: number; seq: number[] }>>', true],
]);
console.log('ok', Object.keys(O.EX).length, 'exercícios');
process.exit(0);
