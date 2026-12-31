import { useCallback, useRef, useState } from 'react';
import { Fish, Moon, Rat, RotateCw, Sparkles, type LucideIcon } from 'lucide-react';
import { Cat } from '@/components/Cat';
import { READY_EVENT } from '@/components/Gate';
import { profile } from '@/data/profile';
import type { Act } from '@/lib/cat/cat';
import { lettersOf, seatOn } from '@/lib/seat';
import { cn } from '@/lib/utils';

const ASKS: { act: Act; label: string; hint: string; Icon: LucideIcon }[] = [
  { act: 'comer', label: 'Pescado', hint: 'Darle pescadito', Icon: Fish },
  { act: 'jugar', label: 'Ratón', hint: 'Soltarle un ratón', Icon: Rat },
  { act: 'lamer', label: 'Baño', hint: 'Que se lama', Icon: Sparkles },
  { act: 'girar', label: 'Vuelta', hint: 'Que dé la vuelta', Icon: RotateCw },
  { act: 'dormir', label: 'Siesta', hint: 'Que se acueste', Icon: Moon },
];

/** Negra, su gata, sentada sobre su nombre. Mira el cursor o el dedo, y come, juega o duerme si se lo piden. */
export function Hero() {
  const host = useRef<HTMLElement>(null);
  const first = useRef<HTMLSpanElement>(null);
  const last = useRef<HTMLSpanElement>(null);
  const [fond, setFond] = useState(false);
  const [ask, setAsk] = useState<((act: Act) => void) | null>(null);
  const [doing, setDoing] = useState<Act | null>(null);
  const onLive = useCallback((next: ((act: Act) => void) | null) => {
    setAsk(() => next);
    if (next) window.dispatchEvent(new Event(READY_EVENT));
  }, []);

  const seat = useCallback(() => {
    const stacked = !!first.current && !!last.current && last.current.offsetTop > first.current.offsetTop + 10;
    const width = host.current?.clientWidth ?? 0;
    return stacked ? seatOn(host.current, first.current, [1, 4], 72, width * 1.35) : seatOn(host.current, last.current, [1, 3], 16, 900);
  }, []);

  const letters = useCallback(() => [...lettersOf(host.current, first.current), ...lettersOf(host.current, last.current)], []);

  return (
    <section ref={host} id="hero" aria-label="Presentación" className="relative isolate h-svh max-h-[1300px] min-h-[600px] overflow-clip bg-[radial-gradient(52%_62%_at_60%_40%,#7c88ee_0%,#5662d4_45%,#3d48b2_100%)]">
      <h1 className={cn('titular absolute inset-x-gutter bottom-[7.5rem] z-[1] whitespace-nowrap max-lg:portrait:block landscape:bottom-[calc(var(--spacing-gutter)*0.55)] landscape:flex landscape:justify-between landscape:text-[14.9vw] landscape:leading-[1.1] transition-opacity duration-500', ask && 'opacity-0')} aria-label={profile.name}>
        <span ref={first} aria-hidden="true" className="tejido block portrait:text-[min(41vw,23svh)] portrait:leading-[1.02]">David</span>
        <span ref={last} aria-hidden="true" className="tejido block portrait:-mt-[min(2.9vw,1.65svh)] portrait:text-[min(24.2vw,13.6svh)] portrait:leading-[1.02]">Cevallos</span>
      </h1>
      <Cat host={host} seat={seat} letters={letters} fond={fond} onLive={onLive} onAct={setDoing} />
      {ask && (
        <div role="group" aria-label="Juega con Negra" className="absolute right-[max(0.75rem,env(safe-area-inset-right))] top-[4.75rem] z-20 grid gap-1.5 [@media(max-height:699px)_and_(orientation:portrait)]:top-[4.25rem] [@media(max-height:699px)_and_(orientation:portrait)]:gap-1 landscape:right-gutter landscape:top-[min(22%,7.5rem)]">
          {ASKS.map(({ act, label, hint, Icon }) => (
            <button key={act} type="button" onClick={() => ask(act)} aria-label={hint} aria-pressed={doing === act}
              className={cn('flex min-h-11 min-w-11 [@media(max-height:639px)_and_(orientation:portrait)]:min-h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[3px] px-1.5 py-1 text-[0.8125rem] font-semibold leading-none transition-[background-color,color,transform] duration-150 active:scale-95 landscape:flex-row landscape:justify-start landscape:gap-2.5 landscape:px-3.5 landscape:text-[0.9375rem]',
                doing === act ? 'bg-oro text-tinta' : 'bg-indigo/70 text-crema hover:bg-crema hover:text-tinta')}>
              <Icon className="size-5" aria-hidden="true" />
              <span className="[@media(max-height:639px)_and_(orientation:portrait)]:hidden">{label}</span>
            </button>
          ))}
        </div>
      )}
      <div className="absolute inset-x-gutter bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-20 grid grid-cols-[1fr_auto] items-center gap-5 landscape:right-auto landscape:bottom-auto landscape:top-[min(30%,calc(100%-12.8vw-var(--spacing-gutter)*0.55-17rem))] landscape:block landscape:w-[min(30vw,24rem)]">
        <p className="font-medium leading-snug landscape:text-[clamp(1.1rem,1.75vw,1.7rem)]">
          Ingeniero en TI y desarrollador <span className="whitespace-nowrap">Full-Stack</span> en Manabí, Ecuador.
        </p>
        <p className="mt-3 text-base portrait:hidden">{profile.brand.role}.</p>
        <a href="#contact" onPointerEnter={() => setFond(true)} onPointerLeave={() => setFond(false)} onFocus={() => setFond(true)} onBlur={() => setFond(false)} className="boton bg-oro text-tinta hover:bg-crema landscape:mt-6">
          Trabajemos
        </a>
      </div>
    </section>
  );
}
