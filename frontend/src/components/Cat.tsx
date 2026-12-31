import { useEffect, useRef, type RefObject } from 'react';
import type { Act, CatHandle, Letter, Seat } from '@/lib/cat/cat';
import poster from '@/lib/cat/poster.webp';

/** Lo que ocupa el lienzo en unidades del modelo (poster.webp se generó con estas medidas). */
const BOX = { w: 2.24, h: 3.1, left: 1.12, top: 2.338, scale: 2.22 };

interface Props {
  /** Contenedor `position: relative` que recibe el cursor. */
  host: RefObject<HTMLElement | null>;
  seat: () => Seat;
  /** Letras del nombre que se levantan en 3D bajo ella. */
  letters: () => Letter[];
  /** true: ojos entrecerrados (p. ej. al pasar por el botón de contacto). */
  fond?: boolean;
  /** Recibe la función para pedirle cosas cuando está viva; null si solo queda la imagen. */
  onLive?: (ask: ((act: Act) => void) | null) => void;
  onAct?: (act: Act | null) => void;
}

/**
 * Negra en 3D. Se monta solo cuando su sección está cerca y se libera al alejarse, así nunca hay
 * dos escenas vivas. Mientras carga, o si no hay WebGL, queda la imagen del mismo modelo.
 */
export function Cat({ host, seat, letters, fond = false, onLive, onAct }: Props) {
  const slot = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const handle = useRef<CatHandle | null>(null);
  const seatRef = useRef(seat);
  const lettersRef = useRef(letters);
  const fondRef = useRef(fond);
  const calls = useRef({ onLive, onAct });
  useEffect(() => { calls.current = { onLive, onAct }; }, [onLive, onAct]);
  useEffect(() => { seatRef.current = seat; lettersRef.current = letters; }, [seat, letters]);
  useEffect(() => { fondRef.current = fond; handle.current?.fond(fond); }, [fond]);

  useEffect(() => {
    const el = host.current, box = slot.current, img = image.current;
    if (!el || !box || !img) return;
    let near = false, alive = true, turn = 0, losses = 0;

    const place = () => {
      const { x, y, height } = seatRef.current();
      const unit = height / BOX.scale;
      Object.assign(img.style, { width: `${BOX.w * unit}px`, height: `${BOX.h * unit}px`, left: `${x - BOX.left * unit}px`, top: `${y - BOX.top * unit}px`, visibility: 'visible' });
      return { x, y, height };
    };
    const unmount = () => {
      turn += 1;
      if (handle.current) { calls.current.onAct?.(null); calls.current.onLive?.(null); }
      handle.current?.dispose();
      handle.current = null;
      box.replaceChildren();
      img.style.opacity = '1';
    };
    const mount = async () => {
      const mine = (turn += 1);
      const canvas = document.createElement('canvas');
      const backdrop = document.createElement('canvas');
      backdrop.className = 'pointer-events-none! absolute max-w-none';
      canvas.className = 'absolute max-w-none touch-pan-y';
      try {
        const { mountCat } = await import('@/lib/cat/cat');
        await document.fonts?.load("100px 'Anton'").catch(() => undefined);
        if (!alive || !near || mine !== turn) return;
        const cat = await mountCat(el, canvas, {
          seat: place,
          backdrop,
          letters: () => lettersRef.current(),
          // `#fps` en la dirección: rendimiento real en el equipo de quien mira
          onRate: window.location.hash === '#fps' ? (text) => { if (slot.current) slot.current.dataset.rate = text; } : undefined,
          onAct: (act) => calls.current.onAct?.(act),
          // iOS quita la GPU a las pestañas en segundo plano: se vuelve a montar al regresar
          onLost: () => { unmount(); losses += 1; if (losses < 4) window.setTimeout(() => { if (alive && near && !document.hidden) void mount(); }, 600); },
        });
        if (!alive || !near || mine !== turn) { cat.dispose(); return; }
        handle.current = cat;
        cat.fond(fondRef.current);
        calls.current.onLive?.(cat.act);
        box.replaceChildren(backdrop, canvas);
        img.style.opacity = '0';
      } catch (error) {
        console.info('La gata queda en imagen fija:', error);
      }
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === near) return;
      near = entry.isIntersecting;
      if (near) void mount(); else unmount();
    }, { rootMargin: '40% 0px' });
    const back = () => { if (!document.hidden && near && !handle.current) void mount(); };
    const sizes = new ResizeObserver(() => void place());
    seen.observe(el);
    sizes.observe(el);
    void document.fonts?.ready.then(place);
    document.addEventListener('visibilitychange', back);
    return () => {
      alive = false;
      seen.disconnect();
      sizes.disconnect();
      document.removeEventListener('visibilitychange', back);
      unmount();
    };
  }, [host]);

  return (
    <div className="absolute inset-0 z-10 [&>*]:pointer-events-none" aria-hidden="true" data-testid="cat">
      <img ref={image} src={poster} alt="" className="absolute max-w-none" style={{ visibility: 'hidden' }} />
      <div ref={slot} className="[&>canvas]:pointer-events-auto data-rate:before:absolute data-rate:before:bottom-2 data-rate:before:left-2 data-rate:before:bg-tinta data-rate:before:p-2 data-rate:before:content-[attr(data-rate)]" />
    </div>
  );
}
