import { useCallback, useRef, useState } from 'react';
import { Cat } from '@/components/Cat';
import { profile } from '@/data/profile';
import { seatOn } from '@/lib/seat';

/** Su gato, sentado sobre su nombre. Mira el cursor o el dedo y se asusta si lo tocan. */
export function Hero() {
  const host = useRef<HTMLElement>(null);
  const first = useRef<HTMLSpanElement>(null);
  const last = useRef<HTMLSpanElement>(null);
  const [fond, setFond] = useState(false);

  const seat = useCallback(() => {
    const stacked = !!first.current && !!last.current && last.current.offsetTop > first.current.offsetTop + 10;
    const width = host.current?.clientWidth ?? 0;
    return stacked ? seatOn(host.current, first.current, [1, 4], 72, width * 1.35) : seatOn(host.current, last.current, [1, 3], 16, 900);
  }, []);

  return (
    <section ref={host} id="hero" aria-label="Presentación" className="relative isolate h-svh max-h-[1300px] min-h-[600px] overflow-clip bg-[radial-gradient(52%_62%_at_60%_40%,#7c88ee_0%,#5662d4_45%,#3d48b2_100%)]">
      <h1 className="titular absolute inset-x-gutter bottom-[7.5rem] z-[1] whitespace-nowrap max-lg:portrait:block landscape:bottom-[calc(var(--spacing-gutter)*0.55)] landscape:flex landscape:justify-between landscape:text-[14.9vw] landscape:leading-[1.1]" aria-label={profile.name}>
        <span ref={first} aria-hidden="true" className="tejido block portrait:text-[min(41vw,23svh)] portrait:leading-[1.02]">David</span>
        <span ref={last} aria-hidden="true" className="tejido block portrait:text-[min(24.2vw,13.6svh)] portrait:leading-[1.02]">Cevallos</span>
      </h1>
      <Cat host={host} seat={seat} fond={fond} />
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
