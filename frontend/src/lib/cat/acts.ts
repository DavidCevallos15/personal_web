import { Chain } from './chain';
import type { Toy } from './engine';
import { add, clamp, FLOOR, len, lerp, mouthAt, onHead, pulse, span, sub, WRIST_UP, type Body, type V3 } from './rig';

/** Lo que Negra sabe hacer cuando se lo pides. */
export type Act = 'comer' | 'jugar' | 'lamer' | 'girar' | 'dormir';

/** Postura que se pide en cada cuadro; `cat.ts` llega a ella con resortes y pone las patas. */
export interface Pose {
  crouch: number;
  /** 0 sentada, 1 en cuatro patas. */
  stand: number;
  /** Columna: torsión, inclinación de lado, y adelante (+) o atrás (-). */
  bend: V3;
  /** Giro del cuerpo que se suma al natural, y vuelta completa (sin resorte). */
  turn: number; spin: number; rise: number;
  /** Hacia dónde mira (lado, abajo), respecto al cuerpo ya girado; null: sigue el cursor. */
  look: [number, number] | null;
  tilt: number; nod: number;
  /** Lleva la boca a un punto del mundo; `pull` es cuánto. */
  mouth: { at: V3; pull: number } | null;
  /** Muñecas en el mundo; null: apoyada donde le toca, con pasos. */
  feet: [V3 | null, V3 | null]; quick: number; curl: [number, number];
  jaw: number; tongue: number; lids: number; pupil: number | null; ears: number; breath: number; wag: number;
  mouse?: Toy; cord?: V3[]; fish?: Toy & { eaten: number }; chunk?: Toy;
}
export interface Stage {
  /** Bordes y techo visibles, en unidades de la escena. */
  left: number; right: number; top: number;
  /** Cursor o dedo; null si nadie lo mueve. */
  pointer: [number, number] | null;
  /** Cómo quedó el cuerpo y dónde están las muñecas en el cuadro anterior. */
  body: Body; paws: [V3, V3];
}

export const restPose = (): Pose => ({ crouch: 0, stand: 0, bend: [0, 0, 0], turn: 0, spin: 0, rise: 0, look: null, tilt: 0, nod: 0, mouth: null, feet: [null, null], quick: 14, curl: [0, 0], jaw: 0, tongue: 0, lids: 0, pupil: null, ears: 0, breath: 1, wag: 1 });
const toy = (at: V3, turn = 0, roll = 0, size = 1, squash = 0, lean = 0): Toy => ({ at, turn, roll, size, squash, lean });
const STAND = FLOOR + WRIST_UP;

/** Un acto: recibe el paso de tiempo y devuelve la postura, o null cuando terminó. */
export type Scene = (dt: number, stage: Stage) => Pose | null;

/** Cae el pescado, lo huele, le arranca cinco bocados y los mastica; al final presume el espinazo y lo tira. */
function comer(): Scene {
  const LAND = 0.62, START = 1.75, BITE = 1.45, BITES = 5, DONE = START + BITE * BITES, SIZE = 1.3, X = -0.06;
  let t = 0, flung: { at: V3; v: V3; a: number } | null = null;
  return (dt, { top, body }) => {
    t += dt;
    if (t > DONE + 4.4) return null;
    const p = restPose(), mouth = mouthAt(body), bites = clamp((t - START) / BITE, 0, BITES), i = Math.min(BITES - 1, Math.floor(bites)), u = t < START || t >= DONE ? 0 : bites - i, w = t - DONE;
    const eaten = t >= DONE ? 1 : (i + span(u, 0.33, 0.38)) / BITES, edge = (-0.17 + eaten * 0.29) * SIZE;
    p.pupil = t < START ? 0.95 : null;
    if (t < START) {
      const drop = FLOOR + 0.115 + Math.max(0, (top + 0.4 - FLOOR) * (1 - (t / LAND) ** 2)), hop = t > LAND ? Math.abs(Math.sin((t - LAND) * 9)) * 0.10 * Math.exp(-(t - LAND) * 6) : 0;
      p.fish = { ...toy([X - edge + (1 - span(t, 0, LAND)) * 0.75, drop + hop, 0.60 + (1 - span(t, LAND * 0.5, LAND)) * 0.35], 0, t < LAND ? (LAND - t) * 2.4 : hop * 1.2, SIZE, 0, -0.35), eaten: 0 };
      // Lo ve caer, se agacha y lo huele
      const near = span(t, 0.75, 1.25);
      p.crouch = near * 0.34; p.bend = [0, 0, 0.12 * near]; p.look = [0, clamp(0.05 - (drop - 0.2) * 0.5, -0.45, 0.5) * (1 - near) + near * 0.5];
      p.mouth = { at: [X, FLOOR + 0.44, 0.78], pull: near }; p.nod = near * Math.sin(t * 24) * 0.022; p.ears = -0.1;
    } else if (t < DONE) {
      const down = pulse(u, 0, 0.15, 0.33, 0.50), chewing = span(u, 0.42, 0.50) * (1 - span(u, 0.94, 1)), way = i % 2 ? 1 : -1, tug = pulse(u, 0.20, 0.31, 0.34, 0.42), hold = pulse(u, 0, 0.13, 0.36, 0.52);
      p.crouch = 0.30 + down * 0.08; p.bend = [way * tug * 0.10, chewing * way * 0.03, 0.10 + 0.10 * down];
      p.look = [way * (tug * 0.16 + chewing * 0.05), 0.24 + down * 0.22]; p.tilt = way * (chewing * 0.15 + tug * 0.16);
      p.mouth = { at: lerp([X, FLOOR + 0.58, 0.74], [X, FLOOR + 0.40 + tug * 0.10, 0.78], down), pull: 1 };
      const munch = Math.max(0, Math.sin((u - 0.44) * Math.PI * 2 * 5.4));
      p.jaw = 0.50 * pulse(u, 0.03, 0.13, 0.16, 0.21) + chewing * munch * 0.26; p.nod = chewing * munch * 0.035;
      p.lids = chewing * 0.42; p.ears = tug * 0.45;
      p.fish = { ...toy([X - edge, FLOOR + 0.115 + hold * 0.235 + tug * 0.08, 0.60 + hold * 0.08], way * tug * 0.12, hold * -0.10 + tug * 0.26, SIZE, 0, -0.35), eaten };
      if (u > 0.33) { const s = 1.25 * (1 - span(u, 0.50, 0.93) * 0.95); if (s > 0.12) p.chunk = toy(add(mouth, [0.015 * way, -0.004 - p.jaw * 0.03, 0.028]), 0.2, way * 0.5 + munch * 0.3, s); }
      // Una pata sujeta el resto contra la letra
      p.feet = [null, [X - edge + 0.17 * SIZE, FLOOR + 0.215 + hold * 0.205 + tug * 0.10, 0.56 + hold * 0.08]]; p.curl = [0, 0.15];
    } else {
      const grab = pulse(w, 0, 0.28, 0.42, 0.95), up = span(w, 0.45, 1.15), shake = pulse(w, 2.0, 2.1, 2.45, 2.55);
      p.crouch = 0.40 * (1 - up); p.bend = [0, 0, 0.18 * (1 - up)]; p.jaw = 0.42 * pulse(w, 0.05, 0.2, 0.28, 0.40) + (flung ? 0 : 0.05 * up);
      p.mouth = grab > 0.01 ? { at: [X, FLOOR + 0.24, 0.76], pull: grab } : null;
      p.look = w < 0.45 ? [0, 0.6] : w < 2.0 ? [0.04, -0.06] : w < 2.6 ? [Math.sin((w - 2.0) * 21) * 0.55 * shake, 0.02] : null;
      p.tilt = w > 1.0 && w < 2.0 ? 0.10 : 0; p.lids = pulse(w, 1.25, 1.45, 1.6, 1.8) * 0.9;
      const held = add(mouth, [0, -0.012, 0.030]);
      if (w < 0.30) p.fish = { ...toy([X, FLOOR + 0.115, 0.60], 0, 0, SIZE, 0, -0.35 * (1 - span(w, 0.2, 0.36))), eaten: 1 };
      else if (w < 2.40) p.fish = { ...toy(lerp([X, FLOOR + 0.115, 0.60], held, span(w, 0.30, 0.44)), body.head[0] * 0.8 + body.yaw * 0.8, body.head[2] + Math.sin(w * 30) * 0.12 * shake, SIZE), eaten: 1 };
      else {
        flung ??= { at: held, v: [2.5, 1.9, 0.9], a: 0 };
        flung.v[1] -= 7.5 * dt; flung.at = add(flung.at, flung.v, dt); flung.a -= dt * 9;
        if (flung.at[1] > -4) p.fish = { ...toy(flung.at, 0, flung.a, SIZE), eaten: 1 };
      }
      // Se relame
      const lick = w - 3.0; p.tongue = lick > 0 && lick < 1.15 ? Math.max(0, Math.sin(lick * 11)) * 0.85 : 0; p.jaw += p.tongue * 0.14; p.nod = -p.tongue * 0.05;
      if (lick > 0) p.lids = Math.max(p.lids, 0.35 * pulse(lick, 0, 0.3, 1.1, 1.4));
    }
    return p;
  };
}

/** Un ratón de juguete cuelga de un hilo: lo mueves tú con el cursor o el dedo, y ella intenta agarrarlo. */
function jugar(): Scene {
  const LONG = 1.9, N = 12;
  let t = 0, cord: Chain | null = null, hand: V3 = [0.3, 4, 1.00], wait = 1.0, mode: 'mira' | 'zarpa' | 'abraza' | 'atrapa' = 'mira', m = 0, side = 1, touched = false, hits = 0, caught = 0, aim: V3 = [0, 0, 0], roll = 0, twirl = 0, spin = 2;
  return (dt, { left, right, top, pointer, body, paws }) => {
    t += dt; m += dt; wait -= dt;
    const leaving = caught >= 2 || t > 30, away = top + LONG + 0.5;
    const want: [number, number] = leaving && mode === 'mira' ? [0.3, away] : pointer && t > 0.7
      ? [clamp(pointer[0], left + 0.2, right - 0.2), clamp(pointer[1], -0.75, 0.85)]
      : [0.52 * Math.sin(t * 1.15) + 0.16 * Math.sin(t * 2.9), -0.22 + 0.30 * Math.sin(t * 1.6 + 1) + 0.10 * Math.max(0, Math.sin(t * 5))];
    const ease = Math.min(1, dt * (leaving ? 2.2 : t < 1.3 ? 3.2 : 9));
    if (!cord) { hand = [0.3, top + LONG + 0.3, 1.00]; cord = new Chain(Array.from({ length: N }, (_, i): V3 => [0.3, hand[1] - (i * LONG) / (N - 1), 1.00]), LONG / (N - 1), 1); }
    hand = [hand[0] + (want[0] - hand[0]) * ease, hand[1] + (want[1] + LONG - hand[1]) * ease, 1.00];
    if (leaving && hand[1] > away + LONG - 0.35) return null;
    cord.at[0] = [...hand];
    const last = N - 1, held = mode === 'atrapa';
    const hug: V3 = [-0.08 + Math.sin(t * 9) * 0.015, -0.26 + Math.sin(t * 13) * 0.012, 0.62];
    if (held) { const p = lerp(cord.at[last], hug, Math.min(1, dt * 16)); cord.at[last] = p; }
    cord.step(Math.min(dt, 1 / 30), { gravity: 9, drag: 0.55 });
    if (held) cord.at[last] = lerp(cord.at[last], hug, 0.6);
    const tie = cord.at[last], before = cord.at[last - 2], mouse: V3 = add(tie, [0, -0.10, 0]), lag = cord.speed(last), v: V3 = [lag[0] / dt, lag[1] / dt, lag[2] / dt];
    roll += (clamp(Math.atan2(tie[0] - before[0], before[1] - tie[1]) + v[0] * 0.10, -1.1, 1.1) - roll) * Math.min(1, dt * 12);
    spin += (0 - spin) * Math.min(1, dt * 0.7); twirl += spin * dt;

    const p = restPose(), [x, y] = mouse, reachable = Math.abs(x + 0.1) < 0.80 && y < 0.60 && y > -0.95 && t > 1.0 && !leaving;
    const knock = (power: number) => { cord!.push(last, [((x < -0.12 ? -1 : 1) * (Math.random() < 0.3 ? -1 : 1) * power) * dt, power * 0.45 * dt, 0.5 * dt]); spin = 9 * (Math.random() < 0.5 ? -1 : 1); };
    const tip = (i: number) => add(paws[i], [0, 0.03, 0.07]);
    if (mode === 'mira' && wait <= 0 && reachable) { mode = y > -0.45 && Math.abs(x + 0.1) < 0.5 && (hits > 2 || Math.random() < 0.35) ? 'abraza' : 'zarpa'; m = 0; touched = false; side = x < -0.16 ? 0 : 1; }

    // Sigue el ratón con la cabeza; agazapada si va bajo, erguida si va alto
    const high = span(y, -0.35, 0.45), eyes: V3 = onHead([0, 0.58, 0.75], body);
    p.look = [clamp(Math.atan2(x - eyes[0], 0.95) * 1.1, -0.95, 0.95), clamp((eyes[1] - y) * 0.85, -0.55, 0.62)];
    p.pupil = 1; p.wag = 2.6; p.quick = 30;
    p.crouch = 0.34 * (1 - high); p.bend = [clamp(x * 0.22, -0.2, 0.2), clamp(-x * 0.06, -0.06, 0.06), -0.16 * high]; p.turn = 0.22 + clamp(x * 0.20, -0.18, 0.25);
    if (mode === 'mira' && wait < 0.35 && reachable) { p.turn += Math.sin(t * 24) * 0.045; p.crouch += 0.10; }

    if (mode === 'zarpa') {
      const strike = span(m, 0.10, 0.19);
      if (m < 0.12) aim = add(mouse, v, 0.06);
      const cocked: V3 = [side ? 0.20 : -0.42, clamp(y - 0.05, -0.55, 0.0), 0.46], back = m > 0.30;
      const swipe: V3 = add(aim, [(side ? -0.10 : 0.10) * span(m, 0.19, 0.30), -0.05 - 0.12 * span(m, 0.19, 0.30), -0.03]);
      if (!back) p.feet[side] = lerp(cocked, swipe, strike);
      p.curl[side] = -0.5 * (1 - strike) + 0.35 * strike; p.bend[2] -= 0.10 * strike; p.bend[0] += (side ? -0.12 : 0.12) * strike; p.quick = 46;
      if (!touched && m > 0.12 && m < 0.34 && len(sub(tip(side), mouse)) < 0.24) { touched = true; hits += 1; knock(3.4); }
      if (m > 0.42) { mode = 'mira'; wait = Math.random() < 0.4 ? 0.08 : 0.35 + Math.random() * 0.8; }
    } else if (mode === 'abraza') {
      const reach = span(m, 0.14, 0.32);
      p.crouch = 0.42 * (1 - reach); p.bend[2] = 0.10 * (1 - reach) - 0.42 * reach; p.rise = 0.05 * pulse(m, 0.16, 0.3, 0.42, 0.6);
      if (m > 0.08 && m < 0.62) p.feet = [add(mouse, [-0.12, -0.07, -0.02]), add(mouse, [0.12, -0.07, -0.02])];
      p.quick = 40; p.ears = 0.5;
      if (m > 0.22 && m < 0.62 && len(sub(tip(0), mouse)) < 0.27 && len(sub(tip(1), mouse)) < 0.27) { mode = 'atrapa'; m = 0; }
      else if (m > 0.75) { mode = 'mira'; wait = 0.6 + Math.random() * 0.6; knock(1.6); }
    } else if (mode === 'atrapa') {
      // Lo abraza, lo muerde y al rato se le escapa
      const chew = Math.max(0, Math.sin(m * 15)), k = pulse(m, 0, 0.25, 2.0, 2.2);
      p.crouch = 0.20; p.bend = [Math.sin(m * 9) * 0.05 * k, 0.05 * k, -0.10 * k]; p.feet = [add(hug, [-0.115, -0.10, 0.02]), add(hug, [0.115, -0.10, 0.02])]; p.curl = [0.5, 0.5]; p.quick = 26;
      p.mouth = { at: add(hug, [0.0, 0.055, 0.075]), pull: k }; p.look = [0, 0.50]; p.tilt = Math.sin(m * 9) * 0.12 * k; p.jaw = k * chew * 0.38; p.lids = 0.30 * k; p.ears = 0.7;
      if (m > 2.2) { mode = 'mira'; caught += 1; hits = 0; wait = 0.9; knock(2.6); }
    }
    p.mouse = toy(add(mouse, [0, -0.095, 0]), held ? 0.4 : -0.35 + Math.sin(twirl) * 0.7, roll + (held ? -0.3 : 0), 1.12, held ? 0.25 : 0);
    p.cord = [...cord.at.slice(0, last), add(tie, [0, -0.005, 0])];
    return p;
  };
}

/** Se lame la pata y luego se la pasa por la mejilla y la oreja, varias veces. */
function lamer(): Scene {
  let t = 0;
  return (dt, { body }) => {
    t += dt;
    if (t > 9.2) return null;
    const p = restPose(), k = pulse(t, 0.1, 0.9, 8.0, 8.7), wash = Math.max(pulse(t, 3.0, 3.4, 4.9, 5.2), pulse(t, 6.3, 6.6, 7.8, 8.1)), lick = 1 - wash, s = t * 7.2, stroke = Math.sin(s);
    const mouth = mouthAt(body), rub = t * 5.2;
    p.bend = [-0.10 * k, 0.05 * k + wash * 0.05, 0.10 * k]; p.crouch = 0.04 * k;
    p.look = k > 0.03 ? [-0.20 * k + wash * 0.10, (0.42 + wash * 0.10) * k] : null; p.tilt = -0.10 * k * lick + wash * (0.30 + 0.08 * Math.sin(rub));
    p.mouth = { at: [-0.20, -0.10 - wash * 0.06, 0.56], pull: k * 0.95 };
    // Al lamer, la cabeza sube y la pata baja; al lavarse, la pata va de la oreja al hocico
    const paw: V3 = add(mouth, [-0.015, -0.145 - stroke * 0.014, 0.035]), a = onHead([-0.27, 0.74, 0.90], body), b = onHead([-0.15, 0.45, 1.03], body), face = add(lerp(a, b, 0.5 + 0.5 * Math.sin(rub)), [0, -0.09, 0.02]);
    if (k > 0.05) p.feet[0] = lerp(paw, face, wash);
    p.curl[0] = -0.35 * k * lick + 0.55 * wash; p.quick = 17;
    p.nod = k * lick * stroke * -0.055; p.jaw = k * lick * 0.17; p.tongue = k > 0.8 ? lick * clamp(0.62 + 0.5 * Math.sin(s + 1.1), 0, 1) : 0;
    p.lids = k * (0.55 + wash * 0.65); p.ears = wash * 0.35 * (0.5 + 0.5 * Math.sin(rub)); p.wag = 0.5;
    return p;
  };
}

/** Se para en cuatro patas, camina en círculo sobre su sitio, a medio camino te mira por encima del hombro, y vuelve a sentarse. */
function girar(): Scene {
  let t = 0;
  const way = Math.random() < 0.5 ? 1 : -1;
  // Se detiene donde el cuello alcanza a mirarte
  const half = way > 0 ? 3.75 : 2.95, over = way > 0 ? 1.90 : 2.86, UP = 0.75, MID = 2.75, GO = 3.65, END = 5.55;
  const walk = (a: number, b: number) => { const k = clamp((t - a) / (b - a), 0, 1), e = 0.16; return k < e ? (k * k) / (2 * e * (1 - e)) : k > 1 - e ? 1 - (1 - k) ** 2 / (2 * e * (1 - e)) : (k - e / 2) / (1 - e); };
  return (dt) => {
    t += dt;
    if (t > END + 1.3) return null;
    const p = restPose(), going = Math.max(pulse(t, UP - 0.1, UP + 0.3, MID - 0.3, MID), pulse(t, GO - 0.1, GO + 0.3, END - 0.3, END)), back = pulse(t, MID - 0.25, MID + 0.15, GO - 0.15, GO + 0.35);
    p.stand = pulse(t, 0.18, UP, END + 0.05, END + 0.65);
    p.spin = way * (walk(UP, MID) * half + walk(GO, END) * (Math.PI * 2 - half));
    // Al pararse y al sentarse se inclina hacia delante; al caminar, el lomo se curva hacia donde va
    p.bend = [way * (0.34 * going + 0.14 * back), way * -0.05 * going, 0.10 * pulse(t, 0, 0.3, 0.5, 0.9) + 0.08 * pulse(t, END, END + 0.25, END + 0.4, END + 0.8)];
    p.rise = going * 0.012 * Math.abs(Math.sin(t * 8.2)); p.crouch = 0.10 * pulse(t, 0, 0.2, 0.25, 0.5);
    p.look = t < 0.35 || t > END - 0.1 ? null : [way * (0.85 * going + over * back), 0.16 * going - 0.04 * back];
    p.tilt = way * -0.10 * back; p.lids = pulse(t, MID + 0.25, MID + 0.4, MID + 0.45, MID + 0.65); p.wag = 1.2; p.quick = 20;
    return p;
  };
}

/** Bosteza, baja el pecho, apoya la mejilla en una pata y se duerme de lado. */
function dormir(): Scene {
  let t = 0;
  return (dt) => {
    t += dt;
    if (t > 26) return null;
    const p = restPose(), lie = pulse(t, 1.2, 2.6, 23.6, 25.2), rest = pulse(t, 3.6, 5.6, 22.0, 23.4), yawn = Math.max(pulse(t, 0.15, 0.7, 1.0, 1.5), pulse(t, 23.0, 23.5, 23.9, 24.4) * 0.9), doze = pulse(t, 2.8, 3.3, 3.35, 3.6);
    p.crouch = lie; p.bend = [-0.10 * rest, 0.16 * rest, 0.04 * lie]; p.turn = 0.05 * lie;
    // Una pata de almohada colgando del borde, la otra recogida
    if (lie > 0.35) p.feet = [[-0.16, STAND - 0.015, 0.74], [0.23, STAND - 0.02, 0.56]];
    p.curl = [0.55 * lie, 0.10 * lie]; p.quick = 8;
    p.look = lie > 0.05 || yawn > 0.02 ? [0.05 * lie + rest * 0.34, 0.10 * lie + rest * 0.20 + doze * 0.25 - yawn * 0.34] : null;
    p.tilt = rest * 0.52 + yawn * 0.06;
    p.mouth = rest > 0.01 ? { at: [0.04, FLOOR + 0.225, 0.74], pull: rest } : null;
    p.jaw = yawn * 0.78; p.ears = yawn * 0.6 + (rest > 0.9 && Math.sin(t * 1.3) > 0.97 ? 0.5 : 0);
    p.lids = Math.max(yawn * 1.2, doze, rest * 1.2, lie * 0.25); p.breath = 1 + rest * 1.3; p.wag = 1 - rest * 0.75;
    return p;
  };
}

export const scenes: Record<Act, () => Scene> = { comer, jugar, lamer, girar, dormir };
