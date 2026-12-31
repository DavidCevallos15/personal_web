import { restPose, scenes, type Act, type Scene, type Stage } from './acts';
import { createCat, loadCat } from './engine';

export type { Act } from './acts';

/** Punto donde se apoya (relativo al contenedor) y alto disponible para el gato, en píxeles. */
export interface Seat { x: number; y: number; height: number }
export interface CatOptions { seat: () => Seat; onLost?: () => void; onRate?: (text: string) => void; onAct?: (act: Act | null) => void }
export interface CatHandle {
  fond: (v: boolean) => void;
  /** Empieza un acto; pedir el que ya está en marcha lo termina. */
  act: (name: Act) => void;
  dispose: () => void;
}


const clamp = (v: number, a: number, b = -a) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));
class Spring {
  value = 0; velocity = 0;
  to(target: number, speed: number, dt: number) {
    const gap = this.value - target, step = (this.velocity + speed * gap) * dt, fade = Math.exp(-speed * dt);
    this.velocity = (this.velocity - speed * step) * fade;
    this.value = target + (gap + step) * fade;
    return this.value;
  }
}
const blink = (t: number, slow: boolean) => { const a = slow ? 0.45 : 0.07, b = slow ? 0.9 : 0.10, c = slow ? 1.6 : 0.24; return t < 0 || t > c ? 0 : t < a ? (t / a) ** 2 : t < b ? 1 : (1 - (t - b) / (c - b)) ** 1.5; };
const TIERS: [number, number][] = [[1, 22], [1, 16], [0.85, 16], [0.7, 14], [0.6, 12]]; // escala, capas de pelo
const NAME = 'NEGRA';
const BOX = { side: 1.12, wide: 1.9, top: 1.24, bottom: -1.86 }; // lo que cubre el lienzo, en unidades del modelo
const PAWS = -0.945, BODY = -0.40;

/** Gato sentado en `seat()`: sigue el cursor o el dedo y ajusta su calidad al equipo. */
export async function mountCat(hero: HTMLElement, canvas: HTMLCanvasElement, { seat, onRate, onLost, onAct }: CatOptions): Promise<CatHandle> {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(pointer: fine)').matches;
  const abort = new AbortController();
  const on = <E extends Event>(t: EventTarget, e: string, f: (event: E) => void) => t.addEventListener(e, f as EventListener, { passive: true, signal: abort.signal });
  const assets = await loadCat();
  await document.fonts?.load("100px 'Anton'", NAME).catch(() => undefined); // la placa se graba con esta fuente
  const cat = createCat(canvas, assets, NAME);
  const S = { eyeX: new Spring(), eyeY: new Spring(), yaw: new Spring(), pitch: new Spring(), roll: new Spring(),
    earL: new Spring(), earR: new Spring(), pupil: new Spring(), swing: new Spring(), twitch: new Spring(),
    crouch: new Spring(), wrap: new Spring(), turn: new Spring(), lids: new Spring(), tongue: new Spring(), tagX: new Spring(), tagZ: new Spring() };
  const paws = [0, 1].map(() => [new Spring(), new Spring(), new Spring()]);
  S.pupil.value = 0.3;
  const look = { x: 0, y: 0, at: 0, active: false }, dart = { x: 0, y: 0, next: 0 }, glance = { x: -0.12, y: 0, next: 1.4 };
  let tier = fine ? 0 : 1, unit = 1, eye = { x: 0, y: 0 }, clock = 0, last = 0, raf = 0, visible = true, frames = 0, spent = 0, settle = 60, bad = 0, good = 0, climbs = 0;
  const stage: Stage = { left: -0.9, right: 0.9, pointer: null };
  let scene: Scene | null = null, playing: Act | null = null, pose = restPose(), half = BOX.side, idle = 0, moved = -9;
  let blinkAt = 2.2, slow = false, flick = { at: 5, side: 0 }, tilt = { at: 7, value: 0 }, startled = 0, fond = false, phase = 0;

  function resize() {
    const { x, y, height } = seat();
    unit = height / 2.1;
    // El lienzo se abre a los lados para que el ratón tenga por dónde correr
    const room = hero.clientWidth;
    half = clamp(Math.max(x, room - x) / unit, BOX.side, BOX.wide);
    stage.left = Math.max(-half + 0.35, -x / unit + 0.25); stage.right = Math.min(half - 0.35, (room - x) / unit - 0.25);
    const w = half * 2 * unit, h = (BOX.top - BOX.bottom) * unit;
    Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: `${x - half * unit}px`, top: `${y - (BOX.top - PAWS) * unit}px` });
    eye = { x, y: y - (0.58 - PAWS) * unit };
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.9e6 / (w * h))) * TIERS[tier][0];
    cat.resize(Math.round(w * dpr), Math.round(h * dpr));
  }
  function act(name: Act | null) {
    const same = name === playing;
    scene = name && !same ? scenes[name]() : null;
    playing = scene ? name : null;
    idle = 0;
    onAct?.(playing);
  }
  function draw(dt: number) {
    const t = clock;
    if (dt) {
      stage.pointer = look.active && t - moved < 1.6 ? look.at : null;
      const nextPose = scene?.(dt, stage);
      if (scene && !nextPose) act(null);
      pose = nextPose ?? restPose();
    }
    const tx = pose.look ? pose.look[0] : look.active ? look.x : glance.x, ty = pose.look ? pose.look[1] : look.active ? look.y : glance.y;
    if (dt) {
      const quick = look.active || pose.look, before = S.yaw.velocity;
      S.eyeX.to(tx, 16, dt); S.eyeY.to(ty, 16, dt); S.yaw.to(tx, quick ? 6 : 4, dt); S.pitch.to(ty, quick ? 6 : 4, dt);
      S.roll.to(tilt.value * (pose.look ? 0 : 1) + pose.tilt, 4, dt);
      const pull = startled > 0 ? 0.9 : 0;
      S.earL.to(pull + (flick.side < 0 && t < flick.at + 0.12 ? 1 : 0), 26, dt); S.earR.to(pull + (flick.side > 0 && t < flick.at + 0.12 ? 1 : 0), 26, dt);
      S.pupil.to(startled > 0 ? 1 : pose.pupil ?? (fond ? 0.85 : 0.32 + Math.sin(t * 0.5) * 0.07), startled > 0 ? 14 : 3, dt);
      S.swing.to(startled > 0 || playing === 'jugar' ? 0.20 : calm ? 0 : 0.13, 3, dt); S.twitch.to(startled > 0 ? 1 : 0, 9, dt);
      S.crouch.to(pose.crouch, 9, dt); S.wrap.to(pose.wrap, 9, dt); S.turn.to(pose.turn, 7, dt); S.lids.to(pose.lids, 12, dt); S.tongue.to(pose.tongue, 26, dt);
      paws.forEach((paw, i) => paw.forEach((joint, k) => joint.to(pose.paws[i][k], playing === 'jugar' ? 30 : 13, dt)));
      // La placa va con retraso respecto al cuerpo
      S.tagX.velocity += (before - S.yaw.velocity) * 0.35 + Math.sin(t * 9.4) * pose.hop * 6 * dt; S.tagZ.velocity += (S.crouch.velocity * 0.9 + startled * 0.5) * dt * 4;
      S.tagX.velocity -= (S.tagX.value * 110 + S.tagX.velocity * 2.6) * dt; S.tagX.value = clamp(S.tagX.value + S.tagX.velocity * dt, 0.5);
      S.tagZ.velocity -= (S.tagZ.value * 90 + S.tagZ.velocity * 3) * dt; S.tagZ.value = clamp(S.tagZ.value + S.tagZ.velocity * dt, 0.6, 0);
      phase += dt * (startled > 0 || playing === 'jugar' ? 4.5 : 1.35); startled = Math.max(0, startled - dt);
    }
    const yaw = S.yaw.value, pitch = S.pitch.value + pose.nod, shut = Math.max(blink(t - blinkAt, slow), clamp(S.lids.value, 1.2, 0), fond ? 0.34 : 0.15), turn = BODY + S.turn.value;
    const joints = paws.map((paw) => paw.map((joint) => joint.value) as [number, number, number]) as [[number, number, number], [number, number, number]];
    cat.draw({
      head: [yaw * 0.82 - turn, pitch * 0.75, S.roll.value + yaw * -0.06], body: turn + pose.spin, breath: calm ? 0 : Math.sin(t * (playing === 'dormir' ? 1.1 : 1.7)) * pose.breath,
      ears: [clamp(S.earL.value, 1.1, 0), clamp(S.earR.value, 1.1, 0)],
      gaze: [clamp((S.eyeX.value - yaw) * 1.6 + yaw * 0.45 + dart.x, 1), clamp((S.eyeY.value - S.pitch.value) * -1.8 - S.pitch.value * 0.5 + dart.y, 1)],
      lids: [shut, shut], pupil: clamp(S.pupil.value, 1, 0), twitch: S.twitch.value,
      tail: [phase, S.swing.value, 1 + Math.sin(phase * 0.5) * 0.18, clamp(S.wrap.value, 1, 0)],
      crouch: Math.max(0, S.crouch.value), paws: joints, move: [0, pose.hop, 0], tag: [S.tagX.value, S.tagZ.value], tongue: clamp(S.tongue.value, 1, 0), mouse: pose.mouse, fish: pose.fish,
      view: [0, (BOX.top + BOX.bottom) / 2, half, (BOX.top - BOX.bottom) / 2],
      sky: [0.50, 0.58, 1.15], glow: [0.85, 0.95, 1.7], shells: TIERS[tier][1],
    });
  }
  function tick(ms: number) {
    raf = requestAnimationFrame(tick);
    const now = ms / 1000, raw = last ? now - last : 0.016, dt = Math.min(raw, 0.05);
    last = now; clock += dt;
    // Los primeros cuadros compilan shaders: no dicen nada del equipo
    if (settle > 0) settle -= 1; else { spent += raw; frames += 1; }
    if (frames === 30) {
      const mean = spent / 30; frames = spent = 0;
      onRate?.(`${Math.round(1 / mean)} fps, ${canvas.width} × ${canvas.height}, ${TIERS[tier][1]} capas`);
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
    draw(dt);
  }
  const run = () => { if (visible && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };
  const aim = (cx: number, cy: number) => {
    const r = hero.getBoundingClientRect(), span = Math.max(320, r.width * 0.38);
    Object.assign(look, { x: clamp(Math.atan2(cx - r.left - eye.x, span), 0.85), y: clamp(Math.atan2(cy - r.top - eye.y, span), 0.55, -0.42), active: true, at: (cx - r.left - eye.x) / unit });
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
  const sizes = new ResizeObserver(resize); sizes.observe(hero);
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); else pause(); }); seen.observe(hero);
  resize(); draw(0); run();
  function dispose() { abort.abort(); pause(); sizes.disconnect(); seen.disconnect(); cat.dispose(); }
  return { fond: (v) => { fond = v; }, act, dispose };
}
