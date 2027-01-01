import { limpa, type Banco, type Dados } from './banco';
import type { Caminhos } from './caminhos';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Grava com uma nova tentativa depois de 800 ms (como o put() original). Retorna se deu certo. */
export async function gravarComRetentativa(acao: () => Promise<void>): Promise<boolean> {
  for (let i = 0; i < 2; i++) {
    try {
      await acao();
      return true;
    } catch {
      if (i) return false;
      await espera(800);
    }
  }
  return false;
}

export interface DadosPerfilSalvo {
  cad: Dados;
  aj: Dados;
  hist: { d: string; t: string }[];
  livres: unknown[];
}

/** Operações de gravação usadas pelas telas. */
export function criarRepositorio(banco: Banco, c: Caminhos) {
  return {
    /** Troca só cad, aj, hist e livres e preserva o resto do documento (consentimento, integração). */
    salvarPerfil(p: DadosPerfilSalvo) {
      const o = limpa({ cad: p.cad, aj: p.aj, hist: p.hist.slice(-150), livres: (p.livres || []).slice(-120) });
      return gravarComRetentativa(() => banco.gravar(c.perfil, o, { mergeFields: Object.keys(o) }));
    },
    salvarPlano: (plano: Dados) => gravarComRetentativa(() => banco.gravar(c.plano, limpa(plano))),
    salvarRegistro: (data: string, r: Dados) => gravarComRetentativa(() => banco.gravar(`${c.registros}/${data}`, r)),
    salvarDia: (data: string, d: Dados) => gravarComRetentativa(() => banco.gravar(`${c.dias}/${data}`, d, { mergeFields: Object.keys(d) })),
    /** autorização (LGPD) para enviar fotos do prato à IA; o servidor confere */
    salvarAceiteFoto: (em: string) => gravarComRetentativa(() => banco.gravar(c.perfil, { fotoAceite: em }, { merge: true })),
    salvarUnidade: (u: 'kg' | 'lb') => banco.gravar(c.perfil, { unid: u }, { merge: true }),
  };
}
export type Repositorio = ReturnType<typeof criarRepositorio>;
