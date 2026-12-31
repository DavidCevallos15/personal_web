import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef, type ReactNode } from 'react';

/** Cada tarjeta ocupa la pantalla; la siguiente la tapa mientras la anterior se hunde en 3D. */
export function StickyStack3D({ items }: { items: { id: string; node: ReactNode }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  if (reduce) return <div>{items.map(({ id, node }) => <div key={id}>{node}</div>)}</div>;
  return (
    <div ref={ref} className="relative bg-tinta">
      {items.map(({ id, node }, i) => <StackCard key={id} index={i} total={items.length} progress={scrollYProgress}>{node}</StackCard>)}
    </div>
  );
}

function StackCard({ index, total, progress, children }: { index: number; total: number; progress: MotionValue<number>; children: ReactNode }) {
  const step = 1 / Math.max(total - 1, 1);
  const last = index === total - 1;
  const range = last ? [0, 1] : [index * step, Math.min(1, (index + 1) * step)];
  const rotateX = useTransform(progress, range, [0, last ? 0 : 18]);
  const scale = useTransform(progress, range, [1, last ? 1 : 0.88]);
  const shade = useTransform(progress, range, [0, last ? 0 : 0.7]);
  return (
    <div className="sticky top-0 h-svh min-h-[600px] overflow-clip bg-tinta [perspective:1400px]">
      <motion.div style={{ rotateX, scale, transformOrigin: 'center top' }} className="relative h-full will-change-transform">
        {children}
        <motion.div aria-hidden="true" style={{ opacity: shade }} className="pointer-events-none absolute inset-0 bg-tinta" />
      </motion.div>
    </div>
  );
}
