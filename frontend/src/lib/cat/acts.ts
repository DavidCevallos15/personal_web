import type { Toy } from './engine';

/** Lo que Negra sabe hacer cuando se lo pides. */
export type Act = 'comer' | 'jugar' | 'lamer' | 'girar' | 'dormir';

type Triple = [number, number, number];
/** Postura que se pide en cada cuadro; `cat.ts` llega a ella con resortes. */
export interface Pose {
  crouch: number; paws: [Triple, Triple]; wrap: number; hop: number;
  /** Giro del cuerpo que se suma al natural. */
  turn: number;
  /** Vuelta completa: se aplica sin resorte. */
  spin: number;
  /** Hacia dónde mira (lado, abajo); null: sigue el cursor. */
  look: [number, number] | null;
  /** Movimiento corto de cabeza que no pasa por el resorte. */
  nod: number; tilt: number; lids: number; pupil: number | null; tongue: number; breath: number;
  mouse?: Toy; fish?: Toy & { eaten: number };
}
export interface Stage {
  /** Hasta dónde puede correr el ratón, en unidades del modelo. */
  left: number; right: number;
  /** Cursor o dedo a lo ancho; null si nadie lo mueve. */
  pointer: number | null;
}

export const FLOOR = -0.945;
export const restPose = (): Pose => ({ crouch: 0, paws: [[0, 0, 0], [0, 0, 0]], wrap: 0, hop: 0, turn: 0, spin: 0, look: null, nod: 0, tilt: 0, lids: 0, pupil: null, tongue: 0, breath: 1 });

const span = (t: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const pulse = (t: number, a: number, b: number, c: number, d: number) => span(t, a, b) * (1 - span(t, c, d));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Patas apoyadas mientras el pecho baja: el codo se dobla lo justo para no hundirse ni flotar. */
export const planted = (c: number): Triple => [0.6 * c, 0.92 * c + 0.35 * c * (1 - c), 0];
const lift = (base: Triple, to: Triple, k: number): Triple => [base[0] + (to[0] - base[0]) * k, base[1] + (to[1] - base[1]) * k, base[2] + (to[2] - base[2]) * k];
const toy = (at: Triple, turn = 0, roll = 0, size = 1, squash = 0): Toy => ({ at, turn, roll, size, squash });

/** Un acto: recibe el paso de tiempo y devuelve la postura, o null cuando terminó. */
export type Scene = (dt: number, stage: Stage) => Pose | null;

function comer(): Scene {
  let t = 0;
  const BITE = 0.72, START = 2.5, BITES = 6, END = START + BITE * BITES;
  return (dt) => {
    t += dt;
    if (t > END + 3.4) return null;
    const p = restPose(), landed = t > 1.25, down = pulse(t, 1.35, 2.3, END, END + 0.7);
    // Cae girando, rebota una vez y queda entre las patas
    const fall = Math.max(0, t - 0.55), y = landed ? FLOOR + 0.13 + Math.abs(Math.sin((t - 1.25) * 8)) * 0.13 * Math.exp(-(t - 1.25) * 5) : Math.max(FLOOR + 0.13, 1.35 - span(t, 0, 0.5) * 0.35 - fall * fall * 3.9);
    const chew = t > START && t < END ? (t - START) / BITE : 0, inBite = chew % 1;
    // Un manotazo final saca el espinazo de la letra
    const off = Math.max(0, t - END - 2.0), kick = pulse(t, END + 1.75, END + 1.95, END + 2.05, END + 2.4);
    p.fish = { ...toy([0.02 + off * 2.6, y - off * off * 3.6 + off * 1.5, 1.08], Math.sin(Math.min(t, 1.25) * 5) * 0.5 * (landed ? 0 : 1) + (inBite > 0.4 && inBite < 0.6 ? 0.10 : 0), landed ? off * -7 : Math.sin(t * 9) * 0.35, 1.2), eaten: clamp(Math.floor(chew) + span(inBite, 0.35, 0.5), 0, BITES) / BITES };
    if (chew >= 1 || t >= END) p.fish.eaten = t >= END ? 1 : p.fish.eaten;
    p.crouch = down * 0.80;
    const base = planted(p.crouch);
    p.paws = [base, lift(base, [0.75, 0.25, 0.5], kick)];
    p.look = t < 1.35 ? [0.05, clamp((0.55 - y) * 0.5, -0.4, 0.55)] : t < END + 0.4 ? [0.05, 1.12 * down] : off > 0 ? [0.5, 0.3] : [0, 0.05];
    p.nod = t > START && t < END ? Math.sin(inBite * Math.PI * 2) * 0.13 : 0;
    p.lids = t > START && t < END ? 0.45 : t > END + 2.6 ? 0.8 * pulse(t, END + 2.6, END + 2.9, END + 3.1, END + 3.4) : 0;
    p.pupil = t < START ? 0.95 : null;
    // Se relame dos veces
    p.tongue = t > END + 0.5 && t < END + 1.7 ? Math.max(0, Math.sin((t - END - 0.5) * 10.5)) * 0.8 : 0;
    return p;
  };
}

function jugar(): Scene {
  let t = 0, x = -99, v = 0, y = 0, vy = 0, face = 1, goal = 0, next = 0, squash = 0, hits = 0, side = 0, swat = 9, struck = true, dizzy = 0;
  return (dt, { left, right, pointer }) => {
    t += dt; swat += dt; dizzy = Math.max(0, dizzy - dt); squash = Math.max(0, squash - dt * 3.5);
    if (x === -99) { x = right + 0.5; goal = 0.5; next = 1.2; }
    // Tras seis manotazos, o si se alarga, el ratón escapa
    const leaving = hits >= 6 || t > 24;
    if (leaving && dizzy <= 0) { goal = right + 1.2; if (x > right + 0.6) return null; }
    else if (pointer !== null && t > 0.8) goal = clamp(pointer, left, right);
    else if (t > next) { goal = goal > (left + right) / 2 ? left + Math.random() * 0.4 : right - Math.random() * 0.4; next = t + 0.5 + Math.random() * 1.1; }
    if (dizzy <= 0) { const want = clamp((goal - x) * 5, -2.1, 2.1); v += (want - v) * Math.min(1, dt * 9); } else v *= Math.exp(-dt * 1.6);
    x += v * dt; vy -= 9 * dt; y = Math.max(0, y + vy * dt); if (y === 0 && vy < 0) vy *= -0.35;
    if (!leaving) { if (x < left) { x = left; v = Math.abs(v) * 0.5; } if (x > right && t > 1.5) { x = right; v = -Math.abs(v) * 0.5; } }
    if (Math.abs(v) > 0.15 && dizzy <= 0) face = Math.sign(v);

    const p = restPose(), near = Math.abs(x) < 0.72 && t > 0.9 && !leaving;
    if (near && swat > 0.95) { swat = 0; side = x < -0.08 ? 0 : 1; struck = false; }
    const reach = clamp((side ? x - 0.12 : -x - 0.22) * 1.1, -0.35, 0.75), up = pulse(swat, 0, 0.13, 0.17, 0.27);
    if (!struck && swat > 0.22) {
      struck = true;
      if (Math.abs(x) < 0.85) { hits += 1; dizzy = 0.75; squash = 1; vy = 1.7; v = (x < 0 ? -1 : 1) * (Math.random() < 0.4 ? -1 : 1) * (1.5 + Math.random() * 0.9); }
    }
    p.crouch = leaving ? 0.12 : 0.36;
    const base = planted(p.crouch), hit = pulse(swat, 0.17, 0.25, 0.42, 0.62);
    const arm = lift(lift(base, [1.25, 0.35, reach * 0.6], up), [0.62, 0.12, reach], hit);
    p.paws = side ? [base, arm] : [arm, base];
    // Antes de saltar menea el cuerpo
    p.turn = clamp(x * 0.22, -0.2, 0.35) + 0.22 + (near || leaving ? 0 : Math.sin(t * 13) * 0.045);
    p.look = [clamp(Math.atan2(x, 1.0), -0.85, 0.85), clamp(0.52 - y * 0.4 - Math.abs(x) * 0.12, 0.1, 0.6)];
    p.pupil = 1;
    p.mouse = toy([x, FLOOR + 0.005 + y + (Math.abs(v) > 0.3 && y === 0 ? Math.abs(Math.sin(t * 26)) * 0.012 : 0), 0.98], face > 0 ? -0.25 : Math.PI + 0.25, dizzy > 0 ? Math.sin(dizzy * 16) * 0.4 : 0, 1, squash);
    return p;
  };
}

function lamer(): Scene {
  let t = 0;
  return (dt) => {
    t += dt;
    if (t > 7.6) return null;
    const p = restPose(), k = pulse(t, 0, 0.7, 6.4, 7.1), wash = pulse(t, 3.6, 4.0, 5.9, 6.3), lick = Math.sin(t * 8.4);
    // Primero la pata; luego se la pasa por la cara
    p.crouch = 0.05 * k;
    p.paws = [lift(planted(p.crouch), [1.9 + wash * (0.28 + 0.16 * Math.sin(t * 6)), 0.5 + wash * 0.15, 0.30 - wash * 0.30], k), planted(p.crouch)];
    p.look = k > 0.05 ? [-0.42 * k, (0.60 - wash * 0.18) * k] : null;
    p.nod = k * (1 - wash) * lick * 0.10 + wash * Math.sin(t * 6 + 1.2) * 0.07;
    p.tilt = -0.10 * k - wash * 0.16;
    p.lids = k * (0.62 + wash * 0.58);
    p.tongue = t > 0.75 ? k * (1 - wash) * clamp(0.55 + lick * 0.6, 0, 1) : 0;
    return p;
  };
}

function girar(): Scene {
  let t = 0;
  const way = Math.random() < 0.5 ? 1 : -1;
  return (dt) => {
    t += dt;
    if (t > 3.3) return null;
    const p = restPose(), go = span(t, 0.45, 2.45), step = pulse(t, 0.45, 0.6, 2.3, 2.45);
    p.wrap = pulse(t, 0, 0.45, 2.5, 3.2);
    p.spin = go * Math.PI * 2 * way;
    p.hop = step * Math.abs(Math.sin(t * 9.4)) * 0.045;
    p.crouch = 0.10 * pulse(t, 0, 0.4, 2.4, 2.9);
    const base = planted(p.crouch), s = Math.sin(t * 9.4);
    p.paws = [lift(base, [0.26, 0.30, 0], step * Math.max(0, s)), lift(base, [0.26, 0.30, 0], step * Math.max(0, -s))];
    // La cabeza va por delante del cuerpo y al final vuelve a buscarte
    p.look = t < 2.4 ? [0.55 * way * pulse(t, 0.1, 0.5, 1.9, 2.4), 0.08] : null;
    return p;
  };
}

function dormir(): Scene {
  let t = 0;
  return (dt) => {
    t += dt;
    if (t > 21) return null;
    const p = restPose(), k = pulse(t, 0, 1.3, 19.6, 20.8), sleep = pulse(t, 2.2, 5.2, 18.4, 19.3);
    p.crouch = k * (1 + 0.10 * sleep);
    const base = planted(k);
    p.paws = [[base[0] + 0.08 * sleep, base[1], 0.08 * k], [base[0] + 0.08 * sleep, base[1], 0.08 * k]];
    p.look = k > 0.05 ? [0.02 + sleep * 0.05, 0.10 + sleep * 0.30] : null;
    p.tilt = sleep * 0.17;
    // Cabecea antes de dormirse del todo
    p.nod = sleep * 0.03 * Math.sin(t * 1.5) + pulse(t, 2.2, 3.1, 3.2, 3.6) * 0.16;
    p.lids = Math.max(pulse(t, 1.6, 3.0, 3.2, 3.5) * 0.7, sleep * 1.2);
    p.breath = 1 + sleep * 0.9;
    return p;
  };
}

export const scenes: Record<Act, () => Scene> = { comer, jugar, lamer, girar, dormir };
