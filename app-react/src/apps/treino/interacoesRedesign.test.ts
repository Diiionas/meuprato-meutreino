// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { atualizarTimerDom } from './timerDom';
import { validarRegistroManual } from './registroManual';

describe('relógio estável', () => {
  it('atualiza números sem recriar botões ou perder foco', () => {
    const box = document.createElement('div');
    document.body.append(box);
    const html = () => '<div class="tb-tot"><b>0:00</b></div><div class="tb-dl"><b>0:00</b></div><div class="tb-track" aria-valuenow="0"><i></i></div><button data-act="treino-pausa">Pausar</button>';
    atualizarTimerDom(box, 'a', html, { total:'0:01', descanso:'0:10', progresso:0, segundos:0 });
    const btn = box.querySelector('button')!;
    btn.focus();
    atualizarTimerDom(box, 'a', html, { total:'0:02', descanso:'0:09', progresso:10, segundos:1 });
    expect(box.querySelector('button')).toBe(btn);
    expect(document.activeElement).toBe(btn);
    expect(box.querySelector('.tb-dl b')?.textContent).toBe('0:09');
    expect(box.querySelector('.tb-track')?.getAttribute('aria-valuenow')).toBe('1');
    atualizarTimerDom(box, 'b', html, { total:'0:02' });
    expect(document.activeElement).toBe(box.querySelector('button'));
    box.remove();
  });
});
describe('registro manual', () => {
  it('rejeita ausência e valores inválidos e aceita carga opcional', () => {
    expect(validarRegistroManual({})).not.toBeNull();
    expect(validarRegistroManual({ r:'abc' })).not.toBeNull();
    expect(validarRegistroManual({ r:'2.5' })).not.toBeNull();
    expect(validarRegistroManual({ r:'8', kg:'2', uv:'1,2,3' })).not.toBeNull();
    expect(validarRegistroManual({ r:'8', kg:'' })).toBeNull();
    expect(validarRegistroManual({ r:'8', kg:'2,5' })).toBeNull();
  });
});
