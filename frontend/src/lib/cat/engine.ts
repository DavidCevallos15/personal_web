import mapUrl from './map.webp';
import skinUrl from './skin.webp';
import * as P from './props';
import * as G from './shaders';

export interface CatAssets { bin: ArrayBuffer; map: HTMLImageElement; skin: HTMLImageElement }
export interface CatFrame {
  head: [number, number, number]; ears: [number, number]; gaze: [number, number]; lids: [number, number];
  view: [number, number, number, number]; tail: [number, number, number, number]; sky: [number, number, number]; glow: [number, number, number];
  body: number; breath: number; pupil: number; twitch: number; shells: number;
  crouch: number; paws: [Triple, Triple]; move: Triple;
  /** Balanceo de la placa (lado, adelante). */
  tag: [number, number];
  /** Cuánto asoma la lengua, 0 a 1. */
  tongue: number;
  mouse?: Toy; fish?: Toy & { eaten: number };
}
type Triple = [number, number, number];
/** Objeto suelto: dónde está, giro (vertical, de lado), escala y aplaste. */
export interface Toy { at: Triple; turn: number; roll: number; size: number; squash: number }
interface Program { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> }

async function mesh() {
  const { default: text } = await import('./model');
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
async function picture(url: string) {
  const img = new Image(); img.src = url;
  await img.decode();
  return img;
}
let loading: Promise<CatAssets> | undefined; // se guarda para poder volver a montar sin descargar otra vez
export const loadCat = () => (loading ??= Promise.all([mesh(), picture(mapUrl), picture(skinUrl)])
  .then(([bin, map, skin]) => ({ bin, map, skin })).catch((error: unknown) => { loading = undefined; throw error; }));

const EAR = [0.274, 0.985, 0.675];
// Cada pelo suelto: raíz, punta, caída, grosor, tono (0 negro, 1 blanco), 1 si se mueve con la oreja
const HAIRS: number[] = [];
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (const s of [-1, 1]) {
  // Bigotes largos que caen en arco
  for (const [x, y, len, rise, drop] of [[0.060, 0.462, 0.42, 0.10, 0.07], [0.072, 0.455, 0.52, 0.07, 0.13], [0.058, 0.446, 0.47, 0.03, 0.12], [0.076, 0.440, 0.56, 0.01, 0.19],
    [0.060, 0.432, 0.46, -0.04, 0.17], [0.078, 0.426, 0.50, -0.05, 0.25], [0.062, 0.418, 0.38, -0.09, 0.19], [0.074, 0.412, 0.36, -0.12, 0.23], [0.056, 0.406, 0.24, -0.13, 0.15]])
    HAIRS.push(s * x, y, 0.905, s * (x + len), y + rise + (rnd() - 0.5) * 0.03, 0.88, drop, 1.05, 1, 0);
  // Cejas: suben y se curvan hacia afuera
  for (const [x, len, rise, drop] of [[0.100, 0.07, 0.34, 0.04], [0.112, 0.26, 0.34, 0.16], [0.128, 0.32, 0.27, 0.20], [0.140, 0.26, 0.17, 0.12]])
    HAIRS.push(s * x, 0.660, 0.760, s * (x + len), 0.660 + rise, 0.80, drop, 0.85, 1, 0);
  // Mechón de lince en la punta de la oreja
  for (let i = 0; i < 34; i++) { const k = rnd() ** 1.6; HAIRS.push(s * (EAR[0] + 0.004 - rnd() * 0.05 * k), EAR[1] - 0.005 - k * 0.10, EAR[2] + (rnd() - 0.5) * 0.015, s * (EAR[0] + 0.016 + rnd() * 0.018), EAR[1] + 0.050 * (1 - k) + rnd() * 0.035, EAR[2] - 0.01, -0.01, 1.25, 0, 1); }
  // Pelitos claros dentro de la oreja
  for (let i = 0; i < 26; i++) { const k = rnd(); HAIRS.push(s * (0.135 + k * 0.03), 0.715 + k * 0.05, EAR[2] + 0.055, s * (0.185 + rnd() * 0.05), 0.77 + rnd() * 0.10, EAR[2] + 0.050, 0.01, 0.9, 0.55 + rnd() * 0.25, 1); }
}

/** Matriz por columnas: escala con aplaste, giro de lado y giro vertical. */
function place({ at, turn, roll, size, squash }: Toy) {
  const c = Math.cos(turn), s = Math.sin(turn), a = Math.cos(roll), b = Math.sin(roll), w = size * (1 + squash * 0.35), h = size * (1 - squash * 0.5);
  return [a * c * w, b * w, -a * s * w, 0, -b * c * h, a * h, b * s * h, 0, s * w, 0, c * w, 0, ...at, 1];
}
const still = (at: Triple, turn = 0, roll = 0, size = 1): Toy => ({ at, turn, roll, size, squash: 0 });

export function createCat(canvas: HTMLCanvasElement, { bin, map, skin }: CatAssets, name: string) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) throw new Error("WebGL2 no disponible");
  const program = (vs: string, fs: string): Program => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "programa");
    const at: Program["at"] = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i)!; at[name] = gl.getUniformLocation(p, name); }
    return { p, at };
  };
  const cat = program(G.catVert, G.catFrag), tail = program(G.tailVert, G.tailFrag), whisker = program(G.whiskerVert, G.whiskerFrag), prop = program(G.propVert, G.propFrag);
  const buffer = (data: AllowSharedBufferSource, target: number = gl.ARRAY_BUFFER) => { gl.bindBuffer(target, gl.createBuffer()); gl.bufferData(target, data, gl.STATIC_DRAW); };
  const attr = (i: number, n: number, type: number, norm: boolean, stride = 0, off = 0, div = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, stride, off); gl.vertexAttribDivisor(i, div); };
  const vao = (fill: () => void) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fill(); gl.bindVertexArray(null); return v; };

  const [count, indices] = new Uint32Array(bin, 0, 2);
  let off = 8;
  const take = (size: number) => { const part = new Uint8Array(bin, off, size); off += size; return part; };
  const catVao = vao(() => {
    // Posiciones guardadas como enteros de 16 bits: 32000 = 1 unidad
    const raw = new Int16Array(bin.slice(off, off + count * 8)); off += count * 8;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = raw[i * 4 + k] / 32000;
    buffer(pos); attr(0, 3, gl.FLOAT, false);
    buffer(take(count * 4)); attr(1, 3, gl.BYTE, true, 4);
    buffer(take(count * 4)); attr(2, 3, gl.BYTE, true, 4);
    buffer(take(count * 4)); attr(3, 4, gl.UNSIGNED_BYTE, true);
    buffer(take(count * 4)); attr(4, 2, gl.UNSIGNED_SHORT, true);
    buffer(take(indices * 2), gl.ELEMENT_ARRAY_BUFFER);
  });
  const RINGS = 72, SIDES = 20;
  const tailVao = vao(() => {
    const at: number[] = [], idx: number[] = [];
    for (let i = 0; i <= RINGS; i++) for (let k = 0; k <= SIDES; k++) at.push(i > RINGS - 8 ? 1 - ((RINGS - i) / 8) ** 2 * 0.1 : (i / (RINGS - 8)) * 0.9, (k / SIDES) * Math.PI * 2);
    for (let i = 0; i < RINGS; i++) for (let k = 0; k < SIDES; k++) { const a = i * (SIDES + 1) + k, b = a + SIDES + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    buffer(new Float32Array(at)); attr(0, 2, gl.FLOAT, false);
    buffer(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER);
  });
  const whiskerVao = vao(() => {
    const strip: number[] = []; for (let i = 0; i <= 14; i++) strip.push(-1, i / 14, 1, i / 14);
    buffer(new Float32Array(strip)); attr(0, 2, gl.FLOAT, false);
    buffer(new Float32Array(HAIRS)); attr(1, 3, gl.FLOAT, false, 40, 0, 1); attr(2, 3, gl.FLOAT, false, 40, 12, 1); attr(3, 4, gl.FLOAT, false, 40, 24, 1);
  });
  const solid = ({ data, index }: P.PropMesh) => ({ count: index.length, vao: vao(() => {
    buffer(data); attr(0, 3, gl.FLOAT, false, 40, 0); attr(1, 3, gl.FLOAT, false, 40, 12); attr(2, 3, gl.FLOAT, false, 40, 24); attr(3, 1, gl.FLOAT, false, 40, 36);
    buffer(index, gl.ELEMENT_ARRAY_BUFFER);
  }) });
  const things = { collar: solid(P.collar()), tag: solid(P.tag()), tongue: solid(P.tongue()), mouse: solid(P.mouse()), fish: solid(P.fish()) };
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  [map, skin, P.tagPicture(name)].forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + [0, 1, 3][i]); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  });
  const grain = new Uint8Array(32 ** 3); for (let i = 0; i < grain.length; i++) grain[i] = rnd() * 256;
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 32, 0, gl.RED, gl.UNSIGNED_BYTE, grain);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.useProgram(prop.p); gl.uniform1i(prop.at.uNoise, 2); gl.uniform1i(prop.at.uTag, 3);
  gl.useProgram(tail.p); gl.uniform1i(tail.at.uNoise, 2);
  gl.useProgram(cat.p); gl.uniform1i(cat.at.uNoise, 2); gl.uniform1i(cat.at.uMap, 0); gl.uniform1i(cat.at.uSkin, 1);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  interface Look { kind?: number; gloss?: number; attach?: number; hold?: readonly number[]; shells?: number; pile?: number; eaten?: number }
  const show = (thing: { count: number; vao: WebGLVertexArrayObject }, toy: Toy, { kind = 0, gloss = 0.2, attach = 0, hold = [0, 0, 0, 0], shells = 1, pile = 0, eaten = 0 }: Look = {}) => {
    gl.useProgram(prop.p); gl.uniformMatrix4fv(prop.at.uModel, false, place(toy)); gl.uniform4fv(prop.at.uHold, hold); gl.uniform1f(prop.at.uAttach, attach);
    gl.uniform1i(prop.at.uKind, kind); gl.uniform1f(prop.at.uGloss, gloss); gl.uniform1f(prop.at.uShells, shells - 1); gl.uniform1f(prop.at.uPile, pile); gl.uniform1f(prop.at.uEaten, eaten);
    gl.bindVertexArray(thing.vao); gl.drawElementsInstanced(gl.TRIANGLES, thing.count, gl.UNSIGNED_SHORT, 0, shells);
  };

  return {
    gl,
    resize(w: number, h: number) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
    draw(s: CatFrame) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const { shells } = s;
      for (const { p, at } of [cat, tail, whisker, prop]) {
        gl.useProgram(p);
        gl.uniform3fv(at.uHead, s.head); gl.uniform2fv(at.uEars, s.ears); gl.uniform1f(at.uBreath, s.breath); gl.uniform1f(at.uBody, s.body); gl.uniform4fv(at.uView, s.view);
        gl.uniform1f(at.uCrouch, s.crouch); gl.uniform3fv(at.uPawL, s.paws[0]); gl.uniform3fv(at.uPawR, s.paws[1]); gl.uniform3fv(at.uMove, s.move);
        if (at.uShells) gl.uniform1f(at.uShells, shells - 1);
        if (at.uSky) { gl.uniform3fv(at.uSky, s.sky); gl.uniform3fv(at.uGlow, s.glow); }
      }
      show(things.collar, still([0, 0, 0]), { attach: 1, gloss: 0.12 });
      if (s.mouse) show(things.mouse, s.mouse, { kind: 2, shells: 9, pile: 0.022, gloss: 0.1 });
      if (s.fish) show(things.fish, s.fish, { kind: 3, gloss: 0.55, eaten: s.fish.eaten });
      const tailShells = Math.round(shells * 1.5);
      gl.useProgram(tail.p); gl.uniform1f(tail.at.uShells, tailShells - 1); gl.uniform4fv(tail.at.uTail, s.tail);
      gl.bindVertexArray(tailVao); gl.drawElementsInstanced(gl.TRIANGLES, RINGS * SIDES * 6, gl.UNSIGNED_SHORT, 0, tailShells);
      gl.useProgram(cat.p); gl.uniform2fv(cat.at.uGaze, s.gaze); gl.uniform2fv(cat.at.uLids, s.lids); gl.uniform1f(cat.at.uPupil, s.pupil);
      gl.bindVertexArray(catVao); gl.drawElementsInstanced(gl.TRIANGLES, indices, gl.UNSIGNED_SHORT, 0, shells);
      if (s.tongue > 0.02) show(things.tongue, still([0, -0.055, 0.525], 0, 0, s.tongue), { attach: 2, hold: [0, 0.46, 0.40, 1], gloss: 0.5 });
      show(things.tag, still([-Math.sin(s.tag[0]) * -0.15, -Math.cos(s.tag[0]) * 0.15, s.tag[1] * 0.12], 0, s.tag[0]), { kind: 1, attach: 2, hold: P.TAG_HOLD, gloss: 0.5 });
      gl.useProgram(whisker.p); gl.uniform1f(whisker.at.uPixel, Math.max((s.view[3] * 2 / canvas.height) * 0.75, 0.0024)); gl.uniform1f(whisker.at.uTwitch, s.twitch);
      gl.depthMask(false); gl.bindVertexArray(whiskerVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 30, HAIRS.length / 10); gl.depthMask(true);
    },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
