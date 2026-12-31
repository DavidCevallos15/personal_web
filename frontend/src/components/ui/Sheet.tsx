import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** Ficha a pantalla completa sobre <dialog>: foco atrapado, Esc y regreso del foco son nativos. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-crema text-tinta">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-crema px-gutter py-4">
        <h2 id={id} className="titular text-3xl md:text-5xl">{title}</h2>
        <button type="button" onClick={() => ref.current?.close()} aria-label="Cerrar" className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-tinta text-crema"><X className="size-5" aria-hidden="true" /></button>
      </div>
      <div className="px-gutter pb-16 pt-4">{children}</div>
    </dialog>
  );
}
