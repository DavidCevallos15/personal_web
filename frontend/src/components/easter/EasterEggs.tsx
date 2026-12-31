import { useEffect, useState } from 'react';
import { AnimatePresence, animate, motion } from 'motion/react';
import { Bot } from 'lucide-react';
import { literaryArchive } from '@/data/blogPost';

declare global {
  interface Window {
    destroy?: () => string;
  }
}

/**
 * Easter eggs (se conservan todos):
 *  - Escribir "LOG" → archivo literario en modo terminal.
 *  - `destroy()` en la consola → la página se desarma y recarga.
 *  - Tocar al gato → se asusta (ver lib/cat).
 *  - Konami code → firma del autor (ver lib/AuthorSignature).
 */
export function EasterEggs() {
  const [showLog, setShowLog] = useState(false);

  useEffect(() => {
    let keys = '';
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, [contenteditable]')) return;
      keys = (keys + e.key.toUpperCase()).slice(-3);
      if (keys === 'LOG') {
        setShowLog(true);
        keys = '';
      }
      if (e.key === 'Escape') setShowLog(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    window.destroy = () => {
      document.body.classList.add('destroy-shake');
      const targets = document.querySelectorAll<HTMLElement>('main > *, header, footer');
      targets.forEach((el, i) => {
        animate(
          el,
          { y: window.innerHeight, rotate: Math.random() * 90 - 45, opacity: 0 },
          { duration: 2.5, delay: i * 0.1, ease: [0.55, 0, 1, 0.45] },
        );
      });
      window.setTimeout(() => window.location.reload(), 5000);
      return 'System override accepted. Initiating self-destruct sequence...';
    };
    console.log('%c¿Quieres probar el rendimiento del sistema? Escribe destroy() en la consola.', 'color:#34D399;font-size:14px;');
    return () => { delete window.destroy; };
  }, []);

  return (
    <AnimatePresence>
      {showLog && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0a0f1d]/90 p-4 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowLog(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={literaryArchive.title}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl overflow-hidden rounded-lg border border-blue-900/50 bg-[#0a0f1d] font-mono shadow-2xl"
            initial={{ scale: 0.95, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 12 }}
          >
            <div className="flex items-center justify-between border-b border-blue-900/50 bg-[#0f172a] p-4">
              <p className="flex items-center gap-2 text-sm text-green-500">
                <Bot className="size-4" aria-hidden="true" />
                <span>[ACCESS_GRANTED]: LOADING_PERSONAL_ARCHIVES</span>
              </p>
              <button onClick={() => setShowLog(false)} className="rounded border border-blue-900/50 px-3 py-1 text-xs text-blue-500 hover:border-cyan-400/50 hover:text-cyan-400">
                SYS.EXIT()
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-6 md:p-8">
              <h2 className="mb-2 text-xl font-bold text-cyan-400">{literaryArchive.title}</h2>
              <p className="mb-6 text-xs uppercase text-blue-500/60">
                {literaryArchive.date} // CODENAME: {literaryArchive.codename}
              </p>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-blue-100/80">{literaryArchive.content}</div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
