import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { GRUPO, mk } from '../../domain/alimentos/itens';
import { norm } from '../../domain/alimentos/normalizar';
import type { Restricoes } from '../../domain/alimentos/restricoes';
import type { Alimento, Catalogo, ItemRefeicao, ProdutoUsuario } from '../../domain/alimentos/tipos';
import { n0, nf, num } from '../../shared/lib/format';
import { Icone } from '../../shared/ui/Icone';
import { useDialogo } from '../../shared/ui/Dialogo';
import { criarLeitor } from './leitorCodigo';
import { buscarProduto, codigoValido, type ResultadoCodigo } from './codigoBarras';

type Grupos = Record<string, [string, Alimento][]>;

function filtrar(grupos: Grupos, t: string): Grupos {
  const q = norm(t || '').trim().split(/\s+/).filter(Boolean);
  const o: Grupos = {};
  for (const [g, l] of Object.entries(grupos)) {
    const m = l.filter(([, f]) => {
      const nm = norm(f.n + ' ' + (f.w || '') + ' ' + g);
      return q.every((w) => nm.includes(w));
    });
    if (m.length) o[g] = m;
  }
  return o;
}

/** "Adicionar alimento" / "Adicionar bebida" (com busca e leitura de código de barras). */
export function AdicionarAlimento({ F, R, nomeRef, bebida, camera, registro, onAdicionar }: {
  F: Catalogo; R: Restricoes; nomeRef: string; bebida?: boolean;
  /** abre já lendo o código de barras pela câmera (botão de código da tela Hoje) */
  camera?: boolean;
  registro?: boolean;
  onAdicionar(it: ItemRefeicao, produto?: { k: string; d: ProdutoUsuario }): void;
}) {
  const dlg = useDialogo();
  const [prod, setProd] = useState<{ k: string; d: ProdutoUsuario } | null>(null);
  const Fx: Catalogo = useMemo(() => (prod ? { ...F, [prod.k]: { n: prod.d.n, k: +prod.d.k || 0, p: +prod.d.p || 0, c: +prod.d.c || 0, g: +prod.d.g || 0, t: 'u', w: String(prod.d.m || '') } } : F), [F, prod]);
  const grupos = useMemo(() => {
    const o: Grupos = {};
    // produto lido agora entra primeiro, em "Seus produtos" (como no original)
    if (prod && !F[prod.k]) o['Seus produtos'] = [[prod.k, Fx[prod.k]!]];
    for (const [k, f] of Object.entries(Fx)) {
      if (bebida && f.t !== 'b') continue;
      if (R.bloqueado(k) && !(prod && k === prod.k)) continue;
      const g = GRUPO[f.t]![2];
      if (prod && k === prod.k && o['Seus produtos']) continue;
      (o[g] = o[g] || []).push([k, f]);
    }
    return o;
  }, [Fx, R, bebida, prod, F]);
  const [busca, setBusca] = useState('');
  const vis = filtrar(grupos, busca);
  const primeira = Object.values(vis)[0]?.[0]?.[0] ?? '';
  const [k, setK] = useState(() => Object.values(grupos)[0]?.[0]?.[0] ?? '');
  const [q, setQ] = useState(bebida ? '200' : '100');
  const [erroQ, setErroQ] = useState('');
  const kAtual = Object.values(vis).some((l) => l.some(([x]) => x === k)) ? k : primeira;
  useEffect(() => {
    if (kAtual !== k && kAtual) {
      setK(kAtual);
      const f = Fx[kAtual];
      if (f) setQ(String(f.u || (f.t === 'b' ? 200 : 100)));
    }
  }, [kAtual, k, Fx]);

  // código de barras
  const [cod, setCod] = useState('');
  const [msgCb, setMsgCb] = useState<ResultadoCodigo | { tipo: 'texto'; texto: string } | null>(null);
  const [cam, setCam] = useState<MediaStream | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const abrindo = useRef(false);
  const aberto = useRef(true);
  useEffect(() => {
    aberto.current = true;
    return () => { aberto.current = false; };
  }, []);
  const parar = () => setCam(null);

  async function buscar(c: string) {
    const x = String(c || '').replace(/\D/g, '');
    if (!codigoValido(x)) return setMsgCb({ tipo: 'texto', texto: 'O código tem de 8 a 14 números.' });
    setMsgCb({ tipo: 'texto', texto: 'Buscando…' });
    const r = await buscarProduto(x);
    setMsgCb(r);
    if (r.tipo === 'ok') {
      setProd({ k: r.chave, d: r.produto });
      setK(r.chave);
      if (r.porcao && r.porcao > 0 && r.porcao <= 2000) setQ(String(Math.round(r.porcao)));
      else setQ('100');
    }
  }

  // botão de código de barras da tela Hoje: começa pela câmera (uma vez, ao abrir)
  const cameraIniciada = useRef(false);
  useEffect(() => {
    if (!camera || cameraIniciada.current) return;
    cameraIniciada.current = true;
    void lerCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);
  async function lerCamera() {
    if (cam || abrindo.current) return;
    if (!navigator.mediaDevices?.getUserMedia) return setMsgCb({ tipo: 'texto', texto: 'Este navegador não abre a câmera. Digite os números que ficam embaixo das barras.' });
    abrindo.current = true;
    setMsgCb({ tipo: 'texto', texto: 'Abrindo a câmera…' });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
      // a janela pode ter sido fechada enquanto o navegador pedia a permissão
      if (!aberto.current) return stream.getTracks().forEach((t) => t.stop());
      setMsgCb(null);
      setCam(stream);
    } catch (e) {
      const negada = (e as Error)?.name === 'NotAllowedError';
      setMsgCb({ tipo: 'texto', texto: negada ? 'A câmera está bloqueada para este site. Libere nos ajustes do navegador ou digite os números.' : 'Não consegui abrir a câmera. Tente de novo ou digite os números.' });
    } finally {
      abrindo.current = false;
    }
  }
  // câmera ligada: mostra a imagem e procura o código até achar, parar ou fechar a janela
  useEffect(() => {
    if (!cam) return;
    let ativo = true;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const v = video.current!;
    v.srcObject = cam;
    void Promise.resolve(v.play()).catch(() => {});
    criarLeitor().then((ler) => {
      const tentar = async () => {
        const c = await ler(v).catch(() => null);
        if (!ativo) return;
        if (c && codigoValido(c)) {
          setCam(null);
          setCod(c);
          void buscar(c);
        } else espera = setTimeout(() => void tentar(), 250);
      };
      if (ativo) void tentar();
    }, () => {
      if (!ativo) return;
      setCam(null);
      setMsgCb({ tipo: 'texto', texto: 'Não consegui carregar o leitor. Confira a internet ou digite os números.' });
    });
    return () => {
      ativo = false;
      clearTimeout(espera);
      cam.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam]);

  const it = kAtual ? mk(Fx, kAtual, num(q) || 0) : null;
  const f = kAtual ? Fx[kAtual] : null;
  const prev = !it || !f || !(num(q) || 0) ? '' : f.z ? 'Sem valor energético: não entra nas calorias do dia.' : `${n0(it.kcal)} kcal · P ${nf(it.p, 0)} g · C ${nf(it.c, 0)} g · G ${nf(it.g, 0)} g` + (f.ac ? ' · com açúcar adicionado' : '');
  const nOp = Object.values(vis).reduce((a, l) => a + l.length, 0);
  let ajudaBusca = '';
  if (busca.trim()) {
    if (!nOp) {
      const qq = norm(busca).trim().split(/\s+/).filter(Boolean);
      const oc = Object.entries(Fx).filter(([kk, ff]) => R.bloqueado(kk) && qq.every((w) => norm(ff.n + ' ' + (ff.w || '')).includes(w))).map(([, ff]) => ff.n);
      ajudaBusca = oc.length ? `${oc.slice(0, 3).join(', ')}${oc.length > 3 ? ' e outros' : ''}: ${oc.length === 1 ? 'fica oculto' : 'ficam ocultos'} pelas suas restrições ou alimentos que você evita (em Perfil).` : 'Nada encontrado. Tente outro nome ou cadastre em Seus produtos.';
    } else ajudaBusca = `${nOp} ${nOp === 1 ? 'opção' : 'opções'}`;
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!kAtual) return;
    const qq = num(q);
    if (!qq || qq < 1 || qq > 2000) return setErroQ('Use uma quantidade entre 1 e 2000.');
    parar();
    onAdicionar(mk(Fx, kAtual, qq), prod && kAtual === prod.k ? prod : undefined);
  }

  return (
    <>
      <h3 id="dlgTit">{registro ? 'Registrar alimento' : bebida ? 'Adicionar bebida' : 'Adicionar alimento'}</h3>
      {bebida ? <p className="note">Bebidas com açúcar entram nas calorias do dia.</p> : null}
      <p className="note">{registro ? 'No registro de hoje' : `Em ${nomeRef}`}</p>
      <form id="fAdd" noValidate onSubmit={enviar}>
        {bebida ? null : (
          <div className="cbx">
            <div className="cbx-h"><b>Produto embalado?</b><span className="note">Busque pelo código de barras.</span></div>
            <div className="cbx-r">
              <button type="button" className="btn sec sm" data-autofocus={registro && camera ? '' : undefined} onClick={() => void lerCamera()}><Icone nome="camera" />Ler com a câmera</button>
              <input type="text" id="cbCod" inputMode="numeric" placeholder="ou digite os números" aria-label="Código de barras" maxLength={14} value={cod} onChange={(e) => setCod(e.target.value)} />
              <button type="button" className="btn sm" onClick={() => void buscar(cod)}>Buscar</button>
            </div>
            <div id="cbCam" hidden={!cam}>
              {cam ? <><video ref={video} playsInline muted /><p className="note">Aponte para o código de barras.</p><button type="button" className="btn ghost sm" onClick={() => parar()}>Parar</button></> : null}
            </div>
            <p className="msgline" id="cbMsg" role="status">
              {msgCb == null ? '' : msgCb.tipo === 'texto' ? msgCb.texto : msgCb.tipo === 'ok' ? (
                <>
                  Encontrado: <b>{msgCb.produto.n}</b>{` · ${msgCb.produto.k} kcal, P ${nf(+msgCb.produto.p, 1)} g, C ${nf(+msgCb.produto.c, 1)} g, G ${nf(+msgCb.produto.g, 1)} g a cada 100 g. Ajuste a quantidade e toque em ${registro ? 'Registrar' : 'Adicionar'}. `}
                  <small>Dados: <a href={`https://world.openfoodfacts.org/product/${msgCb.codigo}`} target="_blank" rel="noopener">Open Food Facts</a> (ODbL), preenchidos pela comunidade: confira com o rótulo.</small>
                </>
              ) : msgCb.texto}
            </p>
          </div>
        )}
        {bebida ? null : (
          <label className="f">Buscar alimento
            <input type="search" id="aBusca" placeholder="Ex.: salmão, picanha, queijo" autoComplete="off" value={busca} data-autofocus={registro && !camera ? '' : undefined} onChange={(e) => setBusca(e.target.value)} />
            <span className="help" id="aBuscaN">{ajudaBusca}</span>
          </label>
        )}
        <label className="f">{bebida ? 'Bebida' : 'Alimento'}
          <select id="aK" value={kAtual} onChange={(e) => { setK(e.target.value); const ff = Fx[e.target.value]!; setQ(String(ff.u || (ff.t === 'b' ? 200 : 100))); }}>
            {Object.entries(vis).map(([g, l]) => (
              <optgroup key={g} label={g}>{l.map(([kk, ff]) => <option key={kk} value={kk}>{ff.n}</option>)}</optgroup>
            ))}
          </select>
        </label>
        <label className="f">Quantidade (g ou ml)
          <input type="text" id="aQ" value={q} min="1" max="2000" inputMode="numeric" onChange={(e) => { setQ(e.target.value); setErroQ(''); }} />
          <span className="help" id="aPrev">{erroQ || prev}</span>
        </label>
        <div className="dlgbtns">
          <button type="button" className="btn sec" onClick={() => { parar(); dlg.fechar(); }}>Cancelar</button>
          <button className="btn" type="submit" disabled={!kAtual}>{registro ? 'Registrar' : 'Adicionar'}</button>
        </div>
      </form>
    </>
  );
}
