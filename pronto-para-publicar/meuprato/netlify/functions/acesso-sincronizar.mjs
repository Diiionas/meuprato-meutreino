// Recalcula acesso/{uid} (usado pelas regras do Firestore para liberar gravações quando o bloqueio por pagamento está ligado).
// O app chama ao entrar com a cobrança ligada. O administrador pode pedir para outra pessoa depois de mexer numa assinatura no painel.
// Nunca confia em datas vindas do navegador: tudo é lido das assinaturas no Firestore com a conta de serviço.
import { cors, json, verificarToken, fsGet, atualizarAcesso } from '../lib/pagamentos.mjs';

const ADMIN_PRINCIPAL = 'vKN2AAP0SSRzk229jxy9hc3d6273';
async function ehAdmin(uid, f) { return uid === ADMIN_PRINCIPAL || !!(await fsGet('admins/' + uid, f)) }

export async function sincronizar(req, f = fetch) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405, h);
  let corpo, u;
  try { corpo = await req.json(); u = await verificarToken(corpo.idToken, f) } catch (_) { return json({ erro: 'Entre de novo na sua conta e tente outra vez.' }, 401, h) }
  try {
    const alvo = corpo.uid ? String(corpo.uid) : u.uid;
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(alvo)) return json({ erro: 'Conta inválida.' }, 400, h);
    if (alvo !== u.uid && !await ehAdmin(u.uid, f)) return json({ erro: 'Sem permissão.' }, 403, h);
    const r = await atualizarAcesso(alvo, f);
    return json({ ok: true, ...r }, 200, h);
  } catch (e) {
    return json({ erro: 'Não foi possível atualizar o acesso agora.' }, 503, h);
  }
}
export default req => sincronizar(req);
