import { describe, expect, it } from 'vitest';
import { scenes, type Act, type Pose, type Stage } from './acts';
import { FLOOR, len, solveLeg, sub, toWorld, WRIST, type Body, type V3 } from './rig';

const body: Body = { crouch: 0, bend: [0, 0, 0], reach: [0, 0, 0], head: [0, 0, 0], yaw: -0.4, move: [0, 0, -0.12] };
const stage: Stage = { left: -2, right: 2, top: 1.3, pointer: null, body, paws: [[-0.3, -0.84, 0.2], [0, -0.84, 0.33]] };
/** Corre el acto a 60 cuadros por segundo y devuelve todas las posturas. */
function play(act: Act, at: Stage = stage) {
  const scene = scenes[act](), poses: Pose[] = [];
  for (let i = 0; i < 60 * 45; i++) { const p = scene(1 / 60, at); if (!p) return poses; poses.push(structuredClone(p)); }
  throw new Error(`${act} no termina`);
}
const numbers = (v: unknown): number[] => (typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(numbers) : []);

describe('actos de Negra', () => {
  it.each(Object.keys(scenes) as Act[])('%s termina, sin valores rotos, y vuelve a la postura normal', (act) => {
    const poses = play(act), last = poses.at(-1)!;
    expect(poses.every((p) => numbers(p).every(Number.isFinite))).toBe(true);
    expect(last.crouch).toBeLessThan(act === 'jugar' ? 0.45 : 0.05);
    expect(last.jaw).toBeLessThan(0.05);
  });
  it('se come el pescado a mordiscos, con la boca abierta y masticando un bocado', () => {
    const poses = play('comer'), eaten = poses.flatMap((p) => (p.fish ? [p.fish.eaten] : []));
    expect(eaten[0]).toBe(0);
    expect(eaten.at(-1)).toBe(1);
    expect(eaten.every((v, i) => i === 0 || v >= eaten[i - 1] - 1e-9)).toBe(true);
    expect(Math.max(...poses.map((p) => p.jaw))).toBeGreaterThan(0.4);
    expect(poses.some((p) => p.chunk)).toBe(true);
  });
  it('el ratón cuelga del hilo y sigue el cursor', () => {
    const poses = play('jugar', { ...stage, pointer: [-1.2, 0.1] }), far = poses[60 * 5];
    expect(far.cord).toHaveLength(12);
    expect(far.mouse!.at[0]).toBeLessThan(-0.7);
    expect(far.cord![0][1]).toBeGreaterThan(far.mouse!.at[1] + 1);
  });
  it('la vuelta es completa', () => expect(Math.abs(play('girar').at(-1)!.spin)).toBeCloseTo(Math.PI * 2));
});

describe('patas', () => {
  it('sin moverse, la pata apoyada queda como en la malla', () => {
    for (const side of [-1, 1]) { const { fore, arm } = solveLeg(side, toWorld(WRIST(side), body), body); expect(Math.abs(fore)).toBeLessThan(0.25); expect(arm[3]).toBeLessThan(0.10); }
  });
  it('agachada, dobla el codo para no hundirse', () => {
    const low = { ...body, crouch: 0.6 }, target: V3 = toWorld([0.165, FLOOR + 0.105, 0.60], low);
    expect(solveLeg(1, target, low).fore).toBeGreaterThan(0.5);
    expect(len(sub(target, toWorld([0.165, FLOOR + 0.105, 0.60], low)))).toBe(0);
  });
});
