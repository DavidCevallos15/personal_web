import { useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { ManabitMark } from '@/components/ui/Icons';
import { manabitServices, manabitTemplates } from '@/data/manabit';
import { profile } from '@/data/profile';
import { requestContact } from '@/lib/contactPrefill';
import { img } from '@/lib/media';

export function Manabit() {
  const reduce = useReducedMotion();
  return (
    <section id="manabit" aria-labelledby="manabit-title" className="overflow-clip bg-manabit py-section text-vainilla">
      <div className="grid gap-12 px-gutter lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-[6vw]">
        <div>
          <p className="flex items-center gap-3 text-xl font-bold"><ManabitMark className="size-12" bitClassName="fill-coral" />{profile.brand.fullName}</p>
          <h2 id="manabit-title" className="titular mt-8 text-[clamp(3.25rem,9vw,8.5rem)]">Tu área de sistemas, en Manabí</h2>
        </div>
        <div>
          <p className="max-w-[32rem] text-[1.1875rem]">Es mi estudio en Portoviejo y Manta. Ayudo a los negocios a que los encuentren en Google, a vender por WhatsApp y a ordenar su trabajo con sistemas propios.</p>
          <a href={profile.brand.url} target="_blank" rel="noreferrer" className="boton mt-7 bg-coral text-white hover:bg-vainilla hover:text-manabit">Ver servicios y precios<ArrowUpRight className="size-5" aria-hidden="true" /></a>
        </div>
      </div>

      <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 px-gutter lg:mt-20 lg:grid-cols-4">
        {manabitServices.map((s) => (
          <li key={s.id} className="border-t border-vainilla/30 pt-4">
            <a href={s.href} target="_blank" rel="noreferrer" className="group block">
              <span className="titular block text-[clamp(1.5rem,2.4vw,2.25rem)] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-8">{s.name}</span>
              <span className="mt-2 block">{s.detail}{s.badge && ` (${s.badge.toLowerCase()})`}</span>
            </a>
          </li>
        ))}
      </ul>

      <h3 className="mt-16 px-gutter text-xl font-bold lg:mt-24">Demos listas para adaptar a tu negocio</h3>
      <div id="manabit-templates" className={reduce ? 'mt-6 overflow-x-auto' : 'group/cinta mt-6 overflow-x-auto [scrollbar-width:none] md:overflow-clip'}>
        <div className={reduce ? 'flex w-max' : 'flex w-max md:animate-cinta md:group-focus-within/cinta:[animation-play-state:paused] md:group-hover/cinta:[animation-play-state:paused]'}>
          <Templates />
          {!reduce && <Templates copy />}
        </div>
      </div>
    </section>
  );
}

/** `copy` duplica la fila para el ciclo de la cinta: solo en escritorio y fuera del teclado. */
function Templates({ copy = false }: { copy?: boolean }) {
  return (
    <ul className={copy ? 'hidden gap-6 pr-6 md:flex' : 'flex gap-6 px-gutter md:pl-0 md:pr-6'} aria-hidden={copy || undefined} inert={copy}>
      {manabitTemplates.map((t) => {
        const shot = img('projects', t.image, 'card');
        return (
          <li key={t.id} className="w-[min(78vw,27rem)] shrink-0">
            <button type="button" onClick={() => requestContact(`Hola David, me interesa la plantilla ${t.name} (${t.niche}) para mi negocio.`)} className="group block w-full cursor-pointer text-left">
              <img src={shot.src} width={shot.w} height={shot.h} alt="" loading="lazy" className="aspect-[16/10] w-full rounded-lg object-cover object-top" />
              <span className="mt-4 flex items-baseline justify-between gap-4"><span className="font-bold">{t.niche}</span><span className="underline underline-offset-4 group-hover:no-underline">Pedir demo</span></span>
              <span className="mt-1 block text-[0.9375rem] opacity-80">{t.highlight}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
