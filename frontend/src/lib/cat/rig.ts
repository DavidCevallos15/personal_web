/** Esqueleto de Negra en JS: repite las deformaciones del shader para saber dónde quedan hombros y boca, y resuelve las patas. */
export type V3 = [number, number, number];
type M3 = [V3, V3, V3]; // columnas

export const FLOOR = -0.945;
/** Cara delantera de las letras y su fondo; la gata se sienta algo atrás del borde. */
export const FRONT = 0.70, BACK = -0.38, SEAT_Z = -0.12;

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const span = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export const pulse = (t: number, a: number, b: number, c: number, d: number) => span(t, a, b) * (1 - span(t, c, d));
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => add(a, b, -1);
export const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const apply = (m: M3, v: V3): V3 => [0, 1, 2].map((i) => m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2]) as V3;
const mul = (a: M3, b: M3): M3 => [apply(a, b[0]), apply(a, b[1]), apply(a, b[2])];
const ry = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
const rx = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
const rz = (a: number): M3 => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
export const spinY = (v: V3, a: number) => apply(ry(a), v);

const NECK: V3 = [0, 0.26, 0.30], HIP: V3 = [0, -0.75, -0.30], MOUTH: V3 = [0, 0.400, 0.930];
export const SHOULDER = (side: number): V3 => [side * 0.19, -0.30, 0.36];
const ELBOW = (side: number): V3 => [side * 0.17, -0.60, 0.40];
/** Muñeca en reposo: es el punto que se guía al mover una pata. */
export const WRIST = (side: number): V3 => [side * 0.165, -0.84, 0.42];
export const WRIST_UP = WRIST(1)[1] - FLOOR;

export interface Body { crouch: number; bend: V3; reach: V3; head: V3; yaw: number; move: V3 }

/** Igual que `torso()` en shaders.ts. */
function torso(rest: V3, b: Body): V3 {
  const s = span((0.868 * (rest[1] - HIP[1]) + 0.496 * (rest[2] - HIP[2])) / 1.15, 0, 1), h = Math.max(rest[1] - FLOOR, 0);
  const hip = (1 - span(rest[2], -0.25, 0.40)) * (1 - span(rest[1], -0.70, 0.25)), fat = 1 + 0.10 * b.crouch * span(h, 0, 0.3) * (1 - span(h, 0.6, 1.2));
  const p: V3 = [rest[0] * fat, rest[1] - h * (0.52 + (0.30 - 0.52) * hip) * b.crouch, rest[2] * fat + b.crouch * 0.20 * span(h, 0, 1.1)];
  const turn = mul(mul(ry(b.bend[0] * s), rz(b.bend[1] * s)), rx(b.bend[2] * s));
  return add(add(HIP, apply(turn, sub(p, HIP))), b.reach, span(s, 0.55, 1));
}
export const toBody = (w: V3, b: Body) => spinY(sub(w, b.move), -b.yaw);
export const toWorld = (p: V3, b: Body) => add(spinY(p, b.yaw), b.move);
/** Un punto de la cabeza (en reposo) llevado al mundo. */
export function onHead(rest: V3, b: Body): V3 {
  const turn = mul(mul(ry(b.head[0]), rx(b.head[1])), rz(b.head[2]));
  return toWorld(add(torso(NECK, b), apply(turn, sub(rest, NECK))), b);
}
export const mouthAt = (b: Body) => onHead(MOUTH, b);
/** Cuello y hombros en el cuerpo, para el shader. */
export const joints = (b: Body) => [NECK, SHOULDER(-1), SHOULDER(1)].flatMap((p) => torso(p, b));
export const onTorso = (rest: V3, b: Body) => toWorld(torso(rest, b), b);

export interface Leg { arm: [number, number, number, number]; fore: number; pitch: number }
/** Dobla hombro y codo para que la muñeca llegue a `target` (mundo); si no alcanza, se estira hacia allá. */
export function solveLeg(side: number, target: V3, b: Body): Leg {
  const s = SHOULDER(side), e = sub(ELBOW(side), s), w = sub(WRIST(side), ELBOW(side)), d = sub(toBody(target, b), torso(s, b));
  const a = len(e), c = len(w), far = clamp(len(d), 0.14, a + c - 0.0015);
  // `rest`: ángulo que ya hay entre brazo y antebrazo en la malla
  const rest = Math.atan2(e[2], -e[1]) - Math.atan2(w[2], -w[1]);
  const fore = Math.acos(clamp((far * far - a * a - c * c) / (2 * a * c), -1, 1)) + rest;
  const v = add(e, apply(rx(-fore), w)), axis = cross(v, d), n = len(axis), angle = Math.atan2(n, dot(v, d));
  const k: V3 = n > 1e-5 ? [axis[0] / n, axis[1] / n, axis[2] / n] : [1, 0, 0];
  return { arm: [...k, angle], fore, pitch: k[0] * angle - fore };
}
