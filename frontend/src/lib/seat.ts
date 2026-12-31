import type { Seat } from '@/lib/cat/cat';

/**
 * El gato se apoya en el borde superior de unas letras: se mide el texto real, no un número fijo.
 * @param word elemento cuyo primer hijo es el texto · @param from, to letras donde se sienta
 */
export function seatOn(host: HTMLElement | null, word: HTMLElement | null, [from, to]: [number, number], clear: number, max: number): Seat {
  const text = word?.firstChild;
  if (!host || !word || !text) return { x: 0, y: 0, height: 1 };
  const range = document.createRange();
  range.setStart(text, from);
  range.setEnd(text, to);
  const box = range.getBoundingClientRect?.();
  if (!box) return { x: 0, y: 0, height: 1 };
  const top = host.getBoundingClientRect();
  const size = parseFloat(getComputedStyle(word).fontSize);
  // Anton: el borde superior de las mayúsculas queda 0,415 em sobre el centro de la caja
  const caps = box.top - top.top + box.height / 2 - size * 0.415;
  return { x: box.left - top.left + box.width / 2, y: caps + size * 0.03, height: Math.max(1, Math.min(caps - clear, max)) };
}
