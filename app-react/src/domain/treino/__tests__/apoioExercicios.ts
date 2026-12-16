/** reexporta o que os testes da aba Exercícios usam */
export { alLimpar, alongamentosHtml, alSugerir, alToggle, exerciciosHtml, OBJ_EX, TIPOS_EX } from '../telaExercicios';
import { AL_MO } from '../alongamentos';
export const AL_IDS_TESTE = AL_MO().map((x) => x.id);
