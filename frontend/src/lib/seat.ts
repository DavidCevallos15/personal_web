import type { Letter, Seat } from '@/lib/cat/cat';

/** Anton: del centro de la caja de texto al borde superior de las mayúsculas, y alto de estas, en em. */
const TO_CAPS = 0.4355, CAP = 0.859;

function boxOf(host: HTMLElement | null, word: HTMLElement | null, from: number, to: number) {
  const text = word?.firstChild;
  if (!host || !word || !text) return null;
  const range = document.createRange();
  range.setStart(text, from);
  range.setEnd(text, to);
  const box = range.getBoundingClientRect?.();
  if (!box) return null;
  const top = host.getBoundingClientRect(), size = parseFloat(getComputedStyle(word).fontSize);
  return { x: box.left - top.left, width: box.width, caps: box.top - top.top + box.height / 2 - size * TO_CAPS, size };
}

/**
 * Negra se apoya en el borde superior de unas letras: se mide el texto real, no un número fijo.
 * @param word elemento cuyo primer hijo es el texto · @param from, to letras donde se sienta
 */
export function seatOn(host: HTMLElement | null, word: HTMLElement | null, [from, to]: [number, number], clear: number, max: number): Seat {
  const box = boxOf(host, word, from, to);
  return box ? { x: box.x + box.width / 2, y: box.caps, height: Math.max(1, Math.min(box.caps - clear, max)) } : { x: 0, y: 0, height: 1 };
}

/** Dónde cae cada letra del texto, para levantar encima la de 3D. */
export function lettersOf(host: HTMLElement | null, word: HTMLElement | null): Letter[] {
  return [...(word?.textContent ?? '')].flatMap((ch, i) => { const box = boxOf(host, word, i, i + 1); return box ? [{ ch: ch.toUpperCase(), x: box.x, base: box.caps + box.size * CAP, size: box.size }] : []; });
}
