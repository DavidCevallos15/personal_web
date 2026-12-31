import { restPose, scenes, type Act, type Pose, type Scene, type Stage } from './acts';
import { Chain } from './chain';
import { createCat, loadCat, type Sign } from './engine';
import type { Letter } from './letters';
import { add, BACK, clamp, FLOOR, FRONT, joints, len, lerp, mouthAt, onHead, onTorso, SEAT_Z, solveLeg, span, spinY, sub, toWorld, WRIST, type Body, type V3 } from './rig';

export type { Act } from './acts';
export type { Letter } from './letters';

/** Punto donde se apoya (relativo al contenedor) y alto disponible para la gata, en píxeles. */
export interface Seat { x: number; y: number; height: number }
export interface CatOptions {
  seat: () => Seat; letters: () => Letter[];
  /** Lienzo quieto, detrás: el nombre en 3D sin la gata. */
  backdrop: HTMLCanvasElement;
  onLost?: () => void; onRate?: (text: string) => void; onAct?: (act: Act | null) => void;
}
export interface CatHandle {
  fond: (v: boolean) => void;
  /** Empieza un acto; pedir el que ya está en marcha lo termina. */
  act: (name: Act) => void;
  dispose: () => void;
}

class Spring {
  value = 0; velocity = 0;
  to(target: number, speed: number, dt: number) {
    const gap = this.value - target, step = (this.velocity + speed * gap) * dt, fade = Math.exp(-speed * dt);
    this.velocity = (this.velocity - speed * step) * fade;
    this.value = target + (gap + step) * fade;
    return this.value;
  }
}
class Spring3 {
  axes = [new Spring(), new Spring(), new Spring()];
  get value() { return this.axes.map((a) => a.value) as V3; }
  set(v: V3) { this.axes.forEach((a, i) => { a.value = v[i]; a.velocity = 0; }); }
  to(v: V3, speed: number, dt: number) { this.axes.forEach((a, i) => a.to(v[i], speed, dt)); return this.value; }
}
const blink = (t: number, slow: boolean) => { const a = slow ? 0.45 : 0.07, b = slow ? 0.9 : 0.10, c = slow ? 1.6 : 0.24; return t < 0 || t > c ? 0 : t < a ? (t / a) ** 2 : t < b ? 1 : (1 - (t - b) / (c - b)) ** 1.5; };
const TIERS: [number, number][] = [[1, 22], [1, 16], [0.88, 16], [0.78, 14], [0.68, 12]]; // escala, capas de pelo
const NAME = 'NEGRA', CAMERA = 8, TILT = 0.12, BODY = -0.40, EYES = 0.58; // CAMERA y TILT: los mismos de project() en shaders.ts
const SIDES = [-1, 1] as const, WIDE = 1.65, SKY: V3 = [0.50, 0.58, 1.15], GLOW: V3 = [0.85, 0.95, 1.7];
/** La cola sale por detrás, rodea la cadera y de ahí cae libre. */
const TAIL_ROOT: V3[] = [[0.02, -0.84, -0.60], [0.13, -0.850, -0.80], [0.30, -0.850, -0.81], [0.425, -0.850, -0.66], [0.475, -0.850, -0.42], [0.490, -0.848, -0.14], [0.500, -0.845, 0.13]];
/** De pie, la cola nace en la grupa y sale hacia atrás y arriba. */
const TAIL_UP: V3[] = [[0, -0.33, -0.50], [0, -0.32, -0.62], [0, -0.26, -0.72], [0, -0.16, -0.79], [0, -0.05, -0.83], [0, 0.07, -0.85], [0, 0.19, -0.85]];
const HIND = (side: number): V3 => [side * 0.215, FLOOR, -0.13];
const FIXED = TAIL_ROOT.length, LINKS = 20;

/** Pata apoyada: se queda clavada en su sitio y, si el cuerpo se aleja, da un paso. */
class Foot {
  at = new Spring3(); private from: V3 = [0, 0, 0]; private k = 1; private free = false;
  get stepping() { return this.k < 1; }
  update(want: V3 | null, home: V3, other: Foot, quick: number, dt: number) {
    if (want) { this.free = true; this.k = 1; return this.at.to(want, quick, dt); }
    const now = this.at.value;
    if (this.k >= 1 && (this.free || (len(sub(now, home)) > 0.075 && !other.stepping))) { this.from = now; this.k = 0; this.free = false; }
    if (this.k < 1) {
      this.k = Math.min(1, this.k + dt / 0.21);
      const p = lerp(this.from, home, span(this.k, 0, 1)); p[1] += Math.sin(this.k * Math.PI) * 0.085;
      this.at.set(p);
    }
    return this.at.value;
  }
}

/** Negra sentada en `seat()`, sobre las letras: sigue el cursor o el dedo y ajusta su calidad al equipo. */
export async function mountCat(hero: HTMLElement, canvas: HTMLCanvasElement, { seat, letters, backdrop, onRate, onLost, onAct }: CatOptions): Promise<CatHandle> {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(pointer: fine)').matches;
  const abort = new AbortController();
  const on = <E extends Event>(t: EventTarget, e: string, f: (event: E) => void) => t.addEventListener(e, f as EventListener, { passive: true, signal: abort.signal });
  const assets = await loadCat();
  await document.fonts?.load("100px 'Anton'", NAME).catch(() => undefined); // la placa se graba con esta fuente
  const cat = createCat(canvas, assets, NAME);
  const S = { eyeX: new Spring(), eyeY: new Spring(), yaw: new Spring(), pitch: new Spring(), roll: new Spring(), earL: new Spring(), earR: new Spring(), pupil: new Spring(), wag: new Spring(), twitch: new Spring(),
    crouch: new Spring(), stand: new Spring(), turn: new Spring(), rise: new Spring(), lids: new Spring(), tongue: new Spring(), jaw: new Spring(), tagX: new Spring(), tagZ: new Spring(), curlL: new Spring(), curlR: new Spring(), bend: new Spring3(), reach: new Spring3() };
  S.pupil.value = 0.3;
  const feet = [new Foot(), new Foot()], hinds = [new Foot(), new Foot()], hind = [0, 0, 0, 0, 0, 0], look = { x: 0, y: 0, at: [0, 0] as [number, number], active: false }, dart = { x: 0, y: 0, next: 0 }, glance = { x: -0.12, y: 0, next: 1.4 };
  const body: Body = { crouch: 0, bend: [0, 0, 0], reach: [0, 0, 0], head: [0, 0, 0], yaw: BODY, move: [0, 0, SEAT_Z] };
  const stage: Stage = { left: -1, right: 1, top: 1.2, pointer: null, body, paws: [[0, 0, 0], [0, 0, 0]] };
  const blobs = new Float32Array(14 * 4), view: [number, number, number, number] = [0, 0, 1, 1], full: typeof view = [0, 0, 1, 1], center: [number, number] = [0, 0], box = { x: 0, w: 1, h: 1 };
  let sign: Sign | undefined, tail: Chain | null = null;
  let tier = fine ? 0 : 1, unit = 1, eye = { x: 0, y: 0 }, clock = 0, last = 0, raf = 0, visible = true, frames = 0, spent = 0, settle = 60, bad = 0, good = 0, climbs = 0;
  let scene: Scene | null = null, playing: Act | null = null, pose: Pose = restPose(), idle = 0, moved = -9;
  let blinkAt = 2.2, slow = false, flick = { at: 5, side: 0 }, tilt = { at: 7, value: 0 }, startled = 0, fond = false, phase = 0, drawn = '', busy = 0;

  const near = CAMERA / (CAMERA - FRONT);
  /** Píxeles del hero ↔ unidades de la escena, en el plano de la cara de las letras. */
  const across = (px: number) => (px - hero.clientWidth / 2) / (near * unit) + center[0];
  const above = (py: number) => (hero.clientHeight / 2 - py) / (near * unit) + center[1] + FRONT * TILT;

  function resize() {
    const { x, y, height } = seat(), w = hero.clientWidth, h = hero.clientHeight;
    if (!w || height < 2) return;
    unit = height / 2.22;
    center[0] = (w / 2 - x) / (near * unit); center[1] = FLOOR - FRONT * TILT - (h / 2 - y) / (near * unit);
    full.splice(0, 4, center[0], center[1], w / 2 / unit, h / 2 / unit);
    // El lienzo vivo cubre solo donde ella se mueve
    box.x = Math.max(0, Math.floor(x - WIDE * unit)); box.w = Math.min(w, Math.ceil(x + WIDE * unit)) - box.x; box.h = Math.min(h, Math.ceil(y + unit * 1.35));
    view.splice(0, 4, center[0] + (box.x + box.w / 2 - w / 2) / unit, center[1] - (box.h / 2 - h / 2) / unit, box.w / 2 / unit, box.h / 2 / unit);
    Object.assign(stage, { left: across(box.x), right: across(box.x + box.w), top: above(0) });
    eye = { x, y: y - (EYES - FLOOR) * unit };
    const flat = letters().map((l) => ({ ch: l.ch, x: across(l.x), base: above(l.base), size: l.size / (near * unit) }));
    // En el celular el apellido va debajo: menos fondo y a la sombra del nombre. En el suelo, una sombra por palabra
    const base = Math.min(...flat.map((l) => l.base)), high = Math.max(...flat.map((l) => l.base)), placed = flat.map((l) => { const under = l.base < high - 0.05; return { ...l, under, near: l.x + l.size * 0.45 > -0.95 && l.x < 1.45, back: under ? FRONT - l.size * 0.42 : BACK }; }), low = placed.filter((l) => l.base < base + 0.05), rows: [number, number, number][] = [];
    for (const l of low) { const row = rows.at(-1), end = l.x + l.size * 0.45; if (row && l.x - row[1] < l.size * 0.25) row[1] = end; else rows.push([l.x + l.size * 0.05, end, base]); }
    sign = { letters: placed, rows, depth: [FRONT, BACK] };
    const sharp = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (w * h))), key = [w, h, x, y, sharp].join();
    if (key !== drawn) {
      drawn = key;
      // Al doble y reducido: bordes limpios sin pagar suavizado en cada cuadro
      const fine2 = Math.min(2, Math.sqrt(1.4e7 / (w * h * sharp * sharp)), 4096 / (Math.max(w, h) * sharp));
      cat.resize(Math.round(w * sharp * fine2), Math.round(h * sharp * fine2)); cat.scenery(sign, full, SKY, GLOW);
      backdrop.width = Math.round(w * sharp); backdrop.height = Math.round(h * sharp);
      const g = backdrop.getContext('2d'); if (g) { g.imageSmoothingQuality = 'high'; g.drawImage(canvas, 0, 0, backdrop.width, backdrop.height); }
      Object.assign(backdrop.style, { left: '0', top: '0', width: `${w}px`, height: `${h}px` });
    }
    const dpr = Math.min(Math.max(sharp, 1.4), Math.sqrt(1.7e6 / (box.w * box.h))) * TIERS[tier][0];
    Object.assign(canvas.style, { left: `${box.x}px`, top: '0', width: `${box.w}px`, height: `${box.h}px` });
    cat.resize(Math.round(box.w * dpr), Math.round(box.h * dpr));
  }
  function act(name: Act | null) {
    const same = name === playing;
    scene = name && !same ? scenes[name]() : null;
    playing = scene ? name : null;
    idle = 0;
    onAct?.(playing);
  }
  const tailRoot = () => { const k = clamp(S.stand.value, 0, 1); return TAIL_ROOT.map((p, i) => { const q = lerp(p, TAIL_UP[i], k); q[1] += Math.sin(k * Math.PI) * 0.05; return toWorld(q, body); }); };
  function growTail() {
    const root = tailRoot(), end = root[FIXED - 1], out = sub(end, root[FIXED - 2]), l = len(out);
    tail = new Chain([...root, ...Array.from({ length: LINKS - FIXED }, (_, i) => add(end, [out[0] / l, 0, out[2] / l], (i + 1) * 0.092))], 0.092, FIXED);
    for (let i = 0; i < 90; i++) tail.step(1 / 60, { gravity: 9, drag: 3, stiff: 0.25, skin: 0.085 });
  }
  function live(dt: number) {
    const t = clock, was = S.yaw.velocity;
    stage.pointer = look.active && t - moved < 1.6 ? look.at : null;
    const next = scene?.(dt, stage);
    if (scene && !next) act(null);
    pose = next ?? restPose();
    const tx = pose.look ? pose.look[0] : look.active ? look.x : glance.x, ty = pose.look ? pose.look[1] : look.active ? look.y : glance.y, quick = look.active || pose.look, scared = startled > 0;
    // Primero los ojos, luego la cabeza, y los hombros la acompañan
    S.eyeX.to(tx, 18, dt); S.eyeY.to(ty, 18, dt); S.yaw.to(tx, quick ? 7.5 : 5, dt); S.pitch.to(ty, quick ? 7.5 : 5, dt); S.roll.to(tilt.value * (pose.look ? 0 : 1) + pose.tilt, 6, dt);
    const back = scared ? 0.9 : pose.ears;
    S.earL.to(back + (flick.side < 0 && t < flick.at + 0.12 ? 0.8 : 0), 24, dt); S.earR.to(back + (flick.side > 0 && t < flick.at + 0.12 ? 0.8 : 0), 24, dt);
    S.pupil.to(scared ? 1 : pose.pupil ?? (fond ? 0.85 : 0.32 + Math.sin(t * 0.5) * 0.07), scared ? 14 : 4, dt);
    S.wag.to(scared ? 2.6 : calm ? 0 : pose.wag, 3, dt); S.twitch.to(scared ? 1 : 0, 9, dt);
    S.crouch.to(pose.crouch + (scared ? 0.10 : 0), 8, dt); S.stand.to(pose.stand, 11, dt); S.turn.to(pose.turn, 8, dt); S.rise.to(pose.rise, 22, dt);
    S.lids.to(pose.lids, 13, dt); S.tongue.to(pose.tongue, 28, dt); S.jaw.to(pose.jaw, 30, dt); S.curlL.to(pose.curl[0], 16, dt); S.curlR.to(pose.curl[1], 16, dt);
    phase += dt * (1.1 + S.wag.value * 1.1); startled = Math.max(0, startled - dt);

    const yaw = S.yaw.value, facing = yaw * 0.82 - BODY - S.turn.value, sway = calm ? 0 : Math.sin(t * 0.43) * 0.016;
    const bend = S.bend.to([pose.bend[0] + clamp(facing - 0.4, -1.2, 1.2) * 0.17, pose.bend[1] + sway, pose.bend[2] - (scared ? 0.10 : 0)], 9, dt);
    Object.assign(body, { crouch: Math.max(0, S.crouch.value), bend, yaw: BODY + S.turn.value + pose.spin, move: [sway * -0.5, S.rise.value, SEAT_Z] });
    body.head = [clamp(facing, -1.95, 1.95), S.pitch.value * 0.80 + pose.nod, S.roll.value + yaw * -0.06];
    // El cuello estira lo que falte para que la boca llegue
    let want: V3 = [0, 0, 0];
    if (pose.mouth) {
      const gap = spinY(sub(pose.mouth.at, mouthAt({ ...body, reach: [0, 0, 0] })), -body.yaw), l = len(gap), k = (Math.min(l, 0.62) / (l || 1)) * pose.mouth.pull;
      want = [gap[0] * k, gap[1] * k, gap[2] * k];
    }
    body.reach = S.reach.to(want, 13, dt);

    stage.paws = SIDES.map((side, i) => {
      const rest = WRIST(side), home = add(spinY([rest[0] * (1 + body.crouch * 0.15), rest[1], rest[2] + body.crouch * 0.36], BODY + S.turn.value * 0.4 + pose.spin), [0, 0, SEAT_Z]);
      if (!feet[i].at.value[1]) feet[i].at.set(home);
      return feet[i].update(pose.feet[i], home, feet[1 - i], pose.quick, dt);
    }) as [V3, V3];

    // De pie, las traseras también caminan: su distancia al sitio que les toca se pasa al shader
    SIDES.forEach((side, i) => {
      const home = add(spinY(HIND(side), body.yaw), [0, 0, SEAT_Z]), lead = add(spinY(HIND(side), body.yaw + S.bend.axes[0].value * 0.8), [0, 0, SEAT_Z]);
      if (S.stand.value < 0.25) hinds[i].at.set(home);
      else hinds[i].update(null, lead, hinds[1 - i], 20, dt);
      const off = spinY(sub(hinds[i].at.value, home), -body.yaw); hind.splice(i * 3, 3, ...off);
    });

    if (!tail) growTail();
    tail!.at.splice(0, FIXED, ...tailRoot());
    const wag = S.wag.value, relaxed = pose.wag < 0.5, high = clamp(S.stand.value, 0, 1);
    tail!.step(Math.min(dt, 1 / 30), { gravity: 8, drag: 2.6, stiff: 0.22, skin: 0.085, force: (_, u) => {
      const k = (u * (LINKS - 1) - FIXED) / (LINKS - 1 - FIXED), tip = Math.max(0, k - 0.35) / 0.65;
      return [Math.sin(phase * 1.35 - k * 3.2) * wag * 3.4 * tip + tip * 1.2, (relaxed ? 0 : tip * tip * 8.5) + high * (12 - 7 * tip), Math.max(0, 0.5 - k) * 5 + tip * tip * 2.5];
    } });

    // La placa va con retraso respecto al cuerpo
    S.tagX.velocity += (was - S.yaw.velocity) * 0.30 + S.rise.velocity * dt * 8; S.tagZ.velocity += (S.crouch.velocity * 0.9 + S.reach.axes[2].velocity * 1.5) * dt * 4;
    S.tagX.velocity -= (S.tagX.value * 120 + S.tagX.velocity * 3) * dt; S.tagX.value = clamp(S.tagX.value + S.tagX.velocity * dt, -0.5, 0.5);
    S.tagZ.velocity -= (S.tagZ.value * 95 + S.tagZ.velocity * 3.4) * dt; S.tagZ.value = clamp(S.tagZ.value + S.tagZ.velocity * dt, 0, 0.6);
  }
  function shadows() {
    let i = 0; const blob = (p: V3, r: number) => { if (i < 14) blobs.set([...p, r], i++ * 4); };
    blobs.fill(0);
    blob(onTorso([0, -0.58, -0.18], body), 0.44); blob(onTorso([0, -0.05, 0.22], body), 0.40); blob(onHead([0, 0.56, 0.58], body), 0.30);
    stage.paws.forEach((p, k) => { blob(add(p, [0, -0.03, 0.02]), 0.10); blob(lerp(p, onTorso([SIDES[k] * 0.19, -0.30, 0.36], body), 0.5), 0.10); });
    for (const x of [-0.30, 0.30]) blob(toWorld([x, -0.85, 0.02], body), 0.13);
    for (const k of [7, 10, 13, 16, 19]) blob(tail!.at[k], 0.115);
    const prop = pose.fish ?? pose.mouse; if (prop) blob(add(prop.at, [0, pose.mouse ? 0.1 : 0, 0]), 0.10);
  }
  function draw() {
    const t = clock, yaw = S.yaw.value, shut = Math.max(blink(t - blinkAt, slow), clamp(S.lids.value, 0, 1.2), fond ? 0.34 : 0.15);
    const legs = SIDES.map((side, i) => solveLeg(side, stage.paws[i], body)), planted = (i: number) => clamp(1 - (stage.paws[i][1] - (WRIST(1)[1] + 0.02)) / 0.10, 0, 1);
    shadows();
    cat.draw({
      head: body.head, body: body.yaw, breath: calm ? 0 : Math.sin(t * (playing === 'dormir' ? 1.25 : 1.75)) * pose.breath,
      ears: [clamp(S.earL.value, 0, 1.1), clamp(S.earR.value, 0, 1.1)],
      gaze: [clamp((S.eyeX.value - yaw) * 1.6 + clamp(yaw, -1, 1) * 0.45 + dart.x, -1, 1), clamp((S.eyeY.value - S.pitch.value) * -1.8 - S.pitch.value * 0.5 + dart.y, -1, 1)],
      lids: [shut, shut], pupil: clamp(S.pupil.value, 0, 1), twitch: S.twitch.value,
      crouch: body.crouch, bend: body.bend, reach: body.reach, move: body.move, jaw: clamp(S.jaw.value, 0, 1), tongue: clamp(S.tongue.value, 0, 1),
      stand: clamp(S.stand.value, 0, 1), hind, joints: joints(body), arm: legs.flatMap((l) => l.arm), fore: [legs[0].fore, legs[1].fore],
      // Apoyada, la planta va plana; en el aire, la muñeca se relaja
      wrist: legs.map((l, i) => clamp(-l.pitch, -1.5, 1.5) * planted(i) + (planted(i) - 1) * -0.25 + (i ? S.curlR : S.curlL).value) as [number, number],
      tail: tail!.at, cord: pose.cord, blobs, tag: [S.tagX.value, S.tagZ.value], mouse: pose.mouse, fish: pose.fish, chunk: pose.chunk,
      view, eye: center, sky: SKY, glow: GLOW, shells: TIERS[tier][1],
    }, sign);
  }
  function tick(ms: number) {
    raf = requestAnimationFrame(tick);
    const now = ms / 1000, raw = last ? now - last : 0.016, dt = Math.min(raw, 0.05);
    last = now; clock += dt;
    // Los primeros cuadros compilan shaders: no dicen nada del equipo
    // Más de 0,25 s es el navegador frenando una ventana tapada, no el equipo: tampoco cuenta
    if (raw > 0.25) frames = spent = 0; else if (settle > 0) settle -= 1; else { spent += raw; frames += 1; }
    if (frames === 30) {
      const mean = spent / frames; frames = spent = 0;
      onRate?.(`${Math.round(1 / mean)} fps, ${canvas.width} × ${canvas.height}, ${TIERS[tier][1]} capas, GPU ${cat.gpu().toFixed(1)} ms, JS ${busy.toFixed(1)} ms, ${cat.name()}`);
      // Un tirón aislado no cuenta: baja tras tres mediciones malas y vuelve a subir si hay margen
      bad = mean > 1 / 45 ? bad + 1 : 0; good = mean < 1 / 57 ? good + 1 : 0;
      if (bad >= 3 && tier < TIERS.length - 1) { tier += 1; bad = good = 0; settle = 12; resize(); }
      else if (good >= 8 && tier > (fine ? 0 : 1) && climbs < 3) { tier -= 1; climbs += 1; bad = good = 0; settle = 12; resize(); }
    }
    if (clock > blinkAt + 1.7) { slow = Math.random() < 0.35; blinkAt = clock + 1.2 + Math.random() * 3.5; }
    if (clock > flick.at + 0.5) flick = { at: clock + 1.5 + Math.random() * 5, side: Math.random() < 0.5 ? -1 : 1 };
    // Sin cursor ni dedo, curiosea: gira la cabeza a un punto nuevo cada par de segundos
    if (!calm && clock > glance.next) Object.assign(glance, { x: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.5), y: -0.18 + Math.random() * 0.42, next: clock + 1.6 + Math.random() * 2.2 });
    if (!calm && clock > tilt.at) tilt = { at: clock + (tilt.value ? 5 + Math.random() * 7 : 1.8), value: tilt.value ? 0 : (Math.random() < 0.5 ? -1 : 1) * 0.20 };
    if (clock > dart.next) Object.assign(dart, { x: (Math.random() - 0.5) * 0.22, y: (Math.random() - 0.5) * 0.14, next: clock + 0.8 + Math.random() * 2 });
    // Si nadie la molesta, se entretiene sola
    idle = playing || (look.active && clock - moved < 2) ? 0 : idle + dt;
    if (!calm && idle > 11) act((['lamer', 'lamer', 'girar', 'dormir'] as const)[Math.floor(Math.random() * 4)]);
    const start = performance.now();
    live(dt); if (onRate) cat.time(draw); else draw();
    busy += (performance.now() - start - busy) * 0.1;
  }
  const run = () => { if (visible && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };
  const aim = (cx: number, cy: number) => {
    const r = hero.getBoundingClientRect(), wide = Math.max(320, r.width * 0.38), px = cx - r.left, py = cy - r.top;
    Object.assign(look, { x: clamp(Math.atan2(px - eye.x, wide), -0.85, 0.85), y: clamp(Math.atan2(py - eye.y, wide), -0.42, 0.55), active: true, at: [across(px), above(py)] });
    moved = clock;
  };
  let release = 0;
  if (fine) { on<PointerEvent>(document, 'pointermove', (e) => aim(e.clientX, e.clientY)); on(document.documentElement, 'pointerleave', () => { look.active = false; }); }
  else for (const e of ['pointerdown', 'pointermove']) on<PointerEvent>(hero, e, (p) => { aim(p.clientX, p.clientY); clearTimeout(release); release = window.setTimeout(() => { look.active = false; }, 2200); });
  on<MouseEvent>(canvas, 'click', (e) => {
    const r = hero.getBoundingClientRect(), dx = (e.clientX - r.left - eye.x) / unit, dy = (e.clientY - r.top - eye.y) / unit;
    if (Math.abs(dx) > 0.62 || dy < -0.5 || dy > 1.6) return;
    // Dormida, un toque la despierta; con el ratón delante no se asusta
    if (playing === 'dormir') act(null);
    if (playing !== 'jugar') startled = 1.1;
  });
  on(document, 'visibilitychange', () => (document.hidden ? pause() : run()));
  canvas.addEventListener('webglcontextlost', () => { dispose(); onLost?.(); }, { signal: abort.signal });
  const sizes = new ResizeObserver(() => { resize(); if (!raf && visible && tail) draw(); }); sizes.observe(hero);
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); else pause(); }); seen.observe(hero);
  resize(); live(1 / 60); draw(); run();
  function dispose() { abort.abort(); pause(); sizes.disconnect(); seen.disconnect(); cat.dispose(); }
  return { fond: (v) => { fond = v; }, act, dispose };
}
