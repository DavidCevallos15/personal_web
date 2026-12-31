import { useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { navLinks } from '@/data/content';
import { ease } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** Transparente sobre el hero; al pasar, se vuelve una barra crema legible sobre cualquier color. */
export function Navbar() {
  const { scrollY } = useScroll();
  const [past, setPast] = useState(false);
  const [open, setOpen] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setPast(y > window.innerHeight * 0.3));
  const solid = past || open;

  return (
    <header className={cn('fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-colors duration-300', solid ? 'bg-crema text-tinta' : 'text-crema')}>
      <nav aria-label="Principal" className="flex h-16 items-center justify-between px-gutter">
        <a href="#hero" aria-label="David Cevallos, inicio" className="py-3 font-bold">davidcevallos.me</a>
        <ul className="-mr-4 hidden md:flex">
          {navLinks.map((link) => (
            <li key={link.id}><a href={`#${link.id}`} className="block px-4 py-3 font-medium underline-offset-8 hover:underline">{link.label}</a></li>
          ))}
        </ul>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} className="-mr-3 grid size-12 cursor-pointer place-items-center md:hidden">
          {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.ul id="mobile-menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2, ease: ease.disclosure }} className="absolute inset-x-0 top-full bg-crema px-gutter pb-6 text-tinta md:hidden">
            {navLinks.map((link) => (
              <li key={link.id}><a href={`#${link.id}`} onClick={() => setOpen(false)} className="titular block py-2 text-5xl">{link.label}</a></li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
