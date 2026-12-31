import { FLOOR, FRONT, type V3 } from './rig';

/** Cadena con peso (Verlet): la cola y el hilo del ratón. Los primeros `fixed` puntos los mueve quien la usa. */
export class Chain {
  at: V3[]; private old: V3[]; private gap: number; private fixed: number;
  constructor(start: V3[], gap: number, fixed: number) { this.gap = gap; this.fixed = fixed; this.at = start.map((p) => [...p] as V3); this.old = start.map((p) => [...p] as V3); }
  push(i: number, v: V3) { for (let k = 0; k < 3; k++) this.old[i][k] -= v[k]; }
  speed(i: number): V3 { return [0, 1, 2].map((k) => this.at[i][k] - this.old[i][k]) as V3; }
  /** `rest`: tendencia a mantener la forma; `skin`: radio con el que choca contra las letras, 0 si las ignora. */
  step(dt: number, { gravity = 7, drag = 1.6, stiff = 0, skin = 0, force }: { gravity?: number; drag?: number; stiff?: number; skin?: number; force?: (i: number, t: number) => V3 }) {
    const n = this.at.length, keep = Math.exp(-drag * dt);
    for (let i = this.fixed; i < n; i++) {
      const p = this.at[i], o = this.old[i], f = force?.(i, i / (n - 1)) ?? [0, 0, 0];
      for (let k = 0; k < 3; k++) { const v = (p[k] - o[k]) * keep; o[k] = p[k]; p[k] += v + (f[k] - (k === 1 ? gravity : 0)) * dt * dt; }
    }
    for (let pass = 0; pass < 14; pass++) {
      for (let i = 1; i < n; i++) this.pull(i - 1, i, this.gap, 1);
      if (stiff) for (let i = 2; i < n; i++) this.pull(i - 2, i, this.gap * 1.96, stiff);
      if (skin) for (let i = this.fixed; i < n; i++) this.collide(this.at[i], skin);
    }
  }
  private pull(a: number, b: number, want: number, k: number) {
    const p = this.at[a], q = this.at[b], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || 1e-6;
    if (k < 1 && l > want) return;
    const wa = a < this.fixed ? 0 : 1, wb = b < this.fixed ? 0 : 1; if (!wa && !wb) return;
    const m = ((l - want) / l / (wa + wb)) * k;
    p[0] += dx * m * wa; p[1] += dy * m * wa; p[2] += dz * m * wa; q[0] -= dx * m * wb; q[1] -= dy * m * wb; q[2] -= dz * m * wb;
  }
  /** Descansa sobre las letras o cae por delante de su cara. */
  private collide(p: V3, r: number) {
    const under = FLOOR + r - p[1], inside = FRONT + r - p[2];
    if (under <= 0 || inside <= 0) return;
    if (under < inside) p[1] += under; else p[2] += inside;
  }
}
