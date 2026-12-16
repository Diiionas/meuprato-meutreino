/**
 * Respostas dos cartões da tela Treino sobre a dor e o lado mais fraco (como o original):
 * "Como está a dor hoje?" (dor-resp), volta gradual (dor-volta / dor-volta-nao), dor que piorou depois da volta
 * (dor-desvolta / dor-desvolta-nao) e diferença entre os lados (assim-on / assim-nao).
 * Devolve o que fazer: gravar a configuração nova, aplicar uma mudança de dor (dorAplicar: refaz o treino) e o aviso.
 */
import { assimMedida, sessL, type CtxHist } from './sessoes';

export type RespostaDor =
  | { salvar: Record<string, unknown>; toast?: string }
  | { aplicar: Record<string, unknown>; msg: string }
  | null;

export function respostaDor(c: CtxHist, a: string, ds: { v?: string; i?: string; k?: string }): RespostaDor {
  const cfg = c.cfg as Record<string, unknown>;
  if (a === 'dor-resp') {
    const u0 = sessL(c)[0], r = { ref: u0 ? u0.data : c.hoje, r: ds.v, em: c.hoje };
    return { salvar: { ...cfg, dorResp: r, dorRespH: [...((cfg.dorRespH as unknown[]) || []), r].slice(-30) }, toast: ds.v === 'pior' ? 'Anotado. O próximo treino vem com cerca de 20% menos carga nos exercícios da região.' : 'Anotado. Obrigado!' };
  }
  if (a === 'assim-on' || a === 'assim-nao') {
    const m = assimMedida(c);
    if (!m) return null;
    return a === 'assim-on' ? { aplicar: { assim: { tipo: 'tamanho', reg: m.reg, lado: m.lado, auto: m.data } }, msg: 'Ajuste de lado ativado' } : { salvar: { ...cfg, assimRecusa: m.data } };
  }
  const dores = structuredClone((cfg.dores as Record<string, unknown>[] | undefined) || []), d = dores[+(ds.i ?? NaN)];
  if (!d) return null;
  if (a === 'dor-volta') { d.volta = [...((d.volta as string[]) || []), ds.k]; d.voltaDesde = c.hoje; return { aplicar: { dores }, msg: 'Volta gradual iniciada' }; }
  if (a === 'dor-volta-nao') { d.voltaAdiar = c.hoje; return { salvar: { ...cfg, dores } }; }
  if (a === 'dor-desvolta') { const v = d.volta as string[] | undefined; if (!(v && v.length)) return null; d.volta = v.slice(0, -1); d.voltaDesde = ''; d.atualizado = c.hoje; return { aplicar: { dores }, msg: 'Movimento retirado de novo' }; }
  if (a === 'dor-desvolta-nao') { d.voltaDesfazAdiar = d.voltaDesde; return { salvar: { ...cfg, dores } }; }
  return null;
}
