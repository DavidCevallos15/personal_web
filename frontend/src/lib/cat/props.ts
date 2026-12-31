/** Mallas de lo que acompaña a la gata, construidas al montar: nada que descargar. */
type V3 = [number, number, number];
export interface PropMesh { data: Float32Array; index: Uint16Array }

/** Contorno del cuello medido en la malla: radio, largo del pelo y cuánto sigue a la cabeza (de la garganta a la nuca). */
const NECK_RING: V3[] = [[0.259, 0.096, 0.247], [0.26, 0.095, 0.251], [0.262, 0.095, 0.261], [0.265, 0.095, 0.277], [0.272, 0.094, 0.297], [0.286, 0.094, 0.324], [0.302, 0.092, 0.361], [0.316, 0.088, 0.409], [0.326, 0.08, 0.467], [0.329, 0.071, 0.536], [0.331, 0.066, 0.613], [0.33, 0.067, 0.68], [0.328, 0.069, 0.746], [0.324, 0.068, 0.8], [0.32, 0.064, 0.847], [0.315, 0.054, 0.878], [0.311, 0.044, 0.908], [0.308, 0.042, 0.925], [0.308, 0.042, 0.94], [0.307, 0.041, 0.948], [0.308, 0.041, 0.949]];
const CENTER: V3 = [0.0, 0.3225, 0.485], FORWARD: V3 = [0.0, -0.5657, 0.8246], AXIS: V3 = [-0.0, 0.8246, 0.5657];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

class Builder {
  private rows: number[] = [];
  private faces: number[] = [];
  /** Rejilla (u, v) → posición; la normal sale de las vecinas. `flip` si queda al revés. */
  grid(nu: number, nv: number, at: (u: number, v: number) => V3, tint: V3 | ((u: number, v: number) => V3), extra: number | ((u: number, v: number) => number) = 0, flip = false) {
    const base = this.rows.length / 10, e = 1e-3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, p = at(u, v), s = Math.min(Math.max(u, e), 1 - e);
      let n = unit(cross(sub(at(s + e, v), at(s - e, v)), sub(at(s, v + e), at(s, v - e))));
      if (flip) n = [-n[0], -n[1], -n[2]];
      this.rows.push(...p, ...n, ...(typeof tint === 'function' ? tint(u, v) : tint), typeof extra === 'function' ? extra(u, v) : extra);
      if (i < nu && j < nv) { const a = base + i * (nv + 1) + j, b = a + nv + 1; this.faces.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    return this;
  }
  ball(c: V3, r: V3, tint: V3, extra = 0, nu = 10, nv = 14, tilt = 0) {
    const cs = Math.cos(tilt), sn = Math.sin(tilt);
    return this.grid(nu, nv, (u, v) => {
      const a = u * Math.PI, b = v * Math.PI * 2, x = Math.cos(a) * r[0], y = Math.sin(a) * Math.cos(b) * r[1], z = Math.sin(a) * Math.sin(b) * r[2];
      return [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs, c[2] + z];
    }, tint, extra, true);
  }
  tube(path: (t: number) => V3, radius: (t: number) => number, tint: V3, nu = 14, nv = 8, extra = 0) {
    return this.grid(nu, nv, (u, v) => {
      const p = path(u), d = unit(sub(path(u + 0.01), path(u - 0.01))), s = unit(cross(d, [0.13, 0.21, 1])), w = cross(s, d), a = v * Math.PI * 2, r = radius(u);
      return [0, 1, 2].map((k) => p[k] + (s[k] * Math.cos(a) + w[k] * Math.sin(a)) * r) as V3;
    }, tint, extra, true);
  }
  done(): PropMesh { return { data: new Float32Array(this.rows), index: new Uint16Array(this.faces) }; }
}

function ring(angle: number): V3 {
  const a = (Math.abs(((angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / Math.PI) * 20, i = Math.min(19, Math.floor(a)), f = a - i;
  return [0, 1, 2].map((k) => NECK_RING[i][k] * (1 - f) + NECK_RING[i + 1][k] * f) as V3;
}
/** Donde cuelga la placa, delante de la garganta. */
export const TAG_HOLD: [number, number, number, number] = [0, 0.140, 0.795, 0.09];

export const collar = () => new Builder().grid(64, 8, (u, v) => {
  const a = u * Math.PI * 2, [r, fur] = ring(a), b = v * Math.PI * 2, front = 0.5 + 0.5 * Math.cos(a);
  const out = r * 1.012 + fur * (0.18 + 0.42 * front) + Math.cos(b) * 0.016, up = Math.sin(b) * 0.040;
  const x = Math.sin(a) * out, f = Math.cos(a) * out;
  return [CENTER[0] + x, CENTER[1] + FORWARD[1] * f + AXIS[1] * up, CENTER[2] + FORWARD[2] * f + AXIS[2] * up];
}, [0.34, 0.012, 0.012], (u) => ring(u * Math.PI * 2)[2]).done();

/** Placa: un rectángulo con la silueta en la textura, algo abombado para que el brillo se mueva. */
export const tag = () => new Builder().grid(12, 8, (u, v) => { const x = u - 0.5, y = v - 0.5; return [x * 0.46, y * 0.23, 0.030 - (x * x + y * y) * 0.09]; }, [1, 1, 1])
  .tube((t) => [Math.cos(t * Math.PI * 2) * 0.026, 0.120 + Math.sin(t * Math.PI * 2) * 0.030, 0.012], () => 0.007, [0.75, 0.52, 0.16], 18, 6).done();

const GRAY: V3 = [0.105, 0.100, 0.110], PINK: V3 = [0.72, 0.26, 0.27];
/** Ratón de fieltro mirando a +x. */
export const mouse = () => {
  const b = new Builder();
  b.grid(18, 18, (u, v) => {
    const a = v * Math.PI * 2, s = Math.sin(Math.PI * u) ** 0.62 * (u > 0.5 ? 1 - (u - 0.5) * 0.62 : 1);
    return [(u - 0.46) * 0.36, 0.098 + Math.cos(a) * s * 0.098 - (u > 0.5 ? (u - 0.5) * 0.05 : 0), Math.sin(a) * s * 0.086];
  }, (_, v) => (Math.cos(v * Math.PI * 2) < -0.55 ? [0.42, 0.40, 0.40] : GRAY), 1, true);
  for (const z of [-1, 1]) {
    b.ball([0.062, 0.186, z * 0.062], [0.013, 0.062, 0.056], GRAY, 0, 8, 14).ball([0.070, 0.186, z * 0.062], [0.010, 0.045, 0.040], PINK, 0, 8, 14);
    b.ball([0.126, 0.116, z * 0.042], [0.013, 0.014, 0.012], [0.004, 0.004, 0.006], 0, 8, 10);
    b.ball([0.075, 0.014, z * 0.045], [0.030, 0.014, 0.017], PINK, 0, 6, 8).ball([-0.085, 0.014, z * 0.055], [0.036, 0.015, 0.019], PINK, 0, 6, 8);
  }
  b.ball([0.192, 0.080, 0], [0.014, 0.013, 0.014], PINK, 0, 8, 10);
  return b.tube((t) => [-0.155 - t * 0.27, 0.07 - 0.05 * Math.sin(t * 3) + t * t * 0.13, 0.05 * Math.sin(t * 5)], (t) => 0.013 * (1 - t * 0.72), PINK, 18, 7).done();
};

const FIN: V3 = [0.10, 0.22, 0.34], BONE: V3 = [0.86, 0.82, 0.70];
/** Sardina mirando a +x, con el espinazo por dentro. */
export const fish = () => {
  const b = new Builder(), wide = (u: number) => Math.max(0, Math.sin(Math.PI * u ** 0.80)) ** 0.75 * (0.42 + 0.58 * Math.min(1, u * 2.1));
  b.grid(26, 18, (u, v) => { const a = v * Math.PI * 2, w = wide(u); return [-0.19 + u * 0.41, Math.cos(a) * w * 0.082, Math.sin(a) * w * 0.044]; }, [1, 1, 1], 1, true);
  for (const y of [-1, 1]) b.ball([-0.225, y * 0.040, 0], [0.062, 0.024, 0.007], FIN, 0, 8, 10, y * -0.75);
  b.ball([0.000, 0.085, 0], [0.060, 0.026, 0.006], FIN, 1, 8, 10, -0.25).ball([0.035, -0.028, 0.043], [0.042, 0.015, 0.006], FIN, 1, 8, 10, 0.45);
  for (const z of [-1, 1]) b.ball([0.160, 0.018, z * 0.027], [0.016, 0.016, 0.009], [0.86, 0.80, 0.52], 0, 8, 12).ball([0.162, 0.018, z * 0.034], [0.009, 0.009, 0.006], [0.004, 0.004, 0.005], 0, 6, 10);
  b.tube((t) => [-0.20 + t * 0.33, 0, 0], () => 0.0085, BONE, 10, 7, 0.3);
  for (let i = 0; i < 6; i++) { const x = -0.130 + i * 0.042, h = 0.030 + 0.026 * Math.sin(((i + 1) / 7) * Math.PI); b.tube((t) => [x - Math.abs(t - 0.5) * 0.045, (t - 0.5) * 2 * h, 0], () => 0.0055, BONE, 8, 6, 0.3); }
  return b.done();
};
/** Lengua: cuelga del punto donde se sostiene. */
export const tongue = () => new Builder().grid(12, 12, (u, v) => {
  const a = v * Math.PI * 2, w = Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) ** 0.5;
  return [Math.cos(a) * 0.036 * w, -u * 0.115, Math.sin(a) * 0.010 * w + u * u * 0.035 - Math.abs(Math.cos(a)) * -0.004];
}, [0.50, 0.075, 0.095]).done();

/** Placa dorada en forma de pescado con el nombre grabado. */
export function tagPicture(name: string) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 384;
  const g = c.getContext('2d')!;
  const shape = () => {
    g.beginPath(); g.moveTo(726, 196);
    g.bezierCurveTo(660, 74, 500, 28, 366, 44); g.bezierCurveTo(270, 56, 200, 104, 156, 152);
    g.bezierCurveTo(120, 118, 74, 84, 34, 76); g.bezierCurveTo(54, 130, 70, 160, 72, 196);
    g.bezierCurveTo(70, 232, 54, 262, 34, 316); g.bezierCurveTo(74, 308, 120, 274, 156, 240);
    g.bezierCurveTo(200, 288, 270, 336, 366, 348); g.bezierCurveTo(500, 364, 660, 318, 726, 196); g.closePath();
  };
  const gold = g.createLinearGradient(0, 40, 0, 350); gold.addColorStop(0, '#ffe08a'); gold.addColorStop(0.5, '#f2b63c'); gold.addColorStop(1, '#c98a1e');
  shape(); g.fillStyle = gold; g.fill();
  g.save(); shape(); g.clip(); g.lineWidth = 26; g.strokeStyle = '#a86c12'; shape(); g.stroke(); g.lineWidth = 12; g.strokeStyle = '#ffedb0'; shape(); g.stroke(); g.restore();
  g.fillStyle = '#3a1d08'; g.beginPath(); g.arc(650, 168, 15, 0, 7); g.fill();
  g.font = "176px Anton, Impact, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = Math.min(1, 410 / g.measureText(name).width);
  g.translate(404, 206); g.scale(fit, fit);
  g.fillStyle = '#ffeeb8'; g.fillText(name, 3, 5); g.fillStyle = '#3a1d08'; g.fillText(name, 0, 0);
  return c;
}
