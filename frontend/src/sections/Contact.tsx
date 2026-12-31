import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Check, Loader2 } from 'lucide-react';
import { Cat } from '@/components/Cat';
import { GithubIcon, LinkedinIcon, YoutubeIcon } from '@/components/ui/Icons';
import { profile } from '@/data/profile';
import { openCookiePreferences, track } from '@/lib/analytics';
import { submitContact } from '@/lib/contact';
import { CONTACT_PREFILL_EVENT } from '@/lib/contactPrefill';
import { seatOn } from '@/lib/seat';

type Status = 'idle' | 'loading' | 'success' | 'error';
const field = 'mt-2 block w-full rounded-[3px] border-2 border-tinta/25 bg-white px-4 py-3 text-base text-tinta placeholder:text-tinta/55 focus:border-tinta focus:outline-none';

export function Contact() {
  const host = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  // En escritorio se sienta sobre las últimas letras, al lado del formulario; en el celular, al centro
  const seat = useCallback(() => {
    const width = host.current?.clientWidth ?? 0;
    return width >= 1024 ? seatOn(host.current, word.current, [5, 7], 40, 640) : seatOn(host.current, word.current, [2, 5], 0, Math.min(width * 0.95, 460));
  }, []);

  // "Pedir demo" en Manabit deja el mensaje escrito y enfoca el nombre
  useEffect(() => {
    const onPrefill = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      if (!messageRef.current || !message) return;
      messageRef.current.value = message;
      window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 450);
    };
    window.addEventListener(CONTACT_PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(CONTACT_PREFILL_EVENT, onPrefill);
  }, []);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, data = new FormData(form);
    if (data.get('botcheck')) return; // honeypot
    setStatus('loading');
    setError('');
    const text = (key: string) => String(data.get(key) ?? '');
    const result = await submitContact({ name: text('name'), email: text('email'), message: text('message') });
    if (result.ok) {
      track('generate_lead', { method: result.via });
      setStatus('success');
      form.reset();
    } else {
      setStatus('error');
      setError(result.error);
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative isolate overflow-clip bg-[radial-gradient(60%_55%_at_74%_38%,#7c88ee_0%,#5662d4_48%,#3d48b2_100%)]">
      <div ref={host} className="relative">
        <div className="relative z-20 px-gutter pt-[calc(var(--spacing-section)+1rem)] lg:pointer-events-none">
          <div className="lg:pointer-events-auto lg:w-[min(44vw,36rem)]">
            <p className="titular text-[clamp(2.25rem,4.4vw,4rem)]">Cuéntame qué necesitas</p>
            <p className="mt-4 text-[1.1875rem]">Te respondo yo, sin intermediarios. También puedes escribirme a mi correo:</p>
            <p className="mt-1 text-[1.1875rem]"><a href={`mailto:${profile.email}`} onClick={() => track('contact_email_click')} className="font-bold underline underline-offset-4 hover:no-underline">{profile.email}</a></p>
            <form onSubmit={onSubmit} aria-label="Formulario de contacto" className="mt-8 rounded-lg bg-crema p-6 text-tinta md:p-8">
              <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="font-bold" htmlFor="name">Nombre<input ref={nameRef} id="name" name="name" required minLength={2} autoComplete="name" className={field} /></label>
                <label className="font-bold" htmlFor="email">Correo<input id="email" name="email" type="email" required autoComplete="email" className={field} /></label>
              </div>
              <label className="mt-5 block font-bold" htmlFor="message">Mensaje<textarea ref={messageRef} id="message" name="message" required minLength={10} rows={4} placeholder="Qué quieres construir y para cuándo" className={`${field} resize-none`} /></label>
              <button type="submit" disabled={status === 'loading'} className="boton mt-6 w-full justify-center bg-oro text-tinta hover:bg-tinta hover:text-crema disabled:opacity-60">
                {status === 'loading' ? <>Enviando<Loader2 className="size-5 animate-spin" aria-hidden="true" /></> : status === 'success' ? <>Mensaje enviado<Check className="size-5" aria-hidden="true" /></> : 'Enviar mensaje'}
              </button>
              <p role="status" aria-live="polite" className="mt-3 min-h-6 text-base font-medium">
                {status === 'success' && 'Gracias. Te escribo pronto a tu correo.'}
                {status === 'error' && error}
              </p>
            </form>
          </div>
        </div>
        <h2 id="contact-title" aria-label="Hablemos" className="titular relative mt-[min(98vw,30rem)] overflow-clip whitespace-nowrap px-gutter text-center lg:mt-16">
          <span ref={word} aria-hidden="true" className="tejido inline-block text-[calc((100vw-2*var(--spacing-gutter))/3.99)] leading-[1.06]">Hablemos</span>
        </h2>
        <Cat host={host} seat={seat} />
      </div>

      <footer className="relative z-20 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 px-gutter pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-12 lg:pt-6">
        <p>© {Math.max(2027, new Date().getFullYear())} {profile.name}. Hecho en Manabí, Ecuador.</p>
        <nav aria-label="Enlaces del footer" className="flex flex-wrap items-center gap-x-6">
          <a href={profile.socials.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="grid size-11 place-items-center"><GithubIcon className="size-5" /></a>
          <a href={profile.socials.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="grid size-11 place-items-center"><LinkedinIcon className="size-5" /></a>
          <a href={profile.socials.youtube} target="_blank" rel="noreferrer" aria-label="YouTube" className="grid size-11 place-items-center"><YoutubeIcon className="size-5" /></a>
          <button type="button" onClick={openCookiePreferences} className="min-h-11 cursor-pointer underline-offset-4 hover:underline">Cookies</button>
          <a href="#hero" className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline">Volver arriba<ArrowUp className="size-4" aria-hidden="true" /></a>
        </nav>
      </footer>
    </section>
  );
}
