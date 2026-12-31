import { describe, expect, it } from 'vitest';
import { FLOOR, scenes, type Act, type Pose, type Stage } from './acts';

const stage: Stage = { left: -1, right: 1, pointer: null };
/** Corre el acto a 60 cuadros por segundo y devuelve todas las posturas. */
function play(act: Act, at: Stage = stage) {
  const scene = scenes[act](), poses: Pose[] = [];
  for (let i = 0; i < 60 * 40; i++) { const p = scene(1 / 60, at); if (!p) return poses; poses.push(p); }
  throw new Error(`${act} no termina`);
}
const numbers = (v: unknown): number[] => (typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(numbers) : []);

describe('actos de Negra', () => {
  it.each(Object.keys(scenes) as Act[])('%s termina, sin valores rotos, y vuelve a la postura normal', (act) => {
    const poses = play(act), last = poses.at(-1)!;
    expect(poses.every((p) => numbers(p).every(Number.isFinite))).toBe(true);
    expect(last.crouch).toBeLessThan(0.13);
    expect(last.lids).toBeLessThan(0.05);
  });
  it('se come el pescado a mordiscos, nunca al revés', () => {
    const eaten = play('comer').map((p) => p.fish!.eaten);
    expect(eaten[0]).toBe(0);
    expect(eaten.at(-1)).toBe(1);
    expect(eaten.every((v, i) => i === 0 || v >= eaten[i - 1] - 1e-9)).toBe(true);
  });
  it('el ratón persigue el cursor y nunca se hunde', () => {
    const poses = play('jugar', { ...stage, pointer: -0.95 });
    expect(Math.min(...poses.map((p) => p.mouse!.at[0]))).toBeLessThan(-0.8);
    expect(Math.min(...poses.map((p) => p.mouse!.at[1]))).toBeGreaterThanOrEqual(FLOOR);
  });
  it('la vuelta es completa', () => expect(Math.abs(play('girar').at(-1)!.spin)).toBeCloseTo(Math.PI * 2));
});
