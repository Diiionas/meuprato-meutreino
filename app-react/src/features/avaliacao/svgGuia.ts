/** Ilustrações das guias de medição (frente e lado, com a fita no ponto). Só constantes entram no desenho. */
const FIG_Y: Record<string, number> = { pescoco: 44, cintura: 100, abdomen: 111, quadril: 136, braco: 80, coxa: 162 };

function figura(lado: boolean): string {
  return lado
    ? `<g class="corpo"><circle cx="60" cy="22" r="13"/><path d="M55 34h9v12h-9z"/><path d="M50 46c10-3 18-1 22 6 4 10 2 24-2 34-2 8 2 16 4 24 4 14 4 24 0 32l-2 70h-14l-4-70c-6-8-8-20-6-34 2-12 4-20 2-28-2-12-2-24 0-34z"/><path d="M56 50c6 2 8 10 6 24l-2 24c0 8 0 14-2 18-3-6-4-14-4-22l0-26c0-8 0-14 2-18z" class="br"/></g>`
    : `<g class="corpo"><circle cx="60" cy="22" r="13"/><path d="M54 34h12v12H54z"/><path d="M32 50c8-5 18-6 28-6s20 1 28 6c3 12 0 26-6 38-2 6 0 10 2 16 4 10 6 22 4 34l-6 4-8 80h-12l-4-72h-4l-4 72H38l-8-80-6-4c-2-12 0-24 4-34 2-6 4-10 2-16-6-12-9-26-6-38z"/><path d="M32 52c-6 6-10 18-10 34s-2 34 0 48l8 2c0-14 2-30 4-46z"/><path d="M88 52c6 6 10 18 10 34s2 34 0 48l-8 2c0-14-2-30-4-46z"/></g>`;
}

export function svgGuia(k: string, unid: 'kg' | 'lb'): string {
  if (k === 'peso') return `<svg viewBox="0 0 120 240" class="gsvg" aria-hidden="true">${figura(false)}<rect x="28" y="222" width="64" height="12" rx="4" class="bal"/><text x="60" y="231" class="gtx">${unid}</text><circle cx="60" cy="228" r="2" class="pul"/></svg>`;
  if (k === 'altura') return `<svg viewBox="0 0 120 240" class="gsvg" aria-hidden="true"><rect x="100" y="2" width="4" height="236" class="parede"/>${figura(true)}<path d="M60 6h44" class="fita-alt"/><path d="M110 9v226" class="cota"/><path d="M106 9h8M106 235h8" class="cota"/></svg>`;
  const y = FIG_Y[k]!;
  const larg = ({ pescoco: [54, 66], cintura: [40, 80], abdomen: [39, 81], quadril: [34, 86], braco: [19, 31], coxa: [36, 56] } as Record<string, [number, number]>)[k]!;
  const ly = ({ pescoco: [54, 64], cintura: [50, 72], abdomen: [50, 74], quadril: [48, 76], braco: [50, 62], coxa: [52, 70] } as Record<string, [number, number]>)[k]!;
  const anel = (x0: number, x1: number) => `<ellipse cx="${(x0 + x1) / 2}" cy="${y}" rx="${(x1 - x0) / 2 + 1.5}" ry="3.2" class="fita"/><circle cx="${(x0 + x1) / 2}" cy="${y + 3.2}" r="2.6" class="pul"/>`;
  const lado = k === 'braco' ? '' : `<svg viewBox="0 0 120 240" class="gsvg" aria-hidden="true">${figura(true)}${anel(...ly)}<text x="60" y="238" class="gtx">lado</text></svg>`;
  return `<svg viewBox="0 0 120 240" class="gsvg" aria-hidden="true">${figura(false)}${anel(...larg)}<text x="60" y="238" class="gtx">frente</text></svg>${lado}`;
}
