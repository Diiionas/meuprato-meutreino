/** Situações especiais e idade (temEsp, idoso, jovem do original). */
import { num } from '../../shared/lib/format';
import type { CtxTreino } from './tipos';

/** g gestante · h pressão alta · d diabetes · o osteoporose · fv fratura vertebral · m medicamento GLP-1 */
export const temEsp = (c: CtxTreino, k: string): boolean => (c.cfg.esp || []).includes(k);
export const idoso = (c: CtxTreino): boolean => (num(c.cad.idade) || 0) >= 65;
export const jovem = (c: CtxTreino): boolean => {
  const i = num(c.cad.idade);
  return i != null && i < 18;
};
