import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/** Lo lanza el hero cuando Negra ya está viva: el portón espera a que haya algo que mostrar detrás. */
export const READY_EVENT = 'hero:listo';
const SHOW = 1500, WAIT = 3600, SWING = 1350; // mínimo a la vista, espera máxima y lo que tarda en abrir (ms)

/**
 * Portón de entrada: dos hojas tejidas con el retrato de David en un arco, que se abren hacia adentro en cada carga.
 * También cubre la carga del 3D. Un clic, una tecla o el scroll lo abren antes.
 */
export function Gate() {
  const [stage, setStage] = useState<'cerrado' | 'abriendo' | 'fuera'>('cerrado');
  const opened = useRef(false);

  useEffect(() => {
    const abort = new AbortController(), born = performance.now(), timers: number[] = [];
    const open = () => {
      if (opened.current) return;
      opened.current = true;
      setStage('abriendo');
      timers.push(window.setTimeout(() => setStage('fuera'), SWING));
    };
    const ready = () => timers.push(window.setTimeout(open, Math.max(0, SHOW - (performance.now() - born))));
    timers.push(window.setTimeout(open, WAIT));
    window.addEventListener(READY_EVENT, ready, { signal: abort.signal, once: true });
    for (const e of ['keydown', 'wheel', 'touchmove']) window.addEventListener(e, open, { signal: abort.signal, passive: true });
    return () => { abort.abort(); timers.forEach(clearTimeout); opened.current = false; };
  }, []);

  if (stage === 'fuera') return null;
  const open = stage === 'abriendo';
  return (
    <div aria-hidden="true" data-testid="gate" onClick={() => window.dispatchEvent(new Event('wheel'))} className={cn('fixed inset-0 z-[90] overflow-clip [perspective:1700px]', open && 'pointer-events-none')}>
      {(['left', 'right'] as const).map((side) => (
        <div key={side} data-open={open || undefined} className={cn('gate-leaf absolute inset-y-0 w-[calc(50%+0.5px)] overflow-clip', side === 'left' ? 'left-0 origin-left' : 'right-0 origin-right')}>
          <div className={cn('absolute inset-y-0 w-screen', side === 'left' ? 'left-0' : 'right-0')}><Face /></div>
          <div className="gate-shade absolute inset-0 bg-tinta" />
        </div>
      ))}
    </div>
  );
}

/** El portón entero; cada hoja muestra su mitad. */
function Face() {
  return (
    <div className="gate-wood relative grid h-full place-items-center text-indigo">
      <span className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-tinta/70" />
      <div className="relative z-10 flex flex-col items-center gap-[5svh] landscape:contents">
        <span className="titular landscape:absolute landscape:left-[calc((50vw-33svh)/2)] landscape:top-1/2 landscape:-translate-x-1/2 landscape:-translate-y-1/2 landscape:text-[min(10vw,22svh)] whitespace-nowrap portrait:order-2 portrait:text-[min(15.5vw,9svh)]">
          Hola,<span className="landscape:hidden"> soy David</span>
        </span>
        <div className="gate-arch relative aspect-[4/5] portrait:w-[min(80vw,56svh)] landscape:h-[82svh]">
          <picture>
            <source type="image/avif" srcSet="/media/perfil/david-640.avif 640w, /media/perfil/david-1200.avif 1200w" sizes="min(68svh, 90vw)" />
            <img src="/media/perfil/david-1200.webp" alt="" fetchPriority="high" decoding="sync" className="size-full object-cover object-top" />
          </picture>
        </div>
        <span className="titular absolute right-[calc((50vw-33svh)/2)] top-1/2 -translate-y-1/2 translate-x-1/2 text-[min(6.6vw,15svh)] portrait:hidden">soy<br />David</span>
      </div>
    </div>
  );
}
