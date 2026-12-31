import { GLYPHS } from './glyphs';

/** Letra colocada en pantalla: dónde empieza, su línea de base y su tamaño, en píxeles del hero. */
export interface Letter { ch: string; x: number; base: number; size: number }

/** Cuánto entra el bisel, en em (el mismo que al generar glyphs.ts). */
const EDGE = 0.017, ROUND = 4;

/**
 * Extruye una letra. Cada vértice: x, y (em), avance del bisel (em), 1 si está atrás; normal; recorrido por el borde (em).
 * El fondo se mide en unidades de la escena, por eso va aparte.
 */
export function extrude(ch: string) {
  const { c, t } = GLYPHS[ch], rows: number[] = [], faces: number[] = [];
  const outline = c.map((flat) => {
    const p: [number, number][] = []; for (let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]);
    const n = p.length, side = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    // Inglete en las esquinas para que el bisel no se abra
    const miter = p.map((_, i) => { const a = side[(i + n - 1) % n], b = side[i], m = [a[0] + b[0], a[1] + b[1]], q = m[0] ** 2 + m[1] ** 2 || 1, k = Math.min(2 / q, 1.8 / Math.sqrt(q)); return [m[0] * k, m[1] * k]; });
    return { p, side, miter, n };
  });
  for (const { p, miter } of outline) p.forEach((q, i) => rows.push(q[0] - miter[i][0] * EDGE, q[1] - miter[i][1] * EDGE, 0, 0, 0, 0, 1, 0));
  faces.push(...t);
  for (const { p, side, miter, n } of outline) {
    let run = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, l = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]);
      // Curva: normal compartida con la vecina; esquina viva: cada cara con la suya
      const soft = (v: number, w: number[]) => { const o = side[v]; return o[0] * w[0] + o[1] * w[1] > 0.8 ? [(o[0] + w[0]) / 2, (o[1] + w[1]) / 2] : w; };
      const ends = [[i, soft((i + n - 1) % n, side[i]), run], [j, soft(j, side[i]), run + l]] as [number, number[], number][], base = rows.length / 8;
      for (let k = 0; k <= ROUND + 1; k++) {
        const a = (Math.min(k, ROUND) / ROUND) * (Math.PI / 2), back = k > ROUND ? 1 : 0;
        for (const [v, w, s] of ends) { const q = p[v], m = miter[v], inset = EDGE * (1 - Math.sin(a)); rows.push(q[0] - m[0] * inset, q[1] - m[1] * inset, -EDGE * (1 - Math.cos(a)), back, w[0] * Math.sin(a), w[1] * Math.sin(a), Math.cos(a), s); }
        if (k <= ROUND) { const b = base + k * 2; faces.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      }
      run += l;
    }
  }
  return { data: new Float32Array(rows), index: new Uint16Array(faces) };
}
