/**
 * Teclado próprio para carga e repetições no celular (dez/2026), com − e + entre as teclas. Um site não consegue mudar o
 * teclado do iPhone, e uma barra "grudada" nele fica escondida pela barra de endereço de alguns navegadores. Aqui o campo
 * nem recebe foco ao ser tocado: o teclado do aparelho não abre e este fica fixo no pé da tela.
 * Leitores de tela e teclados físicos ainda conseguem focar o campo, e aí vale a digitação normal.
 */
export const TELA_TOQUE = '(pointer:coarse)';
const CAMPOS = '#v-treino .sets input:is([data-set="kg"],[data-set="r"])';
interface Acoes {
  /** o valor do campo mudou */
  mudou(campo: HTMLInputElement): void;
  /** soma ou tira da carga, partindo da sugestão se o campo está vazio */
  carga(campo: HTMLInputElement, passo: number): void;
}
let caixa: HTMLDivElement | null = null, campo: HTMLInputElement | null = null, acoes: Acoes | null = null;
/** campo recém-aberto: o primeiro número substitui o que estava escrito */
let novo = false;

const ehCarga = (c: HTMLInputElement) => c.dataset.set === 'kg';
const decimal = () => ((window as unknown as { I18N?: { lang: string } }).I18N?.lang === 'en' ? '.' : ',');
const passo = (c: HTMLInputElement) => (ehCarga(c) ? Number(c.dataset.passo) || 1 : c.placeholder === 'seg' ? 5 : 1);
const botao = (k: string) => caixa!.querySelector<HTMLButtonElement>(`[data-k="${k}"]`)!;
const marcar = (c: HTMLInputElement | null) => {
  document.querySelectorAll('.tt-alvo').forEach((x) => x.classList.remove('tt-alvo'));
  c?.classList.add('tt-alvo');
};
/** campo de repetições da mesma série */
const repsDe = (c: HTMLInputElement) => c.closest('.set')?.querySelector<HTMLInputElement>('input[data-set="r"]') ?? null;

function abrir(c: HTMLInputElement): void {
  campo = c;
  novo = true;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  marcar(c);
  const kg = ehCarga(c), p = String(passo(c)).replace('.', decimal()), un = kg ? `\u00a0${c.dataset.u || 'kg'}` : '';
  for (const [k, sinal, nome] of [['menos', '−', 'Diminuir'], ['mais', '+', 'Aumentar']] as const) {
    botao(k).textContent = `${sinal}\u00a0${p}${un}`;
    botao(k).setAttribute('aria-label', `${nome} ${p}${un}`);
  }
  botao('dec').textContent = decimal();
  botao('dec').disabled = !kg;
  botao('ok').textContent = kg ? 'Próximo' : 'Feita';
  caixa!.hidden = false;
  document.documentElement.classList.add('tt-aberto');
  const falta = c.getBoundingClientRect().bottom + 16 - caixa!.getBoundingClientRect().top;
  if (falta > 0) window.scrollBy(0, falta);
}
function fechar(): void {
  campo = null;
  marcar(null);
  if (caixa) caixa.hidden = true;
  document.documentElement.classList.remove('tt-aberto');
}
function escrever(v: string): void {
  campo!.value = v;
  novo = false;
  acoes!.mudou(campo!);
}
function tecla(k: string): void {
  if (k === 'fechar') { fechar(); return; }
  const c = campo;
  if (!c?.isConnected) { fechar(); return; }
  if (k === 'mais' || k === 'menos') {
    const d = passo(c) * (k === 'mais' ? 1 : -1);
    novo = true;
    if (ehCarga(c)) acoes!.carga(c, d);
    else { c.value = String(Math.max(0, (parseInt(c.value || c.placeholder, 10) || 0) + d)); acoes!.mudou(c); }
  } else if (k === 'ok') {
    const reps = ehCarga(c) ? repsDe(c) : null;
    if (reps) { abrir(reps); return; }
    const feita = c.closest('.set')?.querySelector<HTMLButtonElement>('[data-act="set-ok"]');
    fechar();
    // série já marcada: "Feita" só fecha o teclado, não desmarca
    if (feita?.getAttribute('aria-pressed') !== 'true') feita?.click();
  } else if (k === 'apagar') escrever(novo ? '' : c.value.slice(0, -1));
  else {
    const v = novo ? '' : c.value, t = k === 'dec' ? decimal() : k;
    if (k === 'dec' && /[.,]/.test(v)) return;
    if (v.length >= (ehCarga(c) ? 6 : 3)) return;
    escrever(k === 'dec' && !v ? '0' + t : v + t);
  }
}

const TECLAS: [string, string, string?][] = [
  ['1', '1'], ['2', '2'], ['3', '3'], ['mais', '+'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['menos', '−'],
  ['7', '7'], ['8', '8'], ['9', '9'], ['fechar', '⌄', 'Fechar teclado'],
  ['dec', ',', 'Vírgula'], ['0', '0'], ['apagar', '⌫', 'Apagar'], ['ok', 'Próximo'],
];

/** liga o teclado aos campos do treino; devolve a função que desliga */
export function ligarTecladoTreino(a: Acoes): () => void {
  acoes = a;
  const b = (caixa = document.createElement('div'));
  b.className = 'tt';
  b.hidden = true;
  b.setAttribute('role', 'group');
  b.setAttribute('aria-label', 'Teclado da série');
  for (const [k, txt, nome] of TECLAS) {
    const t = document.createElement('button');
    t.type = 'button';
    t.dataset.k = k;
    t.textContent = txt;
    if (nome) t.setAttribute('aria-label', nome);
    b.append(t);
  }
  b.addEventListener('click', (e) => { const t = (e.target as Element).closest<HTMLElement>('[data-k]'); if (t) tecla(t.dataset.k!); });
  document.body.append(b);
  // o toque cai no rótulo (o campo tem pointer-events:none no CSS); sem a ação padrão, o campo não recebe foco
  const tocou = (e: MouseEvent) => {
    const alvo = e.target as Element;
    if (b.contains(alvo) || !matchMedia(TELA_TOQUE).matches) return;
    const c = alvo.closest('label')?.querySelector<HTMLInputElement>('input') ?? (alvo instanceof HTMLInputElement ? alvo : null);
    if (c?.matches(CAMPOS)) { e.preventDefault(); abrir(c); } else if (campo) fechar();
  };
  document.addEventListener('click', tocou, true);
  return () => {
    document.removeEventListener('click', tocou, true);
    fechar();
    b.remove();
    if (caixa === b) caixa = null;
  };
}
/** depois de redesenhar a tela: continua no mesmo campo, ou fecha se ele não existe mais */
export function conferirTecladoTreino(): void {
  if (!campo || campo.isConnected) return;
  const { set, i, j } = campo.dataset, c = document.querySelector<HTMLInputElement>(`#v-treino .sets input[data-set="${set}"][data-i="${i}"][data-j="${j}"]`);
  if (c) { campo = c; marcar(c); } else fechar();
}
