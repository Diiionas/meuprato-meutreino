const $ = (id) => document.getElementById(id);
const PERG = [['som', 'Ouviu o som?'], ['musica', 'A música continuou sozinha?']];
let reg = null, chave = null, pendente = null;
const dizer = (t) => { $('msg').textContent = t; };
const seg = (n) => String(n).replace('.', ',') + ' s';
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function api(rota, corpo) {
  const r = await fetch('/api/' + rota, corpo ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) } : {});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erro || 'O servidor não respondeu.');
  return d;
}
async function telas() {
  const instalado = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, iphone = 'standalone' in navigator && navigator.maxTouchPoints > 0;
  const pode = 'PushManager' in window && 'Notification' in window;
  $('instalar').hidden = !iphone || instalado;
  const sub = pode && reg && Notification.permission === 'granted' ? await reg.pushManager.getSubscription() : null;
  $('permitir').hidden = !pode || !!sub || !$('instalar').hidden;
  $('testar').hidden = !sub || !$('instalar').hidden;
  if (!pode && $('instalar').hidden) dizer('Este navegador não recebe avisos de sites. No iPhone, é preciso o iOS 16.4 ou mais novo.');
  else if (pode && Notification.permission === 'denied') dizer('Os avisos estão bloqueados. Libere em Ajustes, Notificações, Teste descanso.');
}
async function resultados() {
  const L = (await ler('testes')) || [];
  $('resultados').hidden = !L.length;
  if (!L.length) return;
  const at = L.filter((t) => t.atraso != null).map((t) => t.atraso).sort((a, b) => a - b), n = L.length;
  $('resumo').textContent = `${at.length} de ${n} chegaram.` + (at.length ? ` Atraso do meio: ${seg(at[Math.floor((at.length - 1) / 2)])}. Pior: ${seg(at.at(-1))}.` : '');
  $('lista').replaceChildren(...L.map((t, i) => {
    const d = document.createElement('div');
    d.className = 't';
    const h = document.createElement('b');
    h.textContent = `${i + 1}. Descanso de ${t.segundos} s: ` + (t.atraso != null ? `chegou com ${seg(t.atraso)} de atraso` : `não chegou (${t.motivo})`);
    d.append(h);
    if (t.atraso != null) for (const [k, p] of PERG) {
      const q = document.createElement('div');
      q.className = 'q';
      const s = document.createElement('span');
      s.textContent = p;
      q.append(s, ...[['Sim', true], ['Não', false]].map(([r, v]) => {
        const b = document.createElement('button');
        b.textContent = r;
        b.setAttribute('aria-label', `${p} ${r}`);
        b.setAttribute('aria-pressed', String(t[k] === v));
        b.onclick = async () => { const M = (await ler('testes')) || []; const x = M.find((y) => y.id === t.id); if (x) x[k] = v; await gravar('testes', M); await resultados(); };
        return b;
      }));
      d.append(q);
    }
    return d;
  }).reverse());
}
/** passou do tempo e nada chegou: pergunta ao servidor o que houve */
let conferindo = false;
async function conferirFalha() {
  if (conferindo) return;
  conferindo = true;
  try { await procurarFalha(); } finally { conferindo = false; }
}
async function procurarFalha() {
  const p = await ler('pendente');
  if (!p || Date.now() < p.fim + 60_000) return;
  let motivo = 'sem resposta em 60 s';
  try { const sub = await reg.pushManager.getSubscription(), s = await api('situacao', { endereco: sub.endpoint }); if (s.status != null) motivo = s.status >= 200 && s.status < 300 ? 'o servidor enviou, o aparelho não recebeu' : `erro ${s.status} ${s.motivo}`; } catch { motivo = 'sem internet para conferir'; }
  if (!(await ler('pendente'))) return; // chegou enquanto perguntava
  await gravar('pendente', null);
  const L = (await ler('testes')) || [];
  L.push({ id: p.fim, segundos: p.segundos, atraso: null, motivo });
  await gravar('testes', L);
  dizer('O aviso não chegou.');
  await atualizar();
}
async function atualizar() { pendente = await ler('pendente'); await telas(); await resultados(); relogio(); }
function relogio() {
  const r = pendente ? Math.ceil((pendente.fim - Date.now()) / 1000) : 0;
  $('conta').hidden = !pendente;
  $('conta').textContent = r > 0 ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` : 'Esperando o aviso…';
  $('tempos').hidden = !!pendente;
}
$('bPerm').onclick = async () => {
  dizer('');
  try { await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(chave) }); } catch (e) { dizer('Não deu para ativar os avisos: ' + e.message); }
  await telas();
};
$('tempos').onclick = async (e) => {
  const segundos = Number(e.target.dataset.s);
  if (!segundos || pendente) return;
  dizer('');
  const p = (pendente = { fim: Date.now() + segundos * 1000, segundos });
  relogio();
  try {
    await gravar('pendente', p);
    const sub = await reg.pushManager.getSubscription();
    if (!sub) throw new Error('A inscrição sumiu. Permita os avisos de novo.');
    await api('agendar', { endereco: sub.endpoint, segundos });
    dizer('Agendado. Apague a tela ou abra outro app.');
  } catch (err) { await gravar('pendente', null); await atualizar(); dizer('Não agendou: ' + err.message); }
};
$('bLimpar').onclick = async () => { await gravar('testes', []); await resultados(); };
$('bCopiar').onclick = async () => {
  const sn = (v) => (v == null ? 'sem resposta' : v ? 'sim' : 'não');
  const t = [$('resumo').textContent, ...((await ler('testes')) || []).map((x, i) => `${i + 1}. ${x.segundos} s: ` + (x.atraso != null ? `atraso ${seg(x.atraso)}, som ${sn(x.som)}, música continuou ${sn(x.musica)}` : `não chegou (${x.motivo})`))].join('\n');
  try { await navigator.clipboard.writeText(t); dizer('Copiado. Cole na conversa.'); } catch { dizer(t); }
};
(async () => {
  await telas(); // a orientação de instalar não espera o servidor
  try {
    if ('serviceWorker' in navigator) {
      await navigator.serviceWorker.register('sw.js');
      reg = await navigator.serviceWorker.ready;
      navigator.serviceWorker.addEventListener('message', () => { dizer('O aviso chegou.'); void atualizar(); });
    }
    chave = (await api('chave')).chave;
    $('bPerm').disabled = false;
  } catch (e) { dizer('Não deu para preparar o teste: ' + e.message); }
  await atualizar();
  setInterval(() => { relogio(); if (pendente && document.visibilityState === 'visible') void conferirFalha(); }, 500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void atualizar(); });
})();
