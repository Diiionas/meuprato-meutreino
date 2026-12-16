import { useLayoutEffect, useRef } from 'react';
import { useContexto } from '../../app/useContexto';
import { media } from '../../domain/metas/acompanhamento';
import { regs } from '../../domain/metas/calculo';
import type { Contexto } from '../../domain/contexto';
import { br, dt, iso, nf } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';

/** Desenha o gráfico do peso no tamanho atual do SVG (igual a desenharPeso no original). Só números e datas entram no desenho. */
export function desenharPeso(svg: SVGSVGElement, mini: boolean, c: Pick<Contexto, 'reg' | 'unid'>) {
  const uC = (v: number) => paraTela(v, c.unid);
  const L = regs(c.reg).filter((r) => r && r.data && r.peso).slice().sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  const W = svg.clientWidth;
  const H = svg.clientHeight;
  if (!W || !H) return;
  if (!L.length) {
    svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="currentColor" opacity=".55" font-size="14">Registre seu peso para ver o gráfico</text>`;
    return;
  }
  const pl = mini ? 30 : 44, pr = 10, pt = 10, pb = mini ? 20 : 28;
  const x0 = dt(L[0]!.data).getTime();
  const x1 = Math.max(dt(L[L.length - 1]!.data).getTime(), x0 + 7 * 864e5);
  const ys = L.map((r) => uC(r.peso));
  const lo = Math.floor(Math.min(...ys) - 1), hi = Math.ceil(Math.max(...ys) + 1);
  const X = (t: number) => pl + ((t - x0) / (x1 - x0)) * (W - pl - pr);
  const Y = (v: number) => pt + ((hi - v) / (hi - lo)) * (H - pt - pb);
  let g = '';
  const st = Math.max(1, Math.ceil((hi - lo) / (mini ? 3 : 5)));
  for (let v = lo; v <= hi; v += st) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".1"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${v}</text>`;
  const nt = W < 420 || mini ? 2 : 5;
  for (let i = 0; i <= nt; i++) {
    const t = x0 + ((x1 - x0) * i) / nt;
    g += `<text x="${X(t)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === nt ? 'end' : 'middle'}" font-size="11" fill="currentColor" opacity=".6">${br(iso(new Date(t))).slice(0, 5)}</text>`;
  }
  const pts = L.map((r) => [X(dt(r.data).getTime()), Y(uC(media(L, r.data, 7)!))] as const);
  if (!mini) g += `<path d="M${pts[0]![0]},${H - pb} L${pts.map((p) => p.join(',')).join(' L')} L${pts[pts.length - 1]![0]},${H - pb}Z" fill="var(--brand)" opacity=".07"/>`;
  if (L.length > 1) g += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="6 5" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;
  const pp = L.map((r) => [X(dt(r.data).getTime()), Y(uC(r.peso))] as const);
  if (pp.length > 1) g += `<polyline points="${pp.map((p) => p.join(',')).join(' ')}" fill="none" stroke="var(--brand)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  g += L.map((r, i) => `<circle cx="${pp[i]![0]}" cy="${pp[i]![1]}" r="${mini ? 3 : 4}" fill="var(--brand)" stroke="var(--surface)" stroke-width="1.5"><title>${br(r.data)}: ${nf(uC(r.peso))} ${c.unid}</title></circle>`).join('');
  svg.innerHTML = g;
}

/** SVG do gráfico de peso, redesenhado quando muda de tamanho ou de dados. */
export function GraficoPeso({ id, mini = false, label }: { id?: string; mini?: boolean; label: string }) {
  const c = useContexto();
  const ref = useRef<SVGSVGElement>(null);
  const dados = useRef(c);
  dados.current = c;
  useLayoutEffect(() => {
    const s = ref.current;
    if (!s) return;
    desenharPeso(s, mini, dados.current);
    const ro = new ResizeObserver(() => desenharPeso(s, mini, dados.current));
    ro.observe(s);
    return () => ro.disconnect();
  }, [mini, c.reg, c.unid]);
  return <svg id={id} ref={ref} role="img" aria-label={label} data-mini={mini ? '1' : undefined} />;
}
