import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cookie } from 'lucide-react';
import { COOKIE_PREFERENCES_EVENT, readConsent, saveConsent, type ConsentChoice } from '@/lib/analytics';

const buttonBase =
  'cursor-pointer rounded-[3px] min-h-11 px-4 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2';

/** Aviso de cookies: solo Google Analytics, sin publicidad. Sale al dejar el hero para no taparlo y se reabre desde el footer. */
export function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener(COOKIE_PREFERENCES_EVENT, reopen);
    return () => window.removeEventListener(COOKIE_PREFERENCES_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (readConsent() !== null) return;
    const onScroll = () => {
      if (window.scrollY < window.innerHeight * 0.6) return;
      window.removeEventListener('scroll', onScroll);
      if (readConsent() === null) setOpen(true);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const choose = (choice: ConsentChoice) => {
    saveConsent(choice);
    setOpen(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          aria-label="Aviso de cookies"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-x-3 z-[70] rounded-md bg-crema p-4 text-tinta shadow-[0_12px_40px_rgb(20_22_58/0.35)] sm:inset-x-auto sm:right-5 sm:max-w-sm"
          style={{ bottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="flex items-start gap-3">
            <Cookie className="mt-0.5 size-5 shrink-0 text-tinta" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
              Uso Google Analytics para medir las visitas y mejorar la web. Si lo rechazas, no se guardan cookies de análisis. No uso cookies de publicidad.
            </p>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => choose('denied')} className={`${buttonBase} hover:bg-tinta/10`}>
              Rechazar
            </button>
            <button type="button" onClick={() => choose('granted')} className={`${buttonBase} bg-tinta text-crema hover:bg-indigo`}>
              Aceptar
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
