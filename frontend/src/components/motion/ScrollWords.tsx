import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef } from 'react';

/** Una frase que se teje palabra por palabra con el scroll. Máximo unas 15 palabras a este tamaño. */
export function ScrollWords({ text, label }: { text: string; label: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const reading = useTransform(scrollYProgress, [0.02, 0.8], [0, 1]);
  const words = text.split(' ');
  return (
    <section ref={ref} aria-label={label} className="relative bg-indigo" style={{ height: reduce ? 'auto' : '240svh' }}>
      <div className={reduce ? 'px-gutter py-section' : 'sticky top-0 grid h-svh content-center px-gutter'}>
        <p className="sr-only">{text}</p>
        <p aria-hidden="true" className="titular text-[min(17vw,19svh)] leading-[1.04] md:text-[min(12.4vw,27svh)]">
          {words.map((word, i) => (
            <Word key={i} progress={reading} range={[i / words.length, Math.min(1, (i + 1.6) / words.length)]} still={!!reduce}>{word}</Word>
          ))}
        </p>
      </div>
    </section>
  );
}

function Word({ progress, range, still, children }: { progress: MotionValue<number>; range: [number, number]; still: boolean; children: string }) {
  const opacity = useTransform(progress, range, [0.13, 1]);
  return <><motion.span style={still ? undefined : { opacity }} className="tejido inline-block pb-[0.04em]">{children}</motion.span>{' '}</>;
}
