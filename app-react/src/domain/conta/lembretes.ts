/** Lembretes no calendário do celular: arquivo .ics com eventos repetidos e alarme (mesmo bloco nos dois sites). */
import type { Plano } from '../alimentos/tipos';

export interface ItemLembrete { id: string; t: string; h: string; dias?: number[]; desc: string }

export function itensLembrete(p: Plano | null): ItemLembrete[] {
  const R = p ? p.refeicoes : [];
  const H = ['07:30', '10:00', '12:30', '16:00', '19:30', '21:30'];
  if (!R.length) return [];
  const agua = 'Um copo de água agora ajuda a bater a meta do dia.';
  return [
    ...R.map((r, i) => ({ id: 'r' + i, t: r.nome, h: r.hora || H[i] || '12:00', desc: 'Hora da refeição do seu plano no MeuPrato.' })),
    { id: 'a1', t: 'Beber água', h: '10:30', desc: agua },
    { id: 'a2', t: 'Beber água', h: '15:00', desc: agua },
    { id: 'a3', t: 'Beber água', h: '18:30', desc: agua },
    { id: 'peso', t: 'Pesagem da semana', h: '07:00', dias: [1], desc: 'Pese-se em jejum, depois de ir ao banheiro, e registre no MeuPrato.' },
  ];
}

export const icsEsc = (t: unknown): string => String(t || '').replace(/\\/g, '\\\\').replace(/[;,]/g, (m) => '\\' + m).replace(/\r?\n/g, '\\n');

export function icsDobra(l: string): string {
  const out: string[] = [];
  let s = l;
  const tam = (x: string) => new TextEncoder().encode(x).length;
  while (tam(s) > 73) {
    let n = 73;
    while (tam(s.slice(0, n)) > 73) n--;
    out.push(s.slice(0, n));
    s = ' ' + s.slice(n);
  }
  out.push(s);
  return out.join('\r\n');
}

export function gerarICS(evs: ItemLembrete[], nome: string, appId: string, agora = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const d = agora;
  const d0 = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const st = agora.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + nome + '//Lembretes//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + nome];
  evs.forEach((e) => {
    const [hh, mm] = e.h.split(':');
    L.push('BEGIN:VEVENT', `UID:${appId}-${e.id}-${st}@lembretes`, `DTSTAMP:${st}`, `DTSTART:${d0}T${hh}${mm}00`, 'DURATION:PT15M', `RRULE:FREQ=${e.dias && e.dias.length && e.dias.length < 7 ? 'WEEKLY;BYDAY=' + e.dias.map((x) => BY[x]).join(',') : 'DAILY'}`, `SUMMARY:${icsEsc(e.t)}`, `DESCRIPTION:${icsEsc(e.desc || '')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(e.t)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(icsDobra).join('\r\n') + '\r\n';
}
