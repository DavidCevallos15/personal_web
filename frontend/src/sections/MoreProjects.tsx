import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { otherProjects } from '@/data/cases';
import { img } from '@/lib/media';
import { cn } from '@/lib/utils';

const thumbs: Record<string, string> = { circulo: '/circulo/preview.png' };
const picture = (p: (typeof otherProjects)[number]) => (p.image ? img('projects', p.image, 'card').src : thumbs[p.id]);

/** El resto del trabajo en una lista: título a la izquierda y vista previa fija que cambia con la fila. */
export function MoreProjects() {
  const [active, setActive] = useState(otherProjects[0].id);
  return (
    <section aria-labelledby="more-title" className="bg-crema px-gutter py-section text-tinta">
      <h2 id="more-title" className="titular text-[clamp(3rem,8vw,7rem)]">Y también hice esto</h2>
      <div className="mt-10 grid gap-[5vw] lg:mt-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <ul>
          {otherProjects.map((p) => (
            <li key={p.id} onPointerEnter={() => setActive(p.id)} onFocus={() => setActive(p.id)} className={cn('border-t border-tinta/20 py-6 transition-opacity duration-200 last:border-b', active !== p.id && 'lg:opacity-60')}>
              <div className="flex items-start justify-between gap-5">
                <div className="min-w-0">
                  <h3 className="titular text-[clamp(1.6rem,3vw,2.6rem)] leading-[1.08]">{p.title}</h3>
                  <p className="mt-2 max-w-[38rem] text-base">{p.summary}</p>
                </div>
                {p.demoUrl && (
                  <a href={p.demoUrl} target={p.demoUrl.startsWith('/') ? undefined : '_blank'} rel="noreferrer" aria-label={`${p.demoLabel ?? 'Ver en vivo'}: ${p.title}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-tinta text-crema transition-colors hover:bg-azul">
                    <ArrowUpRight className="size-5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden lg:block" aria-hidden="true">
          <div className="sticky top-24 aspect-[4/3] overflow-clip rounded-lg bg-indigo">
            {otherProjects.map((p) => (
              <img key={p.id} src={picture(p)} alt="" loading="lazy" className={cn('absolute inset-0 size-full object-cover object-top transition-opacity duration-300', active === p.id ? 'opacity-100' : 'opacity-0')} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
