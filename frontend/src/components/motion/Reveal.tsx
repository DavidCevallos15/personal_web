import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { ease } from '@/lib/motion';

type Props = HTMLMotionProps<'div'> & { delay?: number; y?: number };

/** Entrada corta al llegar a la vista. El contenido sigue en el DOM y visible sin animación. */
export function Reveal({ delay = 0, y = 28, ...props }: Props) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, ease: ease.reveal, delay }}
      {...props}
    />
  );
}
