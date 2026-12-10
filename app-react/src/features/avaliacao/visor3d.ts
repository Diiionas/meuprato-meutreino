/**
 * Visualizador 3D do ponto de medida (three.js do mesmo CDN do original, carregado só quando a pessoa pede,
 * pelo importmap do index.html). Desenha dentro da caixa `box` e devolve a função para mudar a vista.
 */
import { GUIA } from '../../domain/avaliacao/guias';

/* eslint-disable @typescript-eslint/no-explicit-any */
type T3 = { T: any; Orbit: any };
let T3c: Promise<T3> | null = null;
function carregar3D(): Promise<T3> {
  if (!T3c) {
    const a = 'three', b = 'three/addons/controls/OrbitControls.js';
    T3c = Promise.all([import(/* @vite-ignore */ a), import(/* @vite-ignore */ b)]).then(([T, O]) => ({ T, Orbit: O.OrbitControls }));
    T3c.catch(() => { T3c = null; });
  }
  return T3c;
}

export interface Visor { vista(v: string): void }
const VISORES = new WeakMap<HTMLElement, Visor>();

export function visorDe(box: HTMLElement): Visor | undefined { return VISORES.get(box); }

export async function abrir3D(k: string, box: HTMLElement, onVista: (v: string) => void): Promise<void> {
  box.hidden = false;
  if (VISORES.get(box)) return;
  box.innerHTML = '<p class="note">Carregando o modelo 3D…</p>';
  let L: T3;
  try { L = await carregar3D(); } catch { box.innerHTML = '<p class="note">Não consegui carregar o 3D (sem internet ou navegador antigo). Use as ilustrações de frente e lado acima.</p>'; return; }
  const { T, Orbit } = L;
  const W = box.clientWidth || 300, H = Math.round(Math.min(360, W * 1.1));
  box.innerHTML = `<div class="v3dbar">${[['frente', 'Frente'], ['obliq', 'Oblíquo'], ['lado', 'Lado'], ['costas', 'Costas']].map(([v, n]) => `<button type="button" class="btn sec sm" data-v="${v}">${n}</button>`).join('')}</div><p class="note">Arraste para girar · pinça ou roda do mouse para ampliar.</p>`;
  box.querySelectorAll<HTMLButtonElement>('.v3dbar button').forEach((b) => b.addEventListener('click', () => onVista(b.dataset.v!)));
  const r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  r.setSize(W, H);
  box.prepend(r.domElement);
  r.domElement.style.cssText = 'width:100%;height:auto;touch-action:none;border-radius:12px;background:var(--surface2)';
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(32, W / H, 0.05, 20);
  cena.add(new T.HemisphereLight(0xffffff, 0x8899aa, 1.1));
  const dl = new T.DirectionalLight(0xffffff, 1.1); dl.position.set(1.5, 2.5, 2); cena.add(dl);
  const pele = new T.MeshStandardMaterial({ color: 0xd9c3ae, roughness: 0.85 }), fitaM = new T.MeshStandardMaterial({ color: 0xf08a24, emissive: 0x6a2c00, roughness: 0.5 });
  const add = (g: any, x: number, y: number, z: number, m = pele) => { const me = new T.Mesh(g, m); me.position.set(x, y, z); cena.add(me); return me; };
  const perfil = [[0, 0.84], [0.15, 0.85], [0.17, 0.92], [0.16, 1.0], [0.135, 1.08], [0.145, 1.18], [0.165, 1.3], [0.17, 1.4], [0.12, 1.445], [0.05, 1.46], [0, 1.465]].map(([x, y]) => new T.Vector2(x, y));
  const tronco = add(new T.LatheGeometry(perfil, 40), 0, 0, 0); tronco.scale.set(1, 1, 0.68);
  add(new T.CylinderGeometry(0.052, 0.058, 0.1, 24), 0, 1.5, 0); add(new T.SphereGeometry(0.1, 32, 24), 0, 1.63, 0.01);
  for (const s of [-1, 1]) {
    add(new T.CylinderGeometry(0.082, 0.05, 0.42, 24), s * 0.085, 0.66, 0); add(new T.CylinderGeometry(0.05, 0.035, 0.42, 20), s * 0.085, 0.24, 0);
    add(new T.BoxGeometry(0.07, 0.04, 0.16), s * 0.085, 0.02, 0.04);
    const b1 = add(new T.CylinderGeometry(0.047, 0.038, 0.3, 20), s * 0.205, 1.27, 0); b1.rotation.z = s * 0.12;
    const b2 = add(new T.CylinderGeometry(0.036, 0.028, 0.27, 20), s * 0.235, 0.99, 0.01); b2.rotation.z = s * 0.06;
    add(new T.SphereGeometry(0.05, 20, 16), s * 0.19, 1.41, 0);
  }
  const y = GUIA[k]!.y3!;
  let anel: any;
  if (k === 'braco') { anel = add(new T.TorusGeometry(0.049, 0.007, 10, 48), 0.207, 1.26, 0, fitaM); anel.rotation.x = Math.PI / 2; anel.rotation.y = 0.12; }
  else if (k === 'coxa') { anel = add(new T.TorusGeometry(0.074, 0.007, 10, 48), 0.085, y, 0, fitaM); anel.rotation.x = Math.PI / 2; }
  else if (k === 'pescoco') { anel = add(new T.TorusGeometry(0.057, 0.007, 10, 48), 0, y, 0, fitaM); anel.rotation.x = Math.PI / 2 - 0.15; }
  else {
    let rr = 0.15;
    for (let i = 1; i < perfil.length; i++) if (perfil[i].y >= y) { const a = perfil[i - 1], b = perfil[i]; rr = a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y); break; }
    anel = add(new T.TorusGeometry(rr + 0.006, 0.007, 10, 64), 0, y, 0, fitaM); anel.rotation.x = Math.PI / 2; anel.scale.set(1, 0.68, 1);
  }
  const alvo = new T.Vector3(k === 'braco' ? 0.15 : 0, k === 'coxa' ? 0.75 : y, 0);
  const ctl = new Orbit(cam, r.domElement);
  ctl.target.copy(alvo); ctl.enablePan = false; ctl.minDistance = 0.6; ctl.maxDistance = 3.2; ctl.enableDamping = true; ctl.autoRotate = true; ctl.autoRotateSpeed = 1.6;
  const vistas: Record<string, number[]> = { frente: [0, 0, 1], obliq: [0.7, 0, 0.7], lado: [1, 0, 0], costas: [0, 0, -1] };
  const vista = (v: string) => { const d = vistas[v] || vistas.frente!, dist = 1.7; cam.position.set(alvo.x + d[0]! * dist, alvo.y + 0.12, alvo.z + d[2]! * dist); ctl.autoRotate = false; ctl.update(); };
  vista('obliq'); ctl.autoRotate = true;
  ctl.addEventListener('start', () => { ctl.autoRotate = false; });
  let vivo = true;
  const loop = () => { if (!vivo) return; if (!box.isConnected || box.hidden) { vivo = false; r.dispose(); VISORES.delete(box); return; } ctl.update(); r.render(cena, cam); requestAnimationFrame(loop); };
  loop();
  VISORES.set(box, { vista });
}
